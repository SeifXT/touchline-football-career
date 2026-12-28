import { ALL_EVENTS, EVENT_BY_ID } from '../data/events';
import { CLUB_BY_ID } from '../data/clubs';
import { LEAGUE_BY_ID } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { applyAttributeDelta, createInjury, rushPlayerBack } from './player';
import { adjustRelationship } from './relationships';
import { generateContractOffers, isTransferWindowOpen } from './transfers';
import { grantRandomSponsor, setLifestyleTier } from './life';
import { retireFromInternationalDuty, switchPlayerNationality } from './international';
import { clamp, weightedPick, chance } from './rng';
import { generatePersonName } from './world';
import type { CareerEventDef, CareerState, EventEffect } from './types';

export function evaluateEventConditions(event: CareerEventDef, state: CareerState): boolean {
  const c = event.conditions;
  const p = state.player;
  const club = p.clubId ? state.world.clubs[p.clubId] : null;
  const clubDef = p.clubId ? CLUB_BY_ID[p.clubId] : null;
  const league = club ? LEAGUE_BY_ID[club.leagueId] : null;

  if (event.oncePerCareer && state.onceEventsDone.includes(event.id)) return false;
  const lastAt = state.eventHistory[event.id];
  if (lastAt !== undefined && state.absoluteWeek - lastAt < event.cooldownWeeks) return false;

  if (c.minAge !== undefined && p.age < c.minAge) return false;
  if (c.maxAge !== undefined && p.age > c.maxAge) return false;
  if (c.positions && !c.positions.includes(p.position)) return false;
  if (c.leagues && (!club || !c.leagues.includes(club.leagueId))) return false;
  if (c.tiers && (!league || !c.tiers.includes(league.tier))) return false;
  if (c.isInjured !== undefined && Boolean(p.injury) !== c.isInjured) return false;
  if (c.isFreeAgent !== undefined && (p.clubId === null) !== c.isFreeAgent) return false;
  if (c.isBenchedOrOut !== undefined) {
    const out = p.lastSelection === 'bench' || p.lastSelection === 'left_out';
    if (out !== c.isBenchedOrOut) return false;
  }
  if (c.onInternationalDuty !== undefined && state.international.calledUp !== c.onInternationalDuty) return false;
  if (c.hasDualEligibility !== undefined) {
    const eligible = Boolean(p.secondaryCountry && !p.committedCountry);
    if (eligible !== c.hasDualEligibility) return false;
  }
  if (c.minMorale !== undefined && p.condition.morale < c.minMorale) return false;
  if (c.maxMorale !== undefined && p.condition.morale > c.maxMorale) return false;
  if (c.minFitness !== undefined && p.condition.fitness < c.minFitness) return false;
  if (c.maxFitness !== undefined && p.condition.fitness > c.maxFitness) return false;
  if (c.minMoney !== undefined && p.money < c.minMoney) return false;
  if (c.maxMoney !== undefined && p.money > c.maxMoney) return false;
  if (c.minManager !== undefined && state.relationships.manager.score < c.minManager) return false;
  if (c.maxManager !== undefined && state.relationships.manager.score > c.maxManager) return false;
  if (c.minFans !== undefined && state.relationships.fans.score < c.minFans) return false;
  if (c.maxFans !== undefined && state.relationships.fans.score > c.maxFans) return false;
  if (c.minRival !== undefined && state.relationships.rival.score < c.minRival) return false;
  if (c.maxRival !== undefined && state.relationships.rival.score > c.maxRival) return false;
  if (c.minScandal !== undefined && p.scandalHeat < c.minScandal) return false;
  if (c.minAbuse !== undefined && p.abuseHeat < c.minAbuse) return false;
  if (c.minForm !== undefined && p.condition.form < c.minForm) return false;
  if (c.maxForm !== undefined && p.condition.form > c.maxForm) return false;
  if (c.minReputation !== undefined && p.reputation < c.minReputation) return false;
  if (c.maxReputation !== undefined && p.reputation > c.maxReputation) return false;
  if (c.minSeason !== undefined && state.season < c.minSeason) return false;
  if (c.weeks && !c.weeks.includes(state.week)) return false;
  if (c.transferWindow !== undefined && isTransferWindowOpen(state.week) !== c.transferWindow) return false;
  if (c.hasSponsor !== undefined && (p.sponsors.length > 0) !== c.hasSponsor) return false;
  if (c.abroad !== undefined) {
    const abroad = Boolean(clubDef && clubDef.country !== p.primaryCountry);
    if (abroad !== c.abroad) return false;
  }
  if (c.flagsRequired && c.flagsRequired.some((f) => !state.flags.includes(f))) return false;
  if (c.flagsForbidden && c.flagsForbidden.some((f) => state.flags.includes(f))) return false;

  return true;
}

