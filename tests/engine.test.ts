import { describe, expect, it } from 'vitest';
import { CLUBS, getClubIdsForLeague } from '../src/data/clubs';
import { CONFEDERATIONS, getCountriesByConfederation } from '../src/data/countries';
import { ALL_EVENTS } from '../src/data/events';
import { PRIMARY_LEAGUE_IDS } from '../src/data/leagues';
import { MATCH_MOMENTS } from '../src/data/matchMoments';
import { createNewCareer } from '../src/engine/generator';
import { calculateOverall, createInjury, rushPlayerBack } from '../src/engine/player';
import { getRelationshipView } from '../src/engine/relationships';
import { evaluateEventConditions, resolveEventChoice } from '../src/engine/events';
import { switchPlayerNationality, evaluateInternationalCallup } from '../src/engine/international';
import { parseSaveJson, serializeSave, migrateSaveEnvelope } from '../src/engine/save';
import { startLowerLeagueTrial, negotiateOffer } from '../src/engine/transfers';
import { rolloverWorldSeason } from '../src/engine/world';
import { advanceToNextWeek, applyWeeklyActions } from '../src/engine/calendar';
import { computeSelection, createWeeklyMatch, startActiveMatch, autoResolveCurrentMiniGame, resolveMatchDecision } from '../src/engine/match';

