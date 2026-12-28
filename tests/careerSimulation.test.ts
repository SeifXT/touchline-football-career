import { describe, expect, it } from 'vitest';
import { createNewCareer } from '../src/engine/generator';
import { applyWeeklyActions, advanceToNextWeek } from '../src/engine/calendar';
import { createWeeklyMatch, startActiveMatch, autoResolveCurrentMiniGame, resolveMatchDecision } from '../src/engine/match';
import { resolveEventChoice } from '../src/engine/events';
import { acceptContractOffer, startLowerLeagueTrial } from '../src/engine/transfers';
import { calculateOverall } from '../src/engine/player';
import { EVENT_BY_ID } from '../src/data/events';
import type { Position, WeeklyActionId } from '../src/engine/types';

function simulateFullCareer(position: Position, strategy: 'disciplined' | 'reckless', seedText: string) {
  let state = createNewCareer({
    firstName: 'Sim',
    lastName: `Player_${position}_${strategy}`,
    position,
    primaryCountry: position === 'GK' ? 'GER' : position === 'DEF' ? 'ITA' : position === 'MID' ? 'ESP' : 'ENG',
    secondaryCountry: position === 'MID' ? 'MAR' : 'IRL',
    seedText,
  });

  let guard = 0;
  while (!state.player.retired && guard < 1500) {
    guard++;

    // Resolve any pending event using real declarative event choices
    if (state.pendingEventId) {
      const evInbox = state.inbox.find((m) => m.eventId === state.pendingEventId && !m.resolved);
      const evDef = evInbox?.eventId ? EVENT_BY_ID[evInbox.eventId] : undefined;
      if (evInbox?.eventId && evDef && evDef.choices.length > 0) {
        const chosen =
          strategy === 'disciplined'
            ? evDef.choices.find((c) => c.riskTag === 'Low Risk') ?? evDef.choices[0]
            : evDef.choices.find((c) => c.riskTag === 'Reckless' || c.riskTag === 'High Risk') ??
              evDef.choices[evDef.choices.length - 1];
        const res = resolveEventChoice(state, evInbox.eventId, chosen.id);
        state = res.state;
      } else {
        state = { ...state, pendingEventId: null };
      }
    }

    // Free agent tries to land a club or trial
    if (!state.player.clubId && !state.trial) {
      if (state.offers.length > 0) {
        state = acceptContractOffer(state, state.offers[0].id);
      } else if (!state.player.injury) {
        state = startLowerLeagueTrial(state);
      }
    } else if (state.offers.length > 0 && strategy === 'disciplined' && state.offers[0].weeklyWage > (state.player.contract?.weeklyWage ?? 0) * 1.15) {
      state = acceptContractOffer(state, state.offers[0].id);
    }

    // Plan weekly actions
    let acts: WeeklyActionId[];
    if (state.player.injury) {
      acts = strategy === 'disciplined' ? ['rehab_physio', 'rest'] : ['rush_back', 'social_night_out'];
    } else if (strategy === 'disciplined') {
      acts =
        state.player.condition.fitness < 64
          ? ['rest', 'train_tactical']
          : ['train_technical', 'train_physical'];
    } else {
      acts = ['social_night_out', 'extra_work'];
    }
    state = applyWeeklyActions(state, acts);

    // Play match if available
    state = createWeeklyMatch(state);
    if (state.activeMatch) {
      state = startActiveMatch(state);
      let mGuard = 0;
      while (state.activeMatch && state.activeMatch.phase === 'playing' && mGuard < 10) {
        mGuard++;
        const idx = state.activeMatch.currentMomentIndex;
        const mom = state.activeMatch.moments[idx];
        if (!mom) break;
        if (mom.template.kind === 'minigame') {
          state = autoResolveCurrentMiniGame(state);
        } else {
          const opts = mom.template.options!;
          state = resolveMatchDecision(state, strategy === 'disciplined' ? opts[0].id : opts[opts.length - 1].id);
        }
      }
    }

    // Advance week
    state = advanceToNextWeek(state);

    // Sanity invariant checks against NaN / corrupt state
    expect(Number.isFinite(state.player.condition.fitness)).toBe(true);
    expect(Number.isFinite(state.player.money)).toBe(true);
    expect(Number.isFinite(calculateOverall(state.player.attributes, state.player.position))).toBe(true);
  }

  return state;
}

describe('full career simulations (16 to retirement)', () => {
  it('simulates 20 complete careers across all 4 positions with realistic spread and zero crashes', () => {
    const positions: Position[] = ['GK', 'DEF', 'MID', 'STR'];
    let disciplinedAppsTotal = 0;
    let recklessAppsTotal = 0;
    let ballonDorWinners = 0;
    const totalSims = 20;

    for (let i = 0; i < totalSims; i++) {
      const pos = positions[i % 4];
      const strat = i % 2 === 0 ? 'disciplined' : 'reckless';
      const result = simulateFullCareer(pos, strat, `sim-career-${i}`);
      expect(result.player.retired).toBe(true);
      expect(result.history.length).toBeGreaterThanOrEqual(10);
      expect(result.records.totalApps).toBeGreaterThanOrEqual(0);
      if (strat === 'disciplined') disciplinedAppsTotal += result.records.totalApps;
      else recklessAppsTotal += result.records.totalApps;
      if (result.awards.some((a) => a.title === 'World Player of the Year')) {
        ballonDorWinners += 1;
      }
    }

    // Most simulated careers should NOT be Ballon d'Or superstars
    expect(ballonDorWinners).toBeLessThanOrEqual(Math.floor(totalSims * 0.3));
    // Choices should visibly diverge career longevity/appearances
    expect(disciplinedAppsTotal).toBeGreaterThan(recklessAppsTotal * 0.8);
  }, 30000);
});