export function selectWeeklyEvent(state: CareerState, probability = 0.56): CareerState {
  if (state.pendingEventId || state.player.retired) return state;
  let s = state.rngSeed;
  const roll = chance(s, probability);
  s = roll.seed;
  if (!roll.value) return { ...state, rngSeed: s };

  const eligible = ALL_EVENTS.filter((e) => evaluateEventConditions(e, state));
  if (eligible.length === 0) return { ...state, rngSeed: s };

  const picked = weightedPick(s, eligible, (e) => e.weight + (e.urgent ? 8 : 0));
  s = picked.seed;
  const ev = picked.value;

  const sender =
    ev.category === 'manager'
      ? state.relationships.manager.name
      : ev.category === 'transfers'
        ? state.relationships.agent.name
        : ev.category === 'family'
          ? state.relationships.family.name
          : ev.category === 'international'
            ? 'National FA Desk'
            : ev.category === 'media'
              ? 'Press Office'
              : ev.category === 'injury'
                ? 'Club Physio'
                : 'Dressing Room';

  return {
    ...state,
    rngSeed: s,
    pendingEventId: ev.id,
    eventHistory: { ...state.eventHistory, [ev.id]: state.absoluteWeek },
    onceEventsDone: ev.oncePerCareer ? [...state.onceEventsDone, ev.id] : state.onceEventsDone,
    inbox: [
      {
        id: `ev-${ev.id}-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        sender,
        senderRole: ev.category.replace('_', ' '),
        subject: ev.title,
        body: ev.body,
        read: false,
        kind: 'event' as const,
        eventId: ev.id,
        resolved: false,
      },
      ...state.inbox,
    ].slice(0, GAME_CONFIG.maxInboxItems),
  };
}

export function applyEventEffect(state: CareerState, effect: EventEffect, fallbackTitle: string): CareerState {
  let next = state;
  const p = { ...next.player };
  p.condition = {
    fitness: clamp(p.condition.fitness + (effect.fitness ?? 0), 15, 100),
    form: clamp(p.condition.form + (effect.form ?? 0), 5, 100),
    morale: clamp(p.condition.morale + (effect.morale ?? 0), 0, 100),
    confidence: clamp(p.condition.confidence + (effect.confidence ?? 0), 0, 100),
    sharpness: clamp(p.condition.sharpness + (effect.sharpness ?? 0), 0, 100),
  };
  if (effect.money !== undefined) p.money = Math.max(0, p.money + effect.money);
  if (effect.reputation !== undefined) p.reputation = clamp(p.reputation + effect.reputation, 15, 99);
  if (effect.scandalHeat !== undefined) p.scandalHeat = clamp(p.scandalHeat + effect.scandalHeat, 0, 100);
  if (effect.abuseHeat !== undefined) p.abuseHeat = clamp(p.abuseHeat + effect.abuseHeat, 0, 100);
  if (effect.trainingScore !== undefined) p.trainingScore = clamp(p.trainingScore + effect.trainingScore, 0, 100);
  if (effect.injuryProneness !== undefined) {
    p.hidden = { ...p.hidden, injuryProneness: clamp(p.hidden.injuryProneness + effect.injuryProneness, 10, 95) };
  }
  if (effect.attributes) p.attributes = applyAttributeDelta(p.attributes, effect.attributes);
  if (effect.suspensionWeeks) p.suspensionWeeks = Math.max(p.suspensionWeeks, effect.suspensionWeeks);
  if (effect.coachingBadges) p.coachingBadges = true;

  next = { ...next, player: p };

  if (effect.relationships) {
    for (const [k, delta] of Object.entries(effect.relationships)) {
      if (delta === undefined) continue;
      const mem =
        effect.memory && effect.memory.who === k
          ? { summary: effect.memory.summary, tag: effect.memory.tag }
          : undefined;
      next = adjustRelationship(next, k as keyof CareerState['relationships'], delta, mem);
    }
  }
  if (effect.memory && (!effect.relationships || effect.relationships[effect.memory.who] === undefined)) {
    next = adjustRelationship(next, effect.memory.who, effect.memory.impact, {
      summary: effect.memory.summary,
      tag: effect.memory.tag,
    });
  }
  if (effect.addFlag) next = { ...next, flags: [...new Set([...next.flags, effect.addFlag])] };
  if (effect.removeFlag) next = { ...next, flags: next.flags.filter((f) => f !== effect.removeFlag) };

  if (effect.triggerInjury && !next.player.injury) {
    const inj = createInjury(next.rngSeed, effect.triggerInjury, next.player.position);
    next = {
      ...next,
      rngSeed: inj.seed,
      player: { ...next.player, injury: inj.value },
    };
  }
  if (effect.rushRecovery && next.player.injury) {
    next = rushPlayerBack(next).state;
  }
  if (effect.grantSponsor) next = grantRandomSponsor(next);
  if (effect.revokeSponsor && next.player.sponsors.length > 0) {
    next = { ...next, player: { ...next.player, sponsors: next.player.sponsors.slice(1) } };
  }
  if (effect.changeLifestyle) next = setLifestyleTier(next, effect.changeLifestyle);
  if (effect.requestLoan) next = { ...next, loanRequested: true };
  if (effect.triggerAgentOffer) next = generateContractOffers(next, 1);
  if (effect.fireAgent) {
    const nm = generatePersonName(next.rngSeed, next.player.primaryCountry);
    next = {
      ...next,
      rngSeed: nm.seed,
      relationships: {
        ...next.relationships,
        agent: {
          ...next.relationships.agent,
          name: `${nm.value.first} ${nm.value.last}`,
          score: 55,
          feePct: 0.08,
          memories: [
            {
              id: `agent-new-${next.season}-${next.week}`,
              season: next.season,
              week: next.week,
              summary: 'Hired to replace previous representative',
              impact: 0,
              tag: 'neutral',
            },
          ],
        },
      },
    };
  }
  if (effect.clubFriction) {
    next = {
      ...next,
      international: {
        ...next.international,
        clubFriction: clamp(next.international.clubFriction + effect.clubFriction, 0, 100),
      },
    };
  }
  if (effect.retireIntl) next = retireFromInternationalDuty(next);
  if (effect.switchNationality && next.player.secondaryCountry) {
    next = switchPlayerNationality(next, next.player.secondaryCountry);
  }
  if (effect.newsHeadline) {
    next = {
      ...next,
      news: [
        {
          id: `news-ev-${next.season}-${next.week}-${next.news.length}`,
          season: next.season,
          week: next.week,
          headline: effect.newsHeadline,
          detail: fallbackTitle,
          category: 'life' as const,
        },
        ...next.news,
      ].slice(0, GAME_CONFIG.maxNewsItems),
    };
  }
  return next;
}

export function resolveEventChoice(
  state: CareerState,
  eventId: string,
  choiceId: string,
): { state: CareerState; resultText: string } {
  const event = EVENT_BY_ID[eventId];
  if (!event) return { state: { ...state, pendingEventId: null }, resultText: 'Event expired.' };
  const choice = event.choices.find((c) => c.id === choiceId) ?? event.choices[0];
  const picked = weightedPick(state.rngSeed, choice.outcomes, (o) => o.weight);
  let next: CareerState = { ...state, rngSeed: picked.seed };

  next = applyEventEffect(next, picked.value.effect, event.title);

  // Mark corresponding inbox message resolved
  const nextInbox = next.inbox.map((msg) =>
    msg.eventId === eventId && !msg.resolved
      ? { ...msg, read: true, resolved: true, outcomeText: picked.value.resultText }
      : msg,
  );

  return {
    resultText: picked.value.resultText,
    state: {
      ...next,
      pendingEventId: next.pendingEventId === eventId ? null : next.pendingEventId,
      inbox: nextInbox,
      lastWeekSummary: [...next.lastWeekSummary, `${event.title}: ${picked.value.resultText}`].slice(-6),
    },
  };
}
