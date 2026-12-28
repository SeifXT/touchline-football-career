import { CLUB_BY_ID } from '../data/clubs';
import { COUNTRY_BY_CODE } from '../data/countries';
import { MATCH_MOMENTS } from '../data/matchMoments';
import { GAME_CONFIG } from '../config/gameConfig';
import { calculateOverall, maybeTriggerInjury } from './player';
import { adjustRelationship } from './relationships';
import { clamp, pick, randInt, shuffle, chance } from './rng';
import {
  advanceCupRound,
  applyPlayerLeagueResult,
  getPlayerWeekLeagueFixture,
  simulateScore,
} from './world';
import { getActiveCountryCode, pickInternationalOpponent } from './international';
import { acceptContractOffer } from './transfers';
import type {
  ActiveMatchMoment,
  ActiveMatchState,
  CareerState,
  MatchMomentTemplate,
  MiniGameType,
} from './types';

export function computeSelection(
  state: CareerState,
  opponentStrength: number,
  isTrialMatch = false,
  competitionKind?: ActiveMatchState['competitionKind'],
): { selection: ActiveMatchState['selection']; reason: string } {
  const p = state.player;
  if (p.injury) return { selection: 'injured' as never, reason: `Out injured (${p.injury.name}).` };
  if (p.suspensionWeeks > 0) return { selection: 'suspended' as never, reason: 'Serving a match suspension.' };
  if (isTrialMatch) return { selection: 'start', reason: 'Trial fixture — full chance to earn a deal.' };

  const ovr = calculateOverall(p.attributes, p.position);
  const clubStrength = p.clubId ? state.world.clubs[p.clubId]?.strength ?? 62 : opponentStrength;
  const relMgr = state.relationships.manager.score;
  const trustBonus = (relMgr - 50) * GAME_CONFIG.selection.managerTrustWeight;
  const formBonus = (p.condition.form - 50) * GAME_CONFIG.selection.formWeight;
  const fitBonus = (p.condition.fitness - 68) * GAME_CONFIG.selection.fitnessWeight;
  const trainBonus = (p.trainingScore - 55) * GAME_CONFIG.selection.trainingWeight;
  const rotationBonus =
    (competitionKind === 'domestic_cup' || competitionKind === 'friendly') &&
    (p.age <= 21 || p.contract?.role === 'youth' || p.contract?.role === 'fringe' || p.contract?.role === 'rotation')
      ? 5
      : 0;
  const score = ovr - clubStrength + trustBonus + formBonus + fitBonus + trainBonus + rotationBonus;

  if (score >= GAME_CONFIG.selection.startBuffer) {
    return {
      selection: 'start',
      reason: rotationBonus > 0 ? 'Handed a starting chance in a rotated lineup.' : 'Named in the starting eleven.',
    };
  }
  if (score >= GAME_CONFIG.selection.benchBuffer) {
    return {
      selection: 'bench',
      reason:
        relMgr < 42
          ? 'Dropped to the bench — trust with the manager feels strained.'
          : p.condition.fitness < 62
            ? 'Named on the bench to manage heavy legs.'
            : 'Listed among the substitutes — ready to impact late.',
    };
  }
  return {
    selection: 'left_out',
    reason:
      relMgr < 35
        ? 'Left out of the matchday squad completely. Things feel frosty with the boss.'
        : 'Left out of the travelling squad after a flat week in training.',
  };
}

export function getMiniGameDifficultyParams(
  state: CareerState,
  miniGame: MiniGameType,
  pressure: number,
): {
  windowSize: number; // 0.1..0.48
  speed: number; // multiplier
  reactionSeconds: number; // for GK save
  tremor: number; // aim drift
  autoSuccessChance: number;
} {
  const p = state.player;
  const relevantAttr =
    miniGame === 'penalty'
      ? (p.attributes.finishing + p.attributes.composure) / 2
      : miniGame === 'free_kick'
        ? (p.attributes.technique + p.attributes.passing) / 2
        : miniGame === 'one_on_one'
          ? (p.attributes.finishing + p.attributes.composure) / 2
          : miniGame === 'tackle_timing'
            ? (p.attributes.defending + p.attributes.pace) / 2
            : miniGame === 'header'
              ? (p.attributes.strength + p.attributes.positioning) / 2
              : miniGame === 'pass_timing'
                ? (p.attributes.passing + p.attributes.technique) / 2
                : (p.attributes.goalkeeping + p.attributes.positioning) / 2;

  const condFactor =
    (p.condition.fitness - 65) * 0.002 +
    (p.condition.morale - 50) * 0.0015 +
    (p.condition.confidence - 50) * 0.002;
  const pressureFactor = (pressure - 50) * 0.0022;
  const skillFactor = (relevantAttr - 55) * 0.0038;

  const baseWindow = GAME_CONFIG.match.minigameBaseWindow[miniGame] ?? 0.25;
  const windowSize = clamp(baseWindow + skillFactor + condFactor - pressureFactor * 0.7, 0.13, 0.44);
  const speed = clamp(1.0 + pressureFactor * 1.4 - skillFactor * 0.65, 0.7, 1.55);
  const reactionSeconds = clamp(0.95 + skillFactor * 0.9 + condFactor - pressureFactor * 0.5, 0.58, 1.45);
  const tremor = clamp(0.25 + pressureFactor * 1.8 - (p.attributes.composure - 50) * 0.008, 0.05, 0.9);
  const autoSuccessChance = clamp(0.46 + skillFactor * 1.15 + condFactor * 0.85 - pressureFactor * 0.4, 0.18, 0.86);

  return { windowSize, speed, reactionSeconds, tremor, autoSuccessChance };
}

