import { CLUB_BY_ID } from '../data/clubs';
import { LEAGUE_BY_ID } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { calculateOverall } from './player';
import { chance, randInt } from './rng';
import { generatePersonName } from './world';
import type { CareerState, SeasonStats } from './types';

export function buildSeasonLabel(season: number): string {
  const y1 = GAME_CONFIG.startYear + season - 1;
  const y2 = String((y1 + 1) % 100).padStart(2, '0');
  return `${y1}-${y2}`;
}

export function concludeSeason(state: CareerState): CareerState {
  let s = state.rngSeed;
  const p = state.player;
  const clubName = p.clubId ? CLUB_BY_ID[p.clubId]?.name ?? p.clubId : 'Free Agent';
  const leagueId = p.clubId ? state.world.clubs[p.clubId]?.leagueId ?? null : null;
  const leagueDef = leagueId ? LEAGUE_BY_ID[leagueId] : null;
  const table = leagueId ? state.world.leagues[leagueId]?.table ?? [] : [];
  const finishIdx = p.clubId ? table.findIndex((r) => r.clubId === p.clubId) : -1;
  const leagueFinish = finishIdx >= 0 ? finishIdx + 1 : null;

  const cur = state.currentSeason;
  const avgRating = cur.apps > 0 ? Number((cur.ratingSum / cur.apps).toFixed(2)) : 0;
  const seasonLabel = buildSeasonLabel(state.season);
  const seasonTrophies: string[] = [];
  const seasonAwards: string[] = [];

  if (leagueFinish === 1 && leagueDef) {
    seasonTrophies.push(`${leagueDef.name} Champion`);
  }
  if (leagueFinish && leagueDef && leagueDef.promoteCount > 0 && leagueFinish <= leagueDef.promoteCount) {
    seasonTrophies.push(`Promoted from ${leagueDef.name}`);
  }

  // Awards (realistic scarcity!)
  const ovr = calculateOverall(p.attributes, p.position);
  if (cur.apps >= 16) {
    if (p.position === 'STR' && cur.goals >= 20) {
      seasonAwards.push(`${leagueDef?.name ?? 'League'} Golden Boot`);
    } else if (p.position === 'GK' && cur.cleanSheets >= 14) {
      seasonAwards.push(`${leagueDef?.name ?? 'League'} Golden Glove`);
    }
    if (avgRating >= 7.65 && p.age <= 21) {
      seasonAwards.push('Young Player of the Season');
    }
    if (avgRating >= 7.9 && (leagueDef?.tier ?? 3) === 1) {
      seasonAwards.push('Player of the Season');
    }
    if (leagueDef?.isTopFive && ovr >= 87 && avgRating >= 8.05) {
      const bRoll = chance(s, 0.42);
      s = bRoll.seed;
      if (bRoll.value) seasonAwards.push('World Player of the Year');
    }
  }

  // End-of-season league drop check for retiring contracts
  const summary: SeasonStats = {
    season: state.season,
    seasonLabel,
    clubId: p.clubId,
    clubName,
    leagueId,
    leagueName: leagueDef?.name ?? 'Unattached',
    apps: cur.apps,
    starts: cur.starts,
    goals: cur.goals,
    assists: cur.assists,
    cleanSheets: cur.cleanSheets,
    yellowCards: cur.yellowCards,
    redCards: cur.redCards,
    ratingSum: cur.ratingSum,
    avgRating,
    leagueFinish,
    trophies: seasonTrophies,
    awards: seasonAwards,
    intlApps: cur.intlApps,
    intlGoals: cur.intlGoals,
  };

  const nextAwards = [...state.awards, ...seasonAwards.map((t) => ({ season: state.season, title: t, clubName }))];
  const nextTrophies = [...state.trophies, ...seasonTrophies.map((t) => ({ season: state.season, title: t, clubName }))];

  const records = {
    ...state.records,
    bestSeasonGoals:
      cur.goals > state.records.bestSeasonGoals.value
        ? { value: cur.goals, seasonLabel, clubName }
        : state.records.bestSeasonGoals,
    bestSeasonRating:
      cur.apps >= 10 && avgRating > state.records.bestSeasonRating.value
        ? { value: avgRating, seasonLabel, clubName }
        : state.records.bestSeasonRating,
    totalApps: state.records.totalApps + cur.apps,
    totalGoals: state.records.totalGoals + cur.goals,
    totalAssists: state.records.totalAssists + cur.assists,
    totalCleanSheets: state.records.totalCleanSheets + cur.cleanSheets,
    totalTrophies: nextTrophies.length,
    totalAwards: nextAwards.length,
  };

  // Contract expiry -> free agency if unrenewed
  let nextContract = p.contract;
  let nextClubId = p.clubId;
  let releaseNote: string | null = null;
  if (nextContract) {
    if (nextContract.onLoanFromClubId) {
      // Return from loan to parent club
      nextClubId = nextContract.onLoanFromClubId;
      nextContract = {
        ...nextContract,
        clubId: nextClubId,
        onLoanFromClubId: null,
        yearsRemaining: Math.max(1, nextContract.yearsRemaining),
        weeksRemaining: Math.max(52, nextContract.weeksRemaining),
      };
      releaseNote = `Loan ended — returned to ${CLUB_BY_ID[nextClubId]?.name ?? nextClubId}.`;
    } else {
      const remYears = nextContract.yearsRemaining - 1;
      if (remYears <= 0) {
        const renewChance = state.relationships.manager.score >= 52 && avgRating >= 6.4 ? 0.45 : 0.1;
        const kept = chance(s, renewChance);
        s = kept.seed;
        if (!kept.value) {
          releaseNote = `Contract expired at ${clubName}. You enter free agency — line up a trial or agent move.`;
          nextClubId = null;
          nextContract = null;
        } else {
          nextContract = { ...nextContract, yearsRemaining: 1, weeksRemaining: 52 };
          releaseNote = `${clubName} triggered a 1-year extension.`;
        }
      } else {
        nextContract = { ...nextContract, yearsRemaining: remYears, weeksRemaining: remYears * 52 };
      }
    }
  }

  // Natural retirement check
  const nextAge = p.age + 1;
  let retired = p.retired;
  let retireReason = p.retireReason;
  if (nextAge >= GAME_CONFIG.mandatoryRetirementAge) {
    retired = true;
    retireReason = 'Father time called full time after a long road.';
  } else if (nextAge >= 35 && ovr <= 58 && !nextClubId) {
    const rRoll = randInt(s, 1, 100);
    s = rRoll.seed;
    if (rRoll.value <= 55) {
      retired = true;
      retireReason = 'No more offers on the table — hung up the boots on your own terms.';
    }
  }

  // Club veteran captain turnover & ageing every 4th season
  let nextRelationships = state.relationships;
  let nextFlags = state.flags;
  let captainNews: string | null = null;
  let extraMorale = 0;
  let extraRep = 0;
  if (p.clubId && state.season % 4 === 0) {
    if (
      p.age >= 24 &&
      state.relationships.captain.score >= 70 &&
      state.relationships.manager.score >= 66 &&
      !state.flags.includes('club_captain')
    ) {
      nextFlags = [...new Set([...nextFlags, 'club_captain'])];
      extraMorale = 10;
      extraRep = 4;
      captainNews = `${p.firstName} ${p.lastName} named Club Captain of ${clubName}!`;
      nextRelationships = {
        ...nextRelationships,
        captain: {
          ...nextRelationships.captain,
          name: `${p.firstName} ${p.lastName}`,
          roleLabel: 'Armband (You)',
          score: 90,
          memories: [
            {
              id: `cap-promo-${state.season}`,
              season: state.season,
              week: 52,
              summary: 'Handed the armband after the veteran captain stepped down',
              impact: 15,
              tag: 'positive' as const,
            },
            ...nextRelationships.captain.memories,
          ].slice(0, 12),
        },
      };
    } else if (!state.flags.includes('club_captain')) {
      const clubCountry = CLUB_BY_ID[p.clubId]?.country ?? 'ENG';
      const newCapName = generatePersonName(s, clubCountry);
      s = newCapName.seed;
      const formattedCap = `${newCapName.value.first} ${newCapName.value.last}`;
      captainNews = `${clubName} veteran skipper retired; ${formattedCap} takes the armband.`;
      nextRelationships = {
        ...nextRelationships,
        captain: {
          ...nextRelationships.captain,
          name: formattedCap,
          score: Math.round(52 + (state.relationships.captain.score - 50) * 0.4),
          memories: [
            {
              id: `cap-turn-${state.season}`,
              season: state.season,
              week: 52,
              summary: 'Took over the armband after veteran captain retired',
              impact: 0,
              tag: 'neutral' as const,
            },
            ...nextRelationships.captain.memories,
          ].slice(0, 12),
        },
      };
    }
  }

  return {
    ...state,
    rngSeed: s,
    history: [summary, ...state.history],
    awards: nextAwards,
    trophies: nextTrophies,
    records,
    flags: nextFlags,
    relationships: nextRelationships,
    currentSeason: {
      apps: 0,
      starts: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      yellowCards: 0,
      redCards: 0,
      ratingSum: 0,
      intlApps: 0,
      intlGoals: 0,
      lastMatchRatings: [],
    },
    player: {
      ...p,
      age: nextAge,
      clubId: nextClubId,
      contract: nextContract,
      retired,
      retireReason,
      reputation: Math.min(99, p.reputation + extraRep),
      condition: {
        ...p.condition,
        fitness: 90,
        sharpness: 55,
        morale: Math.min(100, p.condition.morale + extraMorale),
      },
    },
    news: [
      ...(captainNews
        ? [
            {
              id: `news-cap-${state.season}`,
              season: state.season,
              week: 52,
              headline: captainNews,
              detail: 'Dressing-room hierarchy shifts ahead of the new campaign.',
              category: 'club' as const,
            },
          ]
        : []),
      {
        id: `news-eos-${state.season}`,
        season: state.season,
        week: 52,
        headline: `${seasonLabel} Season Complete · ${clubName}`,
        detail: `${cur.apps} apps, ${cur.goals} goals, ${avgRating.toFixed(1)} avg.${releaseNote ? ` ${releaseNote}` : ''}`,
        category: 'club' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function retirePlayerNow(state: CareerState, reason = 'Chose to hang up the boots and step into life beyond the touchline.'): CareerState {
  if (state.player.retired) return state;
  const withFinalSeason =
    state.currentSeason.apps > 0 ? concludeSeason({ ...state, player: { ...state.player, retired: true, retireReason: reason } }) : state;
  return {
    ...withFinalSeason,
    player: {
      ...withFinalSeason.player,
      retired: true,
      retireReason: reason,
    },
    activeMatch: null,
  };
}

export function generateRetirementSummary(state: CareerState): {
  archetype: string;
  headline: string;
  paragraphs: string[];
} {
  const { player, records, international, rival } = state;
  const peakOvr = state.records.bestSeasonRating.value;
  const apps = records.totalApps;
  const trophies = records.totalTrophies;
  const caps = international.seniorCaps;

  let archetype = 'Honest Journeyman';
  if (trophies >= 6 && caps >= 50) archetype = 'Generational Icon';
  else if (records.totalAwards >= 3 || peakOvr >= 7.8) archetype = 'Top-Flight Star';
  else if (caps >= 25) archetype = 'Trusted International';
  else if (player.permanentLosses.length >= 2) archetype = 'What Might Have Been';
  else if (records.clubsPlayed.length >= 5) archetype = 'Dressing-Room Nomad';
  else if (apps >= 350) archetype = 'Club Stalwart';
  else if (apps < 120) archetype = 'Unfulfilled Prospect';

  const headline = `${player.firstName} ${player.lastName} — ${archetype}`;
  const paragraphs = [
    `Across ${state.history.length} seasons starting at age 16, ${player.firstName} ${player.lastName} logged ${apps} senior appearances, ${records.totalGoals} goals, ${records.totalAssists} assists, and ${records.totalCleanSheets} clean sheets across ${Math.max(1, records.clubsPlayed.length)} club${records.clubsPlayed.length === 1 ? '' : 's'}.`,
    caps > 0
      ? `Internationally, he earned ${caps} senior caps${international.isCaptain ? ' — wearing the captain\'s armband —' : ''} and scored ${international.seniorGoals} times for his country.`
      : `A senior international cap never quite arrived, making every league shirt fought for along the way matter even more.`,
    trophies > 0
      ? `The medal drawer holds ${trophies} major honour${trophies === 1 ? '' : 's'} and ${records.totalAwards} individual award${records.totalAwards === 1 ? '' : 's'}.`
      : `Silverware stayed elusive, yet teammates remember the graft in freezing November sessions long after tables fade.`,
    `Life after the whistle: ${player.coachingBadges ? 'with coaching badges already completed, a touchline return feels inevitable.' : 'without coaching badges, new doors await away from the dugout.'} Career net savings stand at £${Math.round(player.money).toLocaleString()} (gross earnings £${Math.round(player.totalEarnings).toLocaleString()}).`,
    `Meanwhile, career-long rival ${rival.name} racked up ${rival.careerApps} games, ${rival.careerGoals} goals, and ${rival.careerTrophies} trophies — a yardstick forever tied to this era.`,
  ];

  return { archetype, headline, paragraphs };
}
