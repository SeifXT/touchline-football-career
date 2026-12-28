import { COUNTRIES, COUNTRY_BY_CODE } from '../data/countries';
import { GAME_CONFIG } from '../config/gameConfig';
import { calculateOverall } from './player';
import { clamp, pick, chance } from './rng';
import { buildCup } from './world';
import type { CareerState, CupState } from './types';

export function getActiveCountryCode(state: CareerState): string {
  return state.player.committedCountry ?? state.player.primaryCountry;
}

export function getSummerTournamentInfo(year: number, countryCode: string): { name: string; kind: 'world_cup' | 'continental' | 'nations_league' } | null {
  const country = COUNTRY_BY_CODE[countryCode];
  if (!country) return null;
  // 2026-27 season ends summer 2027 (Continental cycle staggered); 2030 = World Cup, 2028 = Euro/Copa/etc., 2029 = Nations League
  if (year % 4 === 2) return { name: 'FIFA World Cup', kind: 'world_cup' };
  if (year % 4 === 0) return { name: country.continentalCup, kind: 'continental' };
  if (year % 2 === 1 && country.confederation === 'UEFA') return { name: 'UEFA Nations League Finals', kind: 'nations_league' };
  if (year % 2 === 1 && country.confederation === 'CAF') return { name: 'Africa Cup of Nations', kind: 'continental' };
  if (year % 2 === 1 && country.confederation === 'CONCACAF') return { name: 'CONCACAF Gold Cup', kind: 'continental' };
  if (year % 2 === 1) return { name: `${country.confederation} Nations Shield`, kind: 'nations_league' };
  return null;
}

export function evaluateInternationalCallup(state: CareerState): CareerState {
  if (state.international.retiredIntl || state.player.injury || state.player.retired) {
    return {
      ...state,
      international: { ...state.international, calledUp: false, callupLevel: 'none', callupCountry: null },
    };
  }
  const isWindow = GAME_CONFIG.internationalWindows.includes(state.week);
  const isTournamentStart = state.week === GAME_CONFIG.tournamentWindowStart;
  if (!isWindow && !isTournamentStart) return state;

  const countryCode = getActiveCountryCode(state);
  const country = COUNTRY_BY_CODE[countryCode] ?? COUNTRIES[0];
  const ovr = calculateOverall(state.player.attributes, state.player.position);
  const formScore = (state.player.condition.form - 50) * 0.16;
  const effective = ovr + formScore;

  let s = state.rngSeed;
  const seniorThreshold = Math.round(country.strength - 11);
  const u21Threshold = Math.round(country.strength - 22);

  let callupLevel: 'none' | 'u21' | 'senior' = 'none';
  let callupCountry: string | null = null;
  let pendingDual = state.international.pendingDualApproach;

  // Check if secondary country approaches before player is cap-tied
  if (
    !state.player.committedCountry &&
    state.player.secondaryCountry &&
    !pendingDual &&
    ovr >= 60
  ) {
    const sec = COUNTRY_BY_CODE[state.player.secondaryCountry];
    if (sec && effective >= sec.strength - 14) {
      const apr = chance(s, 0.35);
      s = apr.seed;
      if (apr.value) {
        pendingDual = sec.code;
      }
    }
  }

  if (effective >= seniorThreshold && state.player.reputation >= 56) {
    callupLevel = 'senior';
    callupCountry = countryCode;
  } else if (state.player.age <= GAME_CONFIG.international.u21MaxAge && effective >= u21Threshold) {
    callupLevel = 'u21';
    callupCountry = countryCode;
  } else if (!state.player.committedCountry && state.player.secondaryCountry) {
    const sec = COUNTRY_BY_CODE[state.player.secondaryCountry];
    if (sec && effective >= sec.strength - 12 && state.player.age >= 19) {
      pendingDual = sec.code;
    }
  }

  // If previously senior regular and now dropped, record it
  const wasRegular = state.international.seniorCaps >= 3;
  const droppedRecently = wasRegular && callupLevel === 'none';

  // Captaincy milestone
  const isCaptain =
    state.international.isCaptain ||
    (callupLevel === 'senior' && state.international.seniorCaps >= 28 && ovr >= country.strength - 4 && state.player.age >= 24);

  let intlTournament: CupState | null = state.world.intlTournament;
  if (isTournamentStart && callupLevel === 'senior') {
    const seasonEndYear = GAME_CONFIG.startYear + state.season;
    const tInfo = getSummerTournamentInfo(seasonEndYear, countryCode);
    if (tInfo) {
      const pool =
        tInfo.kind === 'world_cup'
          ? [...COUNTRIES].sort((a, b) => b.strength - a.strength).slice(0, 16).map((c) => c.code)
          : COUNTRIES.filter((c) => c.confederation === country.confederation).slice(0, 8).map((c) => c.code);
      if (!pool.includes(countryCode)) pool[0] = countryCode;
      const built = buildCup(s, `intl-${seasonEndYear}`, tInfo.name, 'international', pool, undefined, countryCode);
      s = built.seed;
      intlTournament = {
        ...built.value,
        nextWeek: GAME_CONFIG.tournamentWindowStart,
      };
    }
  }

  let inbox = state.inbox;
  let news = state.news;
  if (callupLevel !== 'none') {
    const levelLabel = callupLevel === 'senior' ? `${country.name} Senior Squad` : `${country.name} U21 Squad`;
    const windowTitle =
      isTournamentStart && intlTournament
        ? `${intlTournament.name} Squad Call-Up`
        : state.week === 16
          ? `${country.name} Nations League Call-Up`
          : state.week === 28
            ? `${country.name} Qualifier Call-Up`
            : `${country.name} International Call-Up`;
    inbox = [
      {
        id: `intl-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        sender: `${country.name} FA`,
        senderRole: 'National Team Manager',
        subject: windowTitle,
        body:
          callupLevel === 'senior'
            ? `You have been selected for the ${levelLabel}. Report to camp ready to play. Your club manager is watching the travel fatigue closely.`
            : `You earned a youth call-up with the ${levelLabel}. Good stage to prove yourself.`,
        read: false,
        kind: 'intl' as const,
      },
      ...inbox,
    ].slice(0, GAME_CONFIG.maxInboxItems);

    if (callupLevel === 'senior' && state.international.seniorCaps === 0) {
      news = [
        {
          id: `news-intl-first-${state.season}-${state.week}`,
          season: state.season,
          week: state.week,
          headline: `First senior call-up for ${state.player.firstName} ${state.player.lastName}`,
          detail: `${country.name} hand a debut squad place to the ${state.player.age}-year-old.`,
          category: 'intl' as const,
        },
        ...news,
      ].slice(0, GAME_CONFIG.maxNewsItems);
    }
  } else if (droppedRecently && !state.international.droppedRecently) {
    inbox = [
      {
        id: `intl-drop-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        sender: `${country.name} FA`,
        senderRole: 'National Team Desk',
        subject: `Omitted From ${country.name} Squad`,
        body: `Tough break — you were left out of this window's squad due to recent form or selection competition. Stay sharp at club level to fight your way back in.`,
        read: false,
        kind: 'intl' as const,
      },
      ...inbox,
    ].slice(0, GAME_CONFIG.maxInboxItems);
  }

  return {
    ...state,
    rngSeed: s,
    inbox,
    news,
    international: {
      ...state.international,
      calledUp: callupLevel !== 'none',
      callupLevel,
      callupCountry,
      isCaptain,
      droppedRecently,
      pendingDualApproach: pendingDual,
    },
    world: {
      ...state.world,
      intlTournament,
    },
  };
}