export function createWeeklyMatch(state: CareerState): CareerState {
  if (state.activeMatch || state.player.injury || state.player.suspensionWeeks > 0) return state;

  let s = state.rngSeed;
  let compName = '';
  let compKind: ActiveMatchState['competitionKind'] = 'league';
  let homeClubId = state.player.clubId ?? 'arsenal';
  let awayClubId = 'chelsea';
  let isHome = true;
  let homeLabel = '';
  let awayLabel = '';
  let oppStrength = 65;
  let leagueId: string | undefined;
  let cupKey: string | undefined;
  let intlFixtureLabel: string | undefined;
  let isTrialMatch = false;

  // Priority 1: Trial match when unattached
  if (state.trial && state.trial.weeksRemaining > 0) {
    isTrialMatch = true;
    compKind = 'trial';
    compName = 'First-Team Trial Friendly';
    homeClubId = state.trial.clubId;
    const oppPool = Object.keys(state.world.clubs).filter(
      (id) => state.world.clubs[id].leagueId === state.trial!.leagueId && id !== state.trial!.clubId,
    );
    const opp = oppPool.length > 0 ? pick(s, oppPool) : { value: 'wrexham', seed: s };
    s = opp.seed;
    awayClubId = opp.value;
    homeLabel = CLUB_BY_ID[homeClubId]?.name ?? homeClubId;
    awayLabel = CLUB_BY_ID[awayClubId]?.name ?? awayClubId;
    oppStrength = state.world.clubs[awayClubId]?.strength ?? 58;
    leagueId = state.trial.leagueId;
  }
  // Priority 2: International match (when called up on window or summer tournament)
  else if (
    state.international.calledUp &&
    (GAME_CONFIG.internationalWindows.includes(state.week) ||
      (state.world.intlTournament && !state.world.intlTournament.playerEliminated && state.world.intlTournament.nextWeek === state.week))
  ) {
    const activeCode = getActiveCountryCode(state);
    const activeCountry = COUNTRY_BY_CODE[activeCode];
    const oppPick = pickInternationalOpponent(s, activeCode);
    s = oppPick.seed;
    const oppCountry = COUNTRY_BY_CODE[oppPick.value];
    compKind = 'international';
    const isTourn = state.week >= GAME_CONFIG.tournamentWindowStart && state.world.intlTournament;
    compName = isTourn
      ? state.world.intlTournament!.name
      : state.week === 16
        ? 'Nations League'
        : state.week === 28
          ? 'Qualifier'
          : 'International Friendly';
    homeClubId = activeCode;
    awayClubId = oppPick.value;
    homeLabel = state.international.callupLevel === 'u21' ? `${activeCountry?.name ?? activeCode} U21` : activeCountry?.name ?? activeCode;
    awayLabel = state.international.callupLevel === 'u21' ? `${oppCountry?.name ?? oppPick.value} U21` : oppCountry?.name ?? oppPick.value;
    oppStrength = oppCountry?.strength ?? 72;
    intlFixtureLabel = compName;
  }
  // Priority 3: Player club domestic or European cup scheduled this week
  else if (state.player.clubId) {
    const cid = state.player.clubId;
    const clubDef = CLUB_BY_ID[cid];
    const domCup = clubDef ? state.world.domesticCups[clubDef.country] : undefined;
    const euroMatch = (['ucl', 'uel', 'uecl'] as const).find(
      (k) => !state.world.europeanCups[k].playerEliminated && state.world.europeanCups[k].nextWeek === state.week && state.world.europeanCups[k].nextOpponentId,
    );

    if (euroMatch) {
      const cup = state.world.europeanCups[euroMatch];
      compKind = 'europe';
      compName = `${cup.name} · ${cup.roundNames[cup.currentRound] ?? 'KO'}`;
      cupKey = euroMatch;
      homeClubId = cid;
      awayClubId = cup.nextOpponentId!;
      homeLabel = CLUB_BY_ID[homeClubId]?.name ?? homeClubId;
      awayLabel = CLUB_BY_ID[awayClubId]?.name ?? awayClubId;
      oppStrength = state.world.clubs[awayClubId]?.strength ?? 78;
    } else if (domCup && !domCup.playerEliminated && domCup.nextWeek === state.week && domCup.nextOpponentId) {
      compKind = 'domestic_cup';
      compName = `${domCup.name} · ${domCup.roundNames[domCup.currentRound] ?? 'Round'}`;
      cupKey = `domestic:${clubDef!.country}`;
      homeClubId = cid;
      awayClubId = domCup.nextOpponentId;
      homeLabel = CLUB_BY_ID[homeClubId]?.name ?? homeClubId;
      awayLabel = CLUB_BY_ID[awayClubId]?.name ?? awayClubId;
      oppStrength = state.world.clubs[awayClubId]?.strength ?? 64;
    } else if (state.week === 2 || state.week === 4) {
      compKind = 'friendly';
      compName = 'Pre-Season Friendly';
      const sameCountryPool = Object.keys(state.world.clubs).filter(
        (id) => id !== cid && !CLUB_BY_ID[id]?.isEuropeanGuest && CLUB_BY_ID[id]?.country === clubDef?.country,
      );
      const fallbackPool = Object.keys(state.world.clubs).filter((id) => id !== cid);
      const pool = sameCountryPool.length > 0 ? sameCountryPool : fallbackPool;
      const pickedOpp = pick(s, pool);
      s = pickedOpp.seed;
      const oppId = pickedOpp.value;
      isHome = state.week === 2;
      homeClubId = isHome ? cid : oppId;
      awayClubId = isHome ? oppId : cid;
      homeLabel = CLUB_BY_ID[homeClubId]?.name ?? homeClubId;
      awayLabel = CLUB_BY_ID[awayClubId]?.name ?? awayClubId;
      oppStrength = state.world.clubs[oppId]?.strength ?? 62;
    } else {
      const fxData = getPlayerWeekLeagueFixture(state);
      if (!fxData) return { ...state, rngSeed: s };
      const { fixture } = fxData;
      leagueId = fxData.leagueId;
      compKind = 'league';
      compName = CLUB_BY_ID[cid] ? `${state.world.clubs[cid].leagueId.replace('_', ' ')} Fixture` : 'League Match';
      isHome = fixture.homeId === cid;
      homeClubId = fixture.homeId;
      awayClubId = fixture.awayId;
      homeLabel = CLUB_BY_ID[homeClubId]?.name ?? homeClubId;
      awayLabel = CLUB_BY_ID[awayClubId]?.name ?? awayClubId;
      const oppId = isHome ? awayClubId : homeClubId;
      oppStrength = state.world.clubs[oppId]?.strength ?? 64;
    }
  } else {
    return state;
  }

  const sel = computeSelection(state, oppStrength, isTrialMatch, compKind);

  // Base simulated match score
  const myStrength =
    compKind === 'international'
      ? COUNTRY_BY_CODE[homeClubId]?.strength ?? 75
      : state.world.clubs[isHome ? homeClubId : awayClubId]?.strength ?? 64;
  const sim = simulateScore(
    s,
    isHome ? myStrength : oppStrength,
    isHome ? oppStrength : myStrength,
    compKind === 'domestic_cup' || compKind === 'europe',
  );
  s = sim.seed;
  const playerTeamScore = isHome ? sim.homeGoals : sim.awayGoals;
  const opponentScore = isHome ? sim.awayGoals : sim.homeGoals;

  // Build 2–5 moments for starter, 0–2 for bench
  const numMomentsRoll =
    sel.selection === 'start'
      ? randInt(s, GAME_CONFIG.match.minMomentsStart, GAME_CONFIG.match.maxMomentsStart)
      : sel.selection === 'bench'
        ? randInt(s, GAME_CONFIG.match.minMomentsBench, GAME_CONFIG.match.maxMomentsBench)
        : { value: 0, seed: s };
  s = numMomentsRoll.seed;
  const count = numMomentsRoll.value;

  const posPool = MATCH_MOMENTS.filter((m) => m.positions.includes(state.player.position));
  const mgPool = posPool.filter((m) => m.kind === 'minigame');
  const decPool = posPool.filter((m) => m.kind === 'decision');

  const pickedTemplates: MatchMomentTemplate[] = [];
  if (count >= 1 && mgPool.length > 0) {
    const shufMg = shuffle(s, mgPool);
    s = shufMg.seed;
    pickedTemplates.push(...shufMg.value.slice(0, Math.min(2, Math.max(1, Math.floor(count / 2)))));
  }
  const remDec = count - pickedTemplates.length;
  if (remDec > 0 && decPool.length > 0) {
    const shufDec = shuffle(s, decPool);
    s = shufDec.seed;
    pickedTemplates.push(...shufDec.value.slice(0, remDec));
  }
  const finalShuf = shuffle(s, pickedTemplates);
  s = finalShuf.seed;

  const moments: ActiveMatchMoment[] = finalShuf.value
    .map((tpl, idx) => {
      const minR = randInt(s, tpl.minuteRange[0], tpl.minuteRange[1]);
      s = minR.seed;
      const compBonus = compKind === 'europe' ? 14 : compKind === 'international' ? 16 : compKind === 'domestic_cup' ? 8 : isTrialMatch ? 12 : 0;
      const pressure = clamp(tpl.pressureBase + compBonus + (state.player.abuseHeat * 0.15), 25, 98);
      return {
        index: idx,
        minute: minR.value,
        template: tpl,
        pressure: Math.round(pressure),
        resolved: false,
      };
    })
    .sort((a, b) => a.minute - b.minute)
    .map((m, i) => ({ ...m, index: i }));

  const match: ActiveMatchState = {
    id: `match-${state.season}-${state.week}-${compKind}`,
    week: state.week,
    season: state.season,
    competitionName: compName,
    competitionKind: compKind,
    homeClubId,
    awayClubId,
    isHome,
    playerTeamScore,
    opponentScore,
    selection: sel.selection,
    selectionReason: sel.reason,
    homeLabel,
    awayLabel,
    opponentStrength: oppStrength,
    moments,
    currentMomentIndex: 0,
    phase: 'selection',
    rating: GAME_CONFIG.match.baseRating,
    goals: 0,
    assists: 0,
    saves: 0,
    yellowCards: 0,
    redCard: false,
    injuryOccurred: null,
    falloutSummary: [],
    leagueId,
    cupKey,
    intlFixtureLabel,
    isTrialMatch,
  };

  return { ...state, rngSeed: s, activeMatch: match };
}