describe('2026-27 verified leagues & content integrity', () => {
  it('contains exact club counts across all 12 core leagues (234 clubs)', () => {
    const expected: Record<string, number> = {
      ENG_1: 20,
      ESP_1: 20,
      ITA_1: 20,
      GER_1: 18,
      FRA_1: 18,
      ENG_2: 24,
      ESP_2: 22,
      ITA_2: 20,
      GER_2: 18,
      FRA_2: 18,
      NED_1: 18,
      POR_1: 18,
    };
    let total = 0;
    for (const lid of PRIMARY_LEAGUE_IDS) {
      const count = getClubIdsForLeague(lid).length;
      expect(count, `League ${lid} count`).toBe(expected[lid]);
      total += count;
    }
    expect(total).toBe(234);
  });

  it('has unique club IDs and valid hex kit colours', () => {
    const ids = new Set<string>();
    for (const club of CLUBS) {
      expect(ids.has(club.id), `Duplicate club ${club.id}`).toBe(false);
      ids.add(club.id);
      expect(club.colors.primary).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(club.colors.secondary).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('covers all 6 international confederations', () => {
    for (const conf of CONFEDERATIONS) {
      expect(getCountriesByConfederation(conf).length).toBeGreaterThanOrEqual(5);
    }
  });

  it('contains at least 150 distinct data-driven events with valid structure', () => {
    expect(ALL_EVENTS.length).toBeGreaterThanOrEqual(150);
    const ids = new Set<string>();
    for (const ev of ALL_EVENTS) {
      expect(ids.has(ev.id), `Duplicate event ${ev.id}`).toBe(false);
      ids.add(ev.id);
      expect(ev.choices.length).toBeGreaterThanOrEqual(2);
      for (const ch of ev.choices) {
        expect(ch.outcomes.length).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('covers all 4 positions and all 7 mini-game types in match moments', () => {
    const mgs = new Set(MATCH_MOMENTS.filter((m) => m.miniGame).map((m) => m.miniGame));
    expect(mgs.size).toBe(7);
    for (const pos of ['GK', 'DEF', 'MID', 'STR'] as const) {
      expect(MATCH_MOMENTS.filter((m) => m.positions.includes(pos)).length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('core design rules & causal chains', () => {
  it('never leaks numeric manager opinion in relationship view models', () => {
    const state = createNewCareer({
      firstName: 'Sam',
      lastName: 'Porter',
      position: 'MID',
      primaryCountry: 'ENG',
      secondaryCountry: 'IRL',
      seedText: 'hidden-rule-test',
    });
    const mgrView = getRelationshipView(state.relationships.manager);
    expect(mgrView.numericScore).toBeNull();
    expect(mgrView.statusText.length).toBeGreaterThan(10);
  });

  it('links nightlife directly to fitness, training, and manager trust decline', () => {
    let state = createNewCareer({
      firstName: 'Liam',
      lastName: 'Barker',
      position: 'STR',
      primaryCountry: 'ENG',
      secondaryCountry: null,
      seedText: 'chain-test',
    });
    const beforeFit = state.player.condition.fitness;
    const beforeTrain = state.player.trainingScore;
    const beforeMgr = state.relationships.manager.score;

    state = applyWeeklyActions(state, ['social_night_out', 'social_night_out']);
    expect(state.player.condition.fitness).toBeLessThan(beforeFit);
    expect(state.player.trainingScore).toBeLessThan(beforeTrain);
    expect(state.relationships.manager.score).toBeLessThan(beforeMgr);
  });

  it('can cause permanent attribute loss when rushing back from injury', () => {
    let triggeredPermanentLoss = false;
    for (let i = 0; i < 40; i++) {
      let state = createNewCareer({
        firstName: 'Omar',
        lastName: 'Hassan',
        position: 'DEF',
        primaryCountry: 'EGY',
        secondaryCountry: 'ENG',
        seedText: `rush-${i}`,
      });
      const inj = createInjury(state.rngSeed, 'severe', state.player.position);
      state = {
        ...state,
        rngSeed: inj.seed,
        player: { ...state.player, injury: inj.value },
      };
      const out = rushPlayerBack(state);
      if (out.relapsed && out.state.player.permanentLosses.length > 0) {
        triggeredPermanentLoss = true;
        break;
      }
    }
    expect(triggeredPermanentLoss).toBe(true);
  });

  it('handles dual nationality commitment and international callups', () => {
    let state = createNewCareer({
      firstName: 'Tariq',
      lastName: 'Saad',
      position: 'MID',
      primaryCountry: 'ENG',
      secondaryCountry: 'EGY',
      seedText: 'dual-nat',
    });
    state = switchPlayerNationality(state, 'EGY');
    expect(state.player.committedCountry).toBe('EGY');
    // Cannot switch again once committed
    const blocked = switchPlayerNationality(state, 'ENG');
    expect(blocked.player.committedCountry).toBe('EGY');

    // Boost stats & trigger window evaluation
    state = {
      ...state,
      week: 8,
      player: {
        ...state.player,
        reputation: 78,
        attributes: {
          pace: 80, stamina: 80, strength: 78, passing: 82, technique: 82,
          positioning: 80, composure: 80, finishing: 76, defending: 74, goalkeeping: 14,
        },
      },
    };
    const called = evaluateInternationalCallup(state);
    expect(called.international.calledUp).toBe(true);
    expect(called.international.callupCountry).toBe('EGY');
  });

  it('supports promotion/relegation without promoting Spanish B teams', () => {
    let state = createNewCareer({
      firstName: 'Diego',
      lastName: 'Vega',
      position: 'STR',
      primaryCountry: 'ESP',
      secondaryCountry: null,
      seedText: 'promo-test',
    });
    // Put Celta Fortuna & Real Sociedad B at top of ESP_2 table
    const esp2 = state.world.leagues['ESP_2'];
    const boosted = esp2.table.map((row) =>
      row.clubId === 'celta-fortuna' || row.clubId === 'real-sociedad-b'
        ? { ...row, points: 120, won: 40 }
        : { ...row, points: 10 },
    );
    state = {
      ...state,
      world: { ...state.world, leagues: { ...state.world.leagues, ESP_2: { ...esp2, table: boosted } } },
    };
    const rolled = rolloverWorldSeason(state);
    expect(rolled.world.leagues['ESP_1'].clubIds).not.toContain('celta-fortuna');
    expect(rolled.world.leagues['ESP_1'].clubIds).not.toContain('real-sociedad-b');
    expect(rolled.world.leagues['ENG_1'].clubIds.length).toBe(20);
    expect(rolled.world.leagues['ENG_2'].clubIds.length).toBe(24);
  });

  it('round-trips versioned saves and rejects bad formats', () => {
    const state = createNewCareer({
      firstName: 'Jonas',
      lastName: 'Weber',
      position: 'GK',
      primaryCountry: 'GER',
      secondaryCountry: null,
      seedText: 'save-test',
    });
    const json = serializeSave(state);
    const loaded = parseSaveJson(json);
    expect(loaded.player.lastName).toBe('Weber');
    expect(loaded.player.position).toBe('GK');
    expect(() => migrateSaveEnvelope({ format: 'wrong', version: 1, state: {} })).toThrow();
  });

  it('handles lower-league trial flow when free agent and contract negotiations', () => {
    let state = createNewCareer({
      firstName: 'Luca',
      lastName: 'Conti',
      position: 'DEF',
      primaryCountry: 'ITA',
      secondaryCountry: null,
      seedText: 'trial-test',
    });
    state = {
      ...state,
      player: { ...state.player, clubId: null, contract: null },
    };
    state = startLowerLeagueTrial(state);
    expect(state.trial).not.toBeNull();
    const withMatch = createWeeklyMatch(state);
    expect(withMatch.activeMatch?.competitionKind).toBe('trial');
    let playing = startActiveMatch(withMatch);
    while (playing.activeMatch && playing.activeMatch.phase === 'playing') {
      const m = playing.activeMatch.moments[playing.activeMatch.currentMomentIndex];
      playing =
        m.template.kind === 'minigame'
          ? autoResolveCurrentMiniGame(playing)
          : resolveMatchDecision(playing, m.template.options![0].id);
    }
    expect(playing.activeMatch?.phase).toBe('fallout');

    // Negotiation test
    state = {
      ...state,
      offers: [
        {
          id: 'test-offer',
          clubId: 'palermo',
          leagueId: 'ITA_2',
          type: 'free_agent',
          weeklyWage: 2500,
          years: 2,
          role: 'rotation',
          goalBonus: 0,
          cleanSheetBonus: 250,
          releaseClause: 500000,
          signingFee: 5000,
          transferFee: 0,
          expiresInWeeks: 4,
          roundsLeft: 3,
          clubPatience: 75,
          message: 'Test offer',
        },
      ],
    };
    const neg = negotiateOffer(state, 'test-offer', { wagePctDelta: 8, roleUpgrade: true });
    expect(['accepted', 'counter', 'withdrawn']).toContain(neg.result);
    expect(calculateOverall(state.player.attributes, state.player.position)).toBeGreaterThan(30);
    // Selection check
    const sel = computeSelection(state, 62, false);
    expect(['start', 'bench', 'left_out']).toContain(sel.selection);
    // Event conditions check
    const anyEligible = ALL_EVENTS.find((e) => evaluateEventConditions(e, state));
    if (anyEligible) {
      const resolved = resolveEventChoice(state, anyEligible.id, anyEligible.choices[0].id);
      expect(resolved.resultText.length).toBeGreaterThan(5);
    }
    // Advance week sanity
    const nextW = advanceToNextWeek(state);
    expect(nextW.week).toBe(2);
  });
});