export function switchPlayerNationality(state: CareerState, targetCountryCode: string): CareerState {
  if (state.player.committedCountry) return state;
  if (targetCountryCode !== state.player.primaryCountry && targetCountryCode !== state.player.secondaryCountry) {
    return state;
  }
  const country = COUNTRY_BY_CODE[targetCountryCode];
  if (!country) return state;

  return {
    ...state,
    player: {
      ...state.player,
      committedCountry: targetCountryCode,
    },
    international: {
      ...state.international,
      pendingDualApproach: null,
      callupCountry: state.international.calledUp ? targetCountryCode : null,
    },
    news: [
      {
        id: `news-nat-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        headline: `${state.player.lastName} commits internationally to ${country.name}`,
        detail: `FIFA eligibility paperwork confirmed ahead of upcoming qualifiers.`,
        category: 'intl' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function retireFromInternationalDuty(state: CareerState): CareerState {
  if (state.player.age < GAME_CONFIG.international.retireMinAge && !state.flags.includes('force_intl_retire')) {
    return state;
  }
  const country = COUNTRY_BY_CODE[getActiveCountryCode(state)];
  return {
    ...state,
    international: {
      ...state.international,
      retiredIntl: true,
      calledUp: false,
      callupLevel: 'none',
      callupCountry: null,
    },
    relationships: {
      ...state.relationships,
      manager: {
        ...state.relationships.manager,
        score: clamp(state.relationships.manager.score + 8, 0, 100),
      },
    },
    news: [
      {
        id: `news-intl-ret-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        headline: `${state.player.lastName} retires from international football`,
        detail: `Closes chapter with ${country?.name ?? 'country'} on ${state.international.seniorCaps} senior caps.`,
        category: 'intl' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function pickInternationalOpponent(seed: number, activeCode: string): { value: string; seed: number } {
  const active = COUNTRY_BY_CODE[activeCode] ?? COUNTRIES[0];
  const confPool = COUNTRIES.filter((c) => c.confederation === active.confederation && c.code !== active.code);
  const pool = confPool.length >= 2 ? confPool : COUNTRIES.filter((c) => c.code !== active.code);
  const chosen = pick(seed, pool);
  return { value: chosen.value.code, seed: chosen.seed };
}