export function startActiveMatch(state: CareerState): CareerState {
  if (!state.activeMatch) return state;
  if (state.activeMatch.moments.length === 0 || state.activeMatch.selection === 'left_out') {
    return finalizeActiveMatch(state);
  }
  return {
    ...state,
    activeMatch: {
      ...state.activeMatch,
      phase: 'playing',
    },
  };
}

export function resolveMatchDecision(state: CareerState, optionId: string): CareerState {
  const m = state.activeMatch;
  if (!m || m.phase !== 'playing') return state;
  const moment = m.moments[m.currentMomentIndex];
  if (!moment || moment.resolved || moment.template.kind !== 'decision') return state;

  const opt = moment.template.options?.find((o) => o.id === optionId) ?? moment.template.options?.[0];
  if (!opt) return state;

  const p = state.player;
  const primaryVal = p.attributes[opt.keyAttr];
  const secondaryVal = opt.secondaryAttr ? p.attributes[opt.secondaryAttr] : primaryVal;
  const skill = primaryVal * 0.65 + secondaryVal * 0.35;
  const condShift = (p.condition.fitness - 65) * 0.16 + (p.condition.confidence - 50) * 0.14;
  const pressureDrag = (moment.pressure - 50) * 0.12;
  const successProb = clamp(0.5 + (skill - opt.difficulty + condShift - pressureDrag) * 0.014, 0.12, 0.92);

  const roll = chance(state.rngSeed, successProb);
  let next: CareerState = { ...state, rngSeed: roll.seed };
  const ok = roll.value;
  const out = ok ? opt.successOutcome : opt.failOutcome;

  next = adjustRelationship(next, 'manager', out.managerDelta);
  next = adjustRelationship(next, 'fans', out.fansDelta);
  next = adjustRelationship(next, 'teammates', out.teammatesDelta);

  const updatedMoment: ActiveMatchMoment = {
    ...moment,
    resolved: true,
    succeeded: ok,
    resultText: out.commentary,
    ratingDelta: out.ratingDelta,
  };
  const nextMoments = [...m.moments];
  nextMoments[m.currentMomentIndex] = updatedMoment;

  let injuryOccurred = m.injuryOccurred;
  if (!ok && 'injuryRisk' in out && out.injuryRisk) {
    const injHit = chance(next.rngSeed, out.injuryRisk);
    next = { ...next, rngSeed: injHit.seed };
    if (injHit.value) {
      const inj = maybeTriggerInjury(next, 'match', 4.5);
      next = { ...next, rngSeed: inj.seed };
      if (inj.injury) injuryOccurred = inj.injury;
    }
  }

  const nextMatch: ActiveMatchState = {
    ...m,
    moments: nextMoments,
    currentMomentIndex: m.currentMomentIndex + 1,
    rating: clamp(Number((m.rating + out.ratingDelta).toFixed(2)), 2.5, 10.0),
    goals: m.goals + ('goalScored' in out && out.goalScored ? 1 : 0),
    assists: m.assists + ('assist' in out && out.assist ? 1 : 0),
    saves: m.saves + ('goalPrevented' in out && out.goalPrevented && p.position === 'GK' ? 1 : 0),
    playerTeamScore: m.playerTeamScore + ('goalScored' in out && out.goalScored ? 1 : 0),
    opponentScore: m.opponentScore + ('goalConceded' in out && out.goalConceded ? 1 : 0),
    yellowCards: m.yellowCards + (out.yellowCard ? 1 : 0),
    redCard: m.redCard || Boolean(out.redCard),
    injuryOccurred,
  };

  next = {
    ...next,
    activeMatch: nextMatch,
    player: {
      ...next.player,
      condition: {
        ...next.player.condition,
        confidence: clamp(next.player.condition.confidence + out.confidenceDelta, 0, 100),
        morale: clamp(next.player.condition.morale + out.moraleDelta, 0, 100),
      },
    },
  };

  if (nextMatch.currentMomentIndex >= nextMatch.moments.length || nextMatch.redCard) {
    return finalizeActiveMatch(next);
  }
  return next;
}

export function resolveMatchMiniGame(
  state: CareerState,
  succeeded: boolean,
  autoResolved = false,
): CareerState {
  const m = state.activeMatch;
  if (!m || m.phase !== 'playing') return state;
  const moment = m.moments[m.currentMomentIndex];
  if (!moment || moment.resolved || moment.template.kind !== 'minigame') return state;

  const tpl = moment.template;
  const out = succeeded ? tpl.miniGameSuccess! : tpl.miniGameFail!;
  let next = state;
  next = adjustRelationship(next, 'manager', out.managerDelta);
  next = adjustRelationship(next, 'fans', out.fansDelta);

  const updatedMoment: ActiveMatchMoment = {
    ...moment,
    resolved: true,
    succeeded,
    resultText: out.commentary,
    ratingDelta: out.ratingDelta,
    autoResolved,
  };
  const nextMoments = [...m.moments];
  nextMoments[m.currentMomentIndex] = updatedMoment;

  const nextMatch: ActiveMatchState = {
    ...m,
    moments: nextMoments,
    currentMomentIndex: m.currentMomentIndex + 1,
    rating: clamp(Number((m.rating + out.ratingDelta).toFixed(2)), 2.5, 10.0),
    goals: m.goals + ('goalScored' in out && out.goalScored && !('assist' in out && out.assist) ? 1 : 0),
    assists: m.assists + ('assist' in out && out.assist ? 1 : 0),
    saves: m.saves + ('goalPrevented' in out && out.goalPrevented && next.player.position === 'GK' ? 1 : 0),
    playerTeamScore: m.playerTeamScore + ('goalScored' in out && out.goalScored ? 1 : 0),
    opponentScore: m.opponentScore + ('goalConceded' in out && out.goalConceded ? 1 : 0),
    yellowCards: m.yellowCards + ('yellowCard' in out && out.yellowCard ? 1 : 0),
  };

  next = {
    ...next,
    activeMatch: nextMatch,
    player: {
      ...next.player,
      condition: {
        ...next.player.condition,
        confidence: clamp(next.player.condition.confidence + out.confidenceDelta, 0, 100),
      },
    },
  };

  if (nextMatch.currentMomentIndex >= nextMatch.moments.length) {
    return finalizeActiveMatch(next);
  }
  return next;
}

export function autoResolveCurrentMiniGame(state: CareerState): CareerState {
  const m = state.activeMatch;
  if (!m) return state;
  const moment = m.moments[m.currentMomentIndex];
  if (!moment || moment.template.kind !== 'minigame' || !moment.template.miniGame) return state;
  const params = getMiniGameDifficultyParams(state, moment.template.miniGame, moment.pressure);
  const roll = chance(state.rngSeed, params.autoSuccessChance);
  return resolveMatchMiniGame({ ...state, rngSeed: roll.seed }, roll.value, true);
}

export function finalizeActiveMatch(state: CareerState): CareerState {
  const m = state.activeMatch;
  if (!m || m.phase === 'fallout') return state;

  let next = state;
  const fallout: string[] = [];
  const p = next.player;

  // Did player play?
  const played = m.selection === 'start' || m.selection === 'bench';
  const finalRating = clamp(
    Number((m.rating + (m.playerTeamScore > m.opponentScore ? 0.35 : m.playerTeamScore === m.opponentScore ? 0.05 : -0.25)).toFixed(1)),
    3.0,
    10.0,
  );
  const cleanSheet = played && m.opponentScore === 0;

  // Record match injury if not already triggered
  let matchInjury = m.injuryOccurred;
  if (played && !matchInjury) {
    const injCheck = maybeTriggerInjury(next, 'match', m.selection === 'start' ? 1.0 : 0.45);
    next = { ...next, rngSeed: injCheck.seed };
    if (injCheck.injury) matchInjury = injCheck.injury;
  }

  // Update standings or cup progression
  const hg = m.isHome ? m.playerTeamScore : m.opponentScore;
  const ag = m.isHome ? m.opponentScore : m.playerTeamScore;

  if (m.competitionKind === 'league' && m.leagueId) {
    next = applyPlayerLeagueResult(next, m.leagueId, m.homeClubId, m.awayClubId, hg, ag);
  } else if (m.competitionKind === 'domestic_cup' && m.cupKey?.startsWith('domestic:')) {
    const country = m.cupKey.split(':')[1];
    const cup = next.world.domesticCups[country];
    if (cup && !cup.winnerId) {
      const adv = advanceCupRound(next.rngSeed, cup, next.world.clubs, p.clubId, { hg, ag });
      next = {
        ...next,
        rngSeed: adv.seed,
        world: { ...next.world, domesticCups: { ...next.world.domesticCups, [country]: adv.cup } },
      };
      fallout.push(adv.playerWon ? `Through to the next round of the ${cup.name}!` : `Knocked out of the ${cup.name}.`);
      if (adv.cup.winnerId && adv.cup.winnerId === p.clubId) {
        next = {
          ...next,
          trophies: [...next.trophies, { season: next.season, title: cup.name, clubName: CLUB_BY_ID[p.clubId!]?.name ?? '' }],
        };
      }
    }
  } else if (m.competitionKind === 'europe' && m.cupKey && (m.cupKey === 'ucl' || m.cupKey === 'uel' || m.cupKey === 'uecl')) {
    const cup = next.world.europeanCups[m.cupKey];
    if (cup && !cup.winnerId) {
      const adv = advanceCupRound(next.rngSeed, cup, next.world.clubs, p.clubId, { hg, ag });
      next = {
        ...next,
        rngSeed: adv.seed,
        world: {
          ...next.world,
          europeanCups: { ...next.world.europeanCups, [m.cupKey]: adv.cup },
        },
      };
      fallout.push(adv.playerWon ? `Huge European night — advancing in ${cup.name}!` : `Eliminated from ${cup.name}.`);
      if (adv.cup.winnerId && adv.cup.winnerId === p.clubId) {
        next = {
          ...next,
          trophies: [...next.trophies, { season: next.season, title: cup.name, clubName: CLUB_BY_ID[p.clubId!]?.name ?? '' }],
        };
      }
    }
  }

  // Handle trial update
  let nextTrial = next.trial;
  if (m.isTrialMatch && nextTrial) {
    const nPlayed = nextTrial.matchesPlayed + 1;
    const avg = (nextTrial.averageRating * nextTrial.matchesPlayed + finalRating) / nPlayed;
    const rem = nextTrial.weeksRemaining - 1;
    nextTrial = { ...nextTrial, matchesPlayed: nPlayed, averageRating: Number(avg.toFixed(2)), weeksRemaining: rem };
    if (rem <= 0) {
      if (avg >= GAME_CONFIG.contracts.trialPassThreshold) {
        const clubName = CLUB_BY_ID[nextTrial.clubId]?.name ?? nextTrial.clubId;
        const wage = Math.round((GAME_CONFIG.contracts.baseWeeklyWageByTier[3] ?? 1100) * (avg >= 7.2 ? 1.35 : 1.0));
        next = {
          ...next,
          trial: null,
          offers: [
            {
              id: `trial-deal-${next.season}-${next.week}`,
              clubId: nextTrial.clubId,
              leagueId: nextTrial.leagueId,
              type: 'trial_contract',
              weeklyWage: wage,
              years: 1,
              role: avg >= 7.2 ? 'starter' : 'rotation',
              goalBonus: Math.round(wage * 0.1),
              cleanSheetBonus: Math.round(wage * 0.1),
              releaseClause: wage * 52 * 3,
              signingFee: Math.round(wage * 1.5),
              transferFee: 0,
              expiresInWeeks: 4,
              roundsLeft: 2,
              clubPatience: 75,
              message: `${clubName} were impressed during your trial and offered a 1-year contract!`,
            },
            ...next.offers,
          ],
        };
        fallout.push(`Trial passed (${avg.toFixed(1)} avg)! Contract offer sent to Contract Talks.`);
        nextTrial = null;
      } else {
        fallout.push(`Trial ended (${avg.toFixed(1)} avg) without an offer. Keep grafting and line up another shot.`);
        nextTrial = null;
      }
    } else {
      fallout.push(`Solid trial outing (${finalRating.toFixed(1)}). One more chance next week to seal the deal.`);
    }
  }

  // Condition, form, suspension, bonuses & international stats
  const fitCost =
    m.selection === 'start'
      ? GAME_CONFIG.condition.matchFitnessCostStart
      : m.selection === 'bench'
        ? GAME_CONFIG.condition.matchFitnessCostBench
        : 0;
  const travelCost = m.competitionKind === 'international' ? GAME_CONFIG.condition.internationalTravelFatigue : 0;
  const goalBonus = (m.goals * (p.contract?.goalBonus ?? 0)) + (cleanSheet ? (p.contract?.cleanSheetBonus ?? 0) : 0);
  const newForm = played ? clamp(p.condition.form + (finalRating - 6.3) * 6.5, 10, 100) : clamp(p.condition.form - 2, 10, 100);
  const newRep = played ? clamp(p.reputation + (finalRating >= 7.5 ? 1 : finalRating <= 5.0 ? -1 : 0), 15, 99) : p.reputation;

  let nextIntl = next.international;
  if (m.competitionKind === 'international' && played) {
    const isSenior = nextIntl.callupLevel === 'senior';
    nextIntl = {
      ...nextIntl,
      u21Caps: nextIntl.u21Caps + (isSenior ? 0 : 1),
      u21Goals: nextIntl.u21Goals + (isSenior ? 0 : m.goals),
      seniorCaps: nextIntl.seniorCaps + (isSenior ? 1 : 0),
      seniorGoals: nextIntl.seniorGoals + (isSenior ? m.goals : 0),
      seniorCleanSheets: nextIntl.seniorCleanSheets + (isSenior && cleanSheet ? 1 : 0),
      clubFriction: clamp(nextIntl.clubFriction + GAME_CONFIG.international.clubFrictionPerCallup, 0, 100),
    };
    if (isSenior && !next.player.committedCountry) {
      // Cap-tied on competitive senior appearance!
      next = {
        ...next,
        player: { ...next.player, committedCountry: getActiveCountryCode(next) },
      };
    }
    if (matchInjury) {
      nextIntl = { ...nextIntl, clubFriction: clamp(nextIntl.clubFriction + GAME_CONFIG.international.clubFrictionOnInjury, 0, 100) };
      next = adjustRelationship(next, 'manager', -9, { summary: 'Returned injured from international duty', tag: 'negative' });
      fallout.push('Your club manager is furious you picked up a knock away with your country.');
    }
  }

  if (m.redCard) {
    fallout.push('Sent off — two-week suspension ahead.');
  } else if (m.yellowCards >= 2) {
    fallout.push('Yellow-card trouble — the staff demands sharper discipline.');
  }
  if (goalBonus > 0) fallout.push(`Match bonuses earned: £${goalBonus.toLocaleString()}.`);
  if (matchInjury) fallout.push(`Injury setback: ${matchInjury.name} (~${matchInjury.weeksRemaining} weeks out).`);

  // Headline
  const scoreStr = `${m.homeLabel} ${hg}–${ag} ${m.awayLabel}`;
  fallout.unshift(
    played
      ? `${scoreStr} · Rating ${finalRating.toFixed(1)}${m.goals ? ` · ${m.goals} goal${m.goals > 1 ? 's' : ''}` : ''}${m.assists ? ` · ${m.assists} ast` : ''}`
      : `${scoreStr} · Unused / left out of squad.`,
  );

  // Subtle online abuse spark after poor game
  const abuseBump = played && finalRating <= 5.1 ? 14 : 0;
  if (abuseBump > 0) fallout.push('Clips of your performance are catching heat online.');

  const cur = next.currentSeason;
  const nextSeasonStats = played
    ? {
        ...cur,
        apps: cur.apps + 1,
        starts: cur.starts + (m.selection === 'start' ? 1 : 0),
        goals: cur.goals + m.goals,
        assists: cur.assists + m.assists,
        cleanSheets: cur.cleanSheets + (cleanSheet ? 1 : 0),
        yellowCards: cur.yellowCards + m.yellowCards,
        redCards: cur.redCards + (m.redCard ? 1 : 0),
        ratingSum: Number((cur.ratingSum + finalRating).toFixed(2)),
        intlApps: cur.intlApps + (m.competitionKind === 'international' ? 1 : 0),
        intlGoals: cur.intlGoals + (m.competitionKind === 'international' ? m.goals : 0),
        lastMatchRatings: [...cur.lastMatchRatings.slice(-4), finalRating],
      }
    : cur;

  next = {
    ...next,
    trial: nextTrial,
    international: nextIntl,
    currentSeason: nextSeasonStats,
    player: {
      ...next.player,
      condition: {
        ...next.player.condition,
        fitness: clamp(next.player.condition.fitness - fitCost - travelCost, GAME_CONFIG.condition.fitnessFloor, 100),
        form: newForm,
        sharpness: clamp(next.player.condition.sharpness + (played ? 8 : -3), 0, 100),
        morale: clamp(next.player.condition.morale + (finalRating >= 7.2 ? 5 : finalRating <= 5.0 ? -5 : 0), 0, 100),
      },
      reputation: newRep,
      money: next.player.money + goalBonus,
      totalEarnings: next.player.totalEarnings + goalBonus,
      suspensionWeeks: m.redCard ? Math.max(next.player.suspensionWeeks, 2) : next.player.suspensionWeeks,
      injury: matchInjury ?? next.player.injury,
      abuseHeat: clamp(next.player.abuseHeat + abuseBump, 0, 100),
      lastSelection: m.isTrialMatch ? 'trial' : m.selection,
    },
    activeMatch: {
      ...m,
      phase: 'fallout',
      rating: finalRating,
      injuryOccurred: matchInjury,
      falloutSummary: fallout,
    },
    news: [
      {
        id: `news-m-${next.season}-${next.week}`,
        season: next.season,
        week: next.week,
        headline: played ? `${scoreStr} — ${finalRating.toFixed(1)} rating for ${p.lastName}` : `${scoreStr} — ${p.lastName} watches from outside`,
        detail: fallout[0],
        category: 'match' as const,
      },
      ...next.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };

  // Helper check: avoid unused import warning
  void acceptContractOffer;
  return next;
}

export interface NextMatchPreview {
  competitionName: string;
  opponentId: string;
  opponentName: string;
  venue: 'Home' | 'Away' | 'Neutral';
  week: number;
  isThisWeek: boolean;
}

export function getNextMatchPreview(state: CareerState): NextMatchPreview | null {
  if (state.player.retired) return null;

  if (state.trial && state.trial.weeksRemaining > 0) {
    return {
      competitionName: 'Trial Friendly',
      opponentId: state.trial.clubId,
      opponentName: `${CLUB_BY_ID[state.trial.clubId]?.name ?? state.trial.clubId} XI`,
      venue: 'Home',
      week: state.week,
      isThisWeek: true,
    };
  }

  if (state.activeMatch) {
    const oppId = state.activeMatch.isHome ? state.activeMatch.awayClubId : state.activeMatch.homeClubId;
    return {
      competitionName: state.activeMatch.competitionName,
      opponentId: oppId,
      opponentName: state.activeMatch.isHome ? state.activeMatch.awayLabel : state.activeMatch.homeLabel,
      venue: state.activeMatch.competitionKind === 'international' ? 'Neutral' : state.activeMatch.isHome ? 'Home' : 'Away',
      week: state.activeMatch.week,
      isThisWeek: true,
    };
  }

  const cid = state.player.clubId;
  if (!cid) return null;

  if (state.international.calledUp && GAME_CONFIG.internationalWindows.includes(state.week)) {
    const activeCode = getActiveCountryCode(state);
    const activeCountry = COUNTRY_BY_CODE[activeCode];
    return {
      competitionName: state.week === 16 ? 'Nations League' : state.week === 28 ? 'Qualifier' : 'International Window',
      opponentId: activeCode,
      opponentName: `${activeCountry?.name ?? activeCode} Call-Up`,
      venue: 'Neutral',
      week: state.week,
      isThisWeek: true,
    };
  }

  const clubDef = CLUB_BY_ID[cid];
  const euroMatch = (['ucl', 'uel', 'uecl'] as const).find(
    (k) => !state.world.europeanCups[k].playerEliminated && state.world.europeanCups[k].nextWeek === state.week && state.world.europeanCups[k].nextOpponentId,
  );
  if (euroMatch) {
    const cup = state.world.europeanCups[euroMatch];
    const oppId = cup.nextOpponentId!;
    return {
      competitionName: cup.name,
      opponentId: oppId,
      opponentName: CLUB_BY_ID[oppId]?.name ?? oppId,
      venue: 'Home',
      week: state.week,
      isThisWeek: true,
    };
  }

  const domCup = clubDef ? state.world.domesticCups[clubDef.country] : undefined;
  if (domCup && !domCup.playerEliminated && domCup.nextWeek === state.week && domCup.nextOpponentId) {
    const oppId = domCup.nextOpponentId;
    return {
      competitionName: domCup.name,
      opponentId: oppId,
      opponentName: CLUB_BY_ID[oppId]?.name ?? oppId,
      venue: 'Home',
      week: state.week,
      isThisWeek: true,
    };
  }

  if (state.week === 2 || state.week === 4) {
    const sameCountryPool = Object.keys(state.world.clubs).filter(
      (id) => id !== cid && !CLUB_BY_ID[id]?.isEuropeanGuest && CLUB_BY_ID[id]?.country === clubDef?.country,
    );
    const pool = sameCountryPool.length > 0 ? sameCountryPool : Object.keys(state.world.clubs).filter((id) => id !== cid);
    const oppId = pool.length > 0 ? pick(state.rngSeed, pool).value : cid;
    return {
      competitionName: 'Pre-Season Friendly',
      opponentId: oppId,
      opponentName: CLUB_BY_ID[oppId]?.name ?? 'Pre-Season Opponent',
      venue: state.week === 2 ? 'Home' : 'Away',
      week: state.week,
      isThisWeek: true,
    };
  }

  const league = state.world.clubs[cid] ? state.world.leagues[state.world.clubs[cid].leagueId] : undefined;
  if (!league) return null;
  const fx = league.fixtures
    .filter((f) => !f.played && (f.homeId === cid || f.awayId === cid))
    .sort((a, b) => a.week - b.week)[0];
  if (!fx) return null;

  const isHome = fx.homeId === cid;
  const oppId = isHome ? fx.awayId : fx.homeId;
  return {
    competitionName: `${league.leagueId.replace('_', ' ')} Fixture`,
    opponentId: oppId,
    opponentName: CLUB_BY_ID[oppId]?.name ?? oppId,
    venue: isHome ? 'Home' : 'Away',
    week: fx.week,
    isThisWeek: fx.week <= state.week,
  };
}
