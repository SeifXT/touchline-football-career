import { CLUBS, CLUB_BY_ID, EUROPEAN_GUEST_IDS } from '../data/clubs';
import { COUNTRIES, COUNTRY_BY_CODE } from '../data/countries';
import { LEAGUES, LEAGUE_BY_ID, PLAYABLE_COUNTRIES } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { clamp, pick, randInt, shuffle, chance } from './rng';
import type {
  CareerState,
  ClubRuntime,
  CupState,
  Fixture,
  LeagueRow,
  LeagueRuntime,
  WorldState,
} from './types';

const MANAGER_STYLES: ClubRuntime['managerStyle'][] = [
  'pragmatic',
  'pressing',
  'possession',
  'direct',
  'youth',
];

export function generatePersonName(seed: number, countryCode: string): { value: { first: string; last: string }; seed: number } {
  const c = COUNTRY_BY_CODE[countryCode] ?? COUNTRIES[0];
  const f = pick(seed, c.firstNames);
  const l = pick(f.seed, c.lastNames);
  return { value: { first: f.value, last: l.value }, seed: l.seed };
}

export function sortTable(rows: LeagueRow[]): LeagueRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubId.localeCompare(b.clubId);
  });
}

export function generateFixtures(seed: number, clubIds: string[]): { value: Fixture[]; seed: number } {
  const shuf = shuffle(seed, clubIds);
  let teams = [...shuf.value];
  const s = shuf.seed;
  if (teams.length % 2 === 1) teams.push('__BYE__');
  const n = teams.length;
  const halfRounds = n - 1;
  const fixtures: Fixture[] = [];

  for (let round = 0; round < halfRounds; round++) {
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i];
      const b = teams[n - 1 - i];
      if (a === '__BYE__' || b === '__BYE__') continue;
      const home = round % 2 === 0 ? a : b;
      const away = round % 2 === 0 ? b : a;
      fixtures.push({ round: round + 1, week: 5, homeId: home, awayId: away, played: false });
      fixtures.push({ round: halfRounds + round + 1, week: 5, homeId: away, awayId: home, played: false });
    }
    const fixed = teams[0];
    const rest = teams.slice(1);
    const last = rest.pop()!;
    teams = [fixed, last, ...rest];
  }

  // Spread all rounds cleanly across weeks 5..42 (regular season)
  const totalRounds = halfRounds * 2;
  const usableWeeks = GAME_CONFIG.regularSeasonEndWeek - GAME_CONFIG.preSeasonEndWeek; // 38
  for (const fx of fixtures) {
    fx.week =
      GAME_CONFIG.preSeasonEndWeek +
      1 +
      Math.min(usableWeeks - 1, Math.floor(((fx.round - 1) * usableWeeks) / Math.max(1, totalRounds)));
  }

  return { value: fixtures, seed: s };
}

function makeFreshTable(clubIds: string[]): LeagueRow[] {
  return clubIds.map((clubId) => ({
    clubId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
    form: [],
  }));
}

export function buildCup(
  seed: number,
  id: string,
  name: string,
  kind: CupState['kind'],
  participants: string[],
  country?: string,
  playerClubId?: string | null,
): { value: CupState; seed: number } {
  // Trim/pad to nearest power of two up to 32 (minimum 8)
  const targetSize =
    participants.length >= 32 ? 32 : participants.length >= 16 ? 16 : participants.length >= 8 ? 8 : Math.max(2, participants.length);
  const shuf = shuffle(seed, participants);
  const s = shuf.seed;
  let field = shuf.value.slice(0, targetSize);
  if (playerClubId && participants.includes(playerClubId) && !field.includes(playerClubId)) {
    field[0] = playerClubId;
  }

  const roundNames: string[] = [];
  let sz = field.length;
  while (sz >= 2) {
    if (sz === 2) roundNames.push('Final');
    else if (sz === 4) roundNames.push('Semi-Final');
    else if (sz === 8) roundNames.push('Quarter-Final');
    else roundNames.push(`Round of ${sz}`);
    sz = Math.floor(sz / 2);
  }

  const idx = playerClubId ? field.indexOf(playerClubId) : -1;
  const nextOpp =
    idx >= 0 ? (idx % 2 === 0 ? field[idx + 1] ?? null : field[idx - 1] ?? null) : null;

  const cupWeeks = kind === 'domestic' ? [12, 18, 25, 31, 36, 40] : kind === 'international' ? [44, 45, 46, 47, 48] : [10, 15, 22, 29, 35, 39];

  return {
    value: {
      id,
      name,
      country,
      kind,
      participants: field,
      activeTeams: field,
      currentRound: 0,
      roundNames,
      results: [],
      winnerId: null,
      playerEliminated: playerClubId ? !field.includes(playerClubId) : true,
      nextOpponentId: nextOpp,
      nextWeek: cupWeeks[0] ?? 15,
    },
    seed: s,
  };
}

export function createInitialWorld(seed: number, playerClubId: string): { value: WorldState; seed: number } {
  let s = seed;
  const clubs: Record<string, ClubRuntime> = {};
  const leagues: Record<string, LeagueRuntime> = {};

  for (const club of CLUBS) {
    const mName = generatePersonName(s, COUNTRY_BY_CODE[club.country] ? club.country : 'ENG');
    s = mName.seed;
    const style = pick(s, MANAGER_STYLES);
    s = style.seed;
    const jitter = randInt(s, -2, 2);
    s = jitter.seed;
    clubs[club.id] = {
      clubId: club.id,
      leagueId: club.leagueId,
      strength: clamp(club.reputation + jitter.value, 42, 97),
      managerName: `${mName.value.first} ${mName.value.last}`,
      managerStyle: style.value,
      managerTenureWeeks: 30,
      managerPressure: 20,
      expectedPos: 10,
    };
  }

  for (const lDef of LEAGUES) {
    const clubIds = CLUBS.filter((c) => c.leagueId === lDef.id).map((c) => c.id);
    const ranked = [...clubIds].sort((a, b) => clubs[b].strength - clubs[a].strength);
    ranked.forEach((cid, i) => {
      clubs[cid].expectedPos = i + 1;
    });
    const fx = generateFixtures(s, clubIds);
    s = fx.seed;
    leagues[lDef.id] = {
      leagueId: lDef.id,
      clubIds,
      table: makeFreshTable(clubIds),
      fixtures: fx.value,
    };
  }

  const domesticCups: Record<string, CupState> = {};
  for (const country of PLAYABLE_COUNTRIES) {
    const cClubs = CLUBS.filter((c) => c.country === country && !c.isReserveTeam)
      .sort((a, b) => b.reputation - a.reputation)
      .slice(0, 32)
      .map((c) => c.id);
    const lTop = LEAGUES.find((l) => l.country === country && l.tier === 1)!;
    const built = buildCup(s, `cup-${country}`, lTop.cupName, 'domestic', cClubs, country, playerClubId);
    s = built.seed;
    domesticCups[country] = built.value;
  }

  const euroPool = CLUBS.filter((c) => !c.isReserveTeam && (LEAGUE_BY_ID[c.leagueId]?.tier === 1 || c.isEuropeanGuest))
    .sort((a, b) => b.reputation - a.reputation)
    .map((c) => c.id);

  const uclList = euroPool.slice(0, 32);
  const uelList = euroPool.slice(32, 64);
  const ueclList = [...euroPool.slice(64, 90), ...EUROPEAN_GUEST_IDS.slice(0, 6)];

  const ucl = buildCup(s, 'ucl', 'UEFA Champions League', 'ucl', uclList, undefined, playerClubId);
  s = ucl.seed;
  const uel = buildCup(s, 'uel', 'UEFA Europa League', 'uel', uelList, undefined, playerClubId);
  s = uel.seed;
  const uecl = buildCup(s, 'uecl', 'UEFA Conference League', 'uecl', ueclList, undefined, playerClubId);
  s = uecl.seed;

  return {
    value: {
      leagues,
      clubs,
      domesticCups,
      europeanCups: { ucl: ucl.value, uel: uel.value, uecl: uecl.value },
      intlTournament: null,
      recentSackings: [],
      lastPromotionLog: [],
    },
    seed: s,
  };
}

export function simulateScore(
  seed: number,
  homeStrength: number,
  awayStrength: number,
  knockout = false,
): { homeGoals: number; awayGoals: number; seed: number } {
  let s = seed;
  const diff = (homeStrength + 3.5 - awayStrength) / 14;
  const expectedHome = clamp(1.45 + diff * 0.65, 0.35, 3.6);
  const expectedAway = clamp(1.15 - diff * 0.55, 0.25, 3.2);

  // Simple Poisson-ish sum of Bernoulli trials
  let hg = 0;
  let ag = 0;
  for (let i = 0; i < 6; i++) {
    const rh = chance(s, expectedHome / 6);
    s = rh.seed;
    if (rh.value) hg++;
    const ra = chance(s, expectedAway / 6);
    s = ra.seed;
    if (ra.value) ag++;
  }
  if (knockout && hg === ag) {
    const tie = chance(s, clamp(0.5 + (homeStrength - awayStrength) * 0.012, 0.2, 0.8));
    s = tie.seed;
    if (tie.value) hg++;
    else ag++;
  }
  return { homeGoals: hg, awayGoals: ag, seed: s };
}

function recordResultInTable(table: LeagueRow[], homeId: string, awayId: string, hg: number, ag: number): LeagueRow[] {
  const next = table.map((row) => {
    if (row.clubId === homeId) {
      const res = hg > ag ? 'W' : hg === ag ? 'D' : 'L';
      return {
        ...row,
        played: row.played + 1,
        won: row.won + (res === 'W' ? 1 : 0),
        drawn: row.drawn + (res === 'D' ? 1 : 0),
        lost: row.lost + (res === 'L' ? 1 : 0),
        gf: row.gf + hg,
        ga: row.ga + ag,
        points: row.points + (res === 'W' ? 3 : res === 'D' ? 1 : 0),
        form: [...row.form.slice(-4), res] as Array<'W' | 'D' | 'L'>,
      };
    }
    if (row.clubId === awayId) {
      const res = ag > hg ? 'W' : ag === hg ? 'D' : 'L';
      return {
        ...row,
        played: row.played + 1,
        won: row.won + (res === 'W' ? 1 : 0),
        drawn: row.drawn + (res === 'D' ? 1 : 0),
        lost: row.lost + (res === 'L' ? 1 : 0),
        gf: row.gf + ag,
        ga: row.ga + hg,
        points: row.points + (res === 'W' ? 3 : res === 'D' ? 1 : 0),
        form: [...row.form.slice(-4), res] as Array<'W' | 'D' | 'L'>,
      };
    }
    return row;
  });
  return sortTable(next);
}

export function applyPlayerLeagueResult(
  state: CareerState,
  leagueId: string,
  homeId: string,
  awayId: string,
  hg: number,
  ag: number,
): CareerState {
  const league = state.world.leagues[leagueId];
  if (!league) return state;
  const fxIndex = league.fixtures.findIndex(
    (f) => !f.played && f.homeId === homeId && f.awayId === awayId && f.week === state.week,
  );
  const altIndex =
    fxIndex >= 0
      ? fxIndex
      : league.fixtures.findIndex((f) => !f.played && f.homeId === homeId && f.awayId === awayId);
  const nextFixtures = [...league.fixtures];
  if (altIndex >= 0) {
    nextFixtures[altIndex] = { ...nextFixtures[altIndex], played: true, homeGoals: hg, awayGoals: ag };
  }
  const nextTable = recordResultInTable(league.table, homeId, awayId, hg, ag);
  return {
    ...state,
    world: {
      ...state.world,
      leagues: {
        ...state.world.leagues,
        [leagueId]: { ...league, fixtures: nextFixtures, table: nextTable },
      },
    },
  };
}

export function getPlayerWeekLeagueFixture(state: CareerState): { leagueId: string; fixture: Fixture } | null {
  const clubId = state.player.clubId;
  if (!clubId) return null;
  const club = state.world.clubs[clubId];
  if (!club) return null;
  const league = state.world.leagues[club.leagueId];
  if (!league) return null;
  const fx = league.fixtures.find((f) => !f.played && f.week <= state.week && (f.homeId === clubId || f.awayId === clubId));
  return fx ? { leagueId: league.leagueId, fixture: fx } : null;
}

export function simulateWorldWeek(state: CareerState, skipPlayerFixture = false): CareerState {
  let s = state.rngSeed;
  const playerClubId = state.player.clubId;
  const nextLeagues: Record<string, LeagueRuntime> = {};

  for (const [leagueId, league] of Object.entries(state.world.leagues)) {
    let table = league.table;
    const fixtures = league.fixtures.map((fx) => {
      if (fx.played || fx.week > state.week) return fx;
      if (skipPlayerFixture && playerClubId && (fx.homeId === playerClubId || fx.awayId === playerClubId)) {
        return fx;
      }
      const hs = state.world.clubs[fx.homeId]?.strength ?? 62;
      const as = state.world.clubs[fx.awayId]?.strength ?? 62;
      const sim = simulateScore(s, hs, as, false);
      s = sim.seed;
      table = recordResultInTable(table, fx.homeId, fx.awayId, sim.homeGoals, sim.awayGoals);
      return { ...fx, played: true, homeGoals: sim.homeGoals, awayGoals: sim.awayGoals };
    });
    nextLeagues[leagueId] = { ...league, table, fixtures };
  }

  // Advance cups scheduled for this week
  const nextDomesticCups = { ...state.world.domesticCups };
  for (const [country, cup] of Object.entries(nextDomesticCups)) {
    if (cup.winnerId || !cup.nextWeek || cup.nextWeek > state.week) continue;
    const res = advanceCupRound(s, cup, state.world.clubs, skipPlayerFixture ? playerClubId : null);
    s = res.seed;
    nextDomesticCups[country] = res.cup;
  }

  const nextEuro = { ...state.world.europeanCups };
  for (const key of ['ucl', 'uel', 'uecl'] as const) {
    const cup = nextEuro[key];
    if (cup.winnerId || !cup.nextWeek || cup.nextWeek > state.week) continue;
    const res = advanceCupRound(s, cup, state.world.clubs, skipPlayerFixture ? playerClubId : null);
    s = res.seed;
    nextEuro[key] = res.cup;
  }

  let nextState: CareerState = {
    ...state,
    rngSeed: s,
    world: {
      ...state.world,
      leagues: nextLeagues,
      domesticCups: nextDomesticCups,
      europeanCups: nextEuro,
    },
  };

  nextState = processManagerSackings(nextState);
  return nextState;
}

export function advanceCupRound(
  seed: number,
  cup: CupState,
  clubs: Record<string, ClubRuntime>,
  deferPlayerClubId: string | null,
  playerMatchResult?: { hg: number; ag: number },
): { cup: CupState; seed: number; playerWon?: boolean } {
  if (cup.winnerId || cup.activeTeams.length < 2) return { cup, seed };
  let s = seed;
  const roundName = cup.roundNames[cup.currentRound] ?? 'Round';
  const winners: string[] = [];
  const results = [...cup.results];
  let playerWon: boolean | undefined;

  for (let i = 0; i < cup.activeTeams.length; i += 2) {
    const homeId = cup.activeTeams[i];
    const awayId = cup.activeTeams[i + 1];
    if (!awayId) {
      winners.push(homeId);
      continue;
    }
    const involvesPlayer = deferPlayerClubId && (homeId === deferPlayerClubId || awayId === deferPlayerClubId);
    let hg: number;
    let ag: number;
    if (involvesPlayer && playerMatchResult) {
      hg = playerMatchResult.hg;
      ag = playerMatchResult.ag;
      if (hg === ag) {
        const tie = chance(s, 0.5);
        s = tie.seed;
        if (tie.value) hg += 1;
        else ag += 1;
      }
    } else {
      const hs = clubs[homeId]?.strength ?? 65;
      const as = clubs[awayId]?.strength ?? 65;
      const sim = simulateScore(s, hs, as, true);
      s = sim.seed;
      hg = sim.homeGoals;
      ag = sim.awayGoals;
    }
    const winnerId = hg >= ag ? homeId : awayId;
    if (involvesPlayer) {
      playerWon = winnerId === deferPlayerClubId;
    }
    winners.push(winnerId);
    results.push({ roundName, homeId, awayId, homeGoals: hg, awayGoals: ag, winnerId });
  }

  const nextRound = cup.currentRound + 1;
  const winnerId = winners.length === 1 ? winners[0] : null;
  const cupWeeks = cup.kind === 'domestic' ? [12, 18, 25, 31, 36, 40] : [10, 15, 22, 29, 35, 39];
  const playerIdx = deferPlayerClubId ? winners.indexOf(deferPlayerClubId) : -1;
  const nextOpponentId =
    playerIdx >= 0 && !winnerId
      ? playerIdx % 2 === 0
        ? winners[playerIdx + 1] ?? null
        : winners[playerIdx - 1] ?? null
      : null;

  return {
    seed: s,
    playerWon,
    cup: {
      ...cup,
      activeTeams: winners,
      currentRound: nextRound,
      results,
      winnerId,
      playerEliminated: playerWon === false ? true : cup.playerEliminated,
      nextOpponentId,
      nextWeek: winnerId ? null : cupWeeks[Math.min(cupWeeks.length - 1, nextRound)] ?? null,
    },
  };
}

function processManagerSackings(state: CareerState): CareerState {
  if (state.week < GAME_CONFIG.sacking.minWeekToSack || state.week > 38) return state;
  let s = state.rngSeed;
  const nextClubs = { ...state.world.clubs };
  const nextSackings = [...state.world.recentSackings];
  let news = state.news;
  let relationships = state.relationships;
  let playerSackedBanner = false;

  for (const league of Object.values(state.world.leagues)) {
    const sorted = sortTable(league.table);
    const total = sorted.length;
    sorted.forEach((row, idx) => {
      const pos = idx + 1;
      const clubRt = nextClubs[row.clubId];
      if (!clubRt || row.played < 8) return;
      const diff = pos - clubRt.expectedPos;
      if (pos >= total - 2 || diff >= 5) {
        const p =
          pos >= total - 2
            ? GAME_CONFIG.sacking.weeklyChanceRelegationZone
            : GAME_CONFIG.sacking.weeklyChanceUnderperforming;
        const fired = chance(s, p);
        s = fired.seed;
        if (fired.value) {
          const oldManager = clubRt.managerName;
          const clubCountry = CLUB_BY_ID[row.clubId]?.country ?? 'ENG';
          const newMgrName = generatePersonName(s, COUNTRY_BY_CODE[clubCountry] ? clubCountry : 'ENG');
          s = newMgrName.seed;
          const newStyle = pick(s, MANAGER_STYLES);
          s = newStyle.seed;
          const formattedNew = `${newMgrName.value.first} ${newMgrName.value.last}`;
          nextClubs[row.clubId] = {
            ...clubRt,
            managerName: formattedNew,
            managerStyle: newStyle.value,
            managerTenureWeeks: 0,
            managerPressure: 15,
          };
          nextSackings.unshift({
            season: state.season,
            week: state.week,
            clubId: row.clubId,
            oldManager,
            newManager: formattedNew,
          });
          if (row.clubId === state.player.clubId) {
            playerSackedBanner = true;
            relationships = {
              ...relationships,
              manager: {
                ...relationships.manager,
                name: formattedNew,
                trait: `${newStyle.value[0].toUpperCase()}${newStyle.value.slice(1)} style`,
                score: Math.round(50 + (relationships.manager.score - 50) * GAME_CONFIG.selection.tacticalResetOnSack),
                memories: [
                  {
                    id: `sack-${state.season}-${state.week}`,
                    season: state.season,
                    week: state.week,
                    summary: `Replaced ${oldManager} mid-season — clean slate to win a shirt`,
                    impact: 0,
                    tag: 'neutral' as const,
                  },
                  ...relationships.manager.memories,
                ].slice(0, 12),
              },
            };
            news = [
              {
                id: `news-sack-${state.season}-${state.week}-${row.clubId}`,
                season: state.season,
                week: state.week,
                headline: `${CLUB_BY_ID[row.clubId]?.name ?? row.clubId} sack ${oldManager}`,
                detail: `${formattedNew} steps in immediately. Everyone starts from zero on the training pitch.`,
                category: 'sacking' as const,
              },
              ...news,
            ].slice(0, GAME_CONFIG.maxNewsItems);
          }
        }
      }
    });
  }

  return {
    ...state,
    rngSeed: s,
    relationships,
    news,
    flags: playerSackedBanner ? [...new Set([...state.flags, 'manager_recently_changed'])] : state.flags,
    world: {
      ...state.world,
      clubs: nextClubs,
      recentSackings: nextSackings.slice(0, 20),
    },
  };
}

export function rolloverWorldSeason(state: CareerState): CareerState {
  let s = state.rngSeed;
  const nextLeagues: Record<string, LeagueRuntime> = { ...state.world.leagues };
  const nextClubs: Record<string, ClubRuntime> = { ...state.world.clubs };
  const promoLog: string[] = [];

  // Process promotion & relegation per country (Tier 1 <-> Tier 2 <-> Lower Tier)
  const swapPairs: Array<{ upper: string; lower: string; count: number }> = [
    { upper: 'ENG_1', lower: 'ENG_2', count: 3 },
    { upper: 'ENG_2', lower: 'ENG_3', count: 3 },
    { upper: 'ESP_1', lower: 'ESP_2', count: 3 },
    { upper: 'ESP_2', lower: 'ESP_3', count: 3 },
    { upper: 'ITA_1', lower: 'ITA_2', count: 3 },
    { upper: 'ITA_2', lower: 'ITA_3', count: 3 },
    { upper: 'GER_1', lower: 'GER_2', count: 3 },
    { upper: 'GER_2', lower: 'GER_3', count: 3 },
    { upper: 'FRA_1', lower: 'FRA_2', count: 3 },
    { upper: 'FRA_2', lower: 'FRA_3', count: 3 },
    { upper: 'NED_1', lower: 'NED_2', count: 3 },
    { upper: 'POR_1', lower: 'POR_2', count: 3 },
  ];

  // Track original tables before mutation
  const tablesBefore: Record<string, LeagueRow[]> = {};
  for (const [lid, lg] of Object.entries(nextLeagues)) {
    tablesBefore[lid] = sortTable(lg.table);
  }

  const clubLists: Record<string, string[]> = {};
  for (const [lid, lg] of Object.entries(nextLeagues)) {
    clubLists[lid] = [...lg.clubIds];
  }

  for (const { upper, lower, count } of swapPairs) {
    const uTable = tablesBefore[upper];
    const lTable = tablesBefore[lower];
    if (!uTable || !lTable) continue;
    const relegated = uTable.slice(-count).map((r) => r.clubId);
    // Reserve teams (Celta Fortuna, Real Sociedad B) cannot promote into ESP_1
    const eligiblePromoters = lTable
      .filter((r) => !(upper === 'ESP_1' && CLUB_BY_ID[r.clubId]?.isReserveTeam))
      .slice(0, count)
      .map((r) => r.clubId);

    const k = Math.min(relegated.length, eligiblePromoters.length);
    const relFinal = relegated.slice(0, k);
    const proFinal = eligiblePromoters.slice(0, k);

    clubLists[upper] = clubLists[upper].filter((id) => !relFinal.includes(id)).concat(proFinal);
    clubLists[lower] = clubLists[lower].filter((id) => !proFinal.includes(id)).concat(relFinal);

    for (const cid of proFinal) {
      if (nextClubs[cid]) nextClubs[cid] = { ...nextClubs[cid], leagueId: upper, strength: clamp(nextClubs[cid].strength + 1, 45, 96) };
    }
    for (const cid of relFinal) {
      if (nextClubs[cid]) nextClubs[cid] = { ...nextClubs[cid], leagueId: lower, strength: clamp(nextClubs[cid].strength - 1, 45, 96) };
    }
    const uName = LEAGUE_BY_ID[upper]?.name ?? upper;
    const lName = LEAGUE_BY_ID[lower]?.name ?? lower;
    promoLog.push(`${uName} ↑ ${proFinal.map((x) => CLUB_BY_ID[x]?.shortName ?? x).join(', ')} | ${lName} ↓ ${relFinal.map((x) => CLUB_BY_ID[x]?.shortName ?? x).join(', ')}`);
  }

  // Slight drift in club strength year-to-year so league hierarchies stay alive
  for (const cid of Object.keys(nextClubs)) {
    const drift = randInt(s, -2, 2);
    s = drift.seed;
    const baseRep = CLUB_BY_ID[cid]?.reputation ?? 65;
    nextClubs[cid] = {
      ...nextClubs[cid],
      strength: clamp(nextClubs[cid].strength + drift.value, baseRep - 8, baseRep + 9),
      managerTenureWeeks: nextClubs[cid].managerTenureWeeks + 52,
    };
  }

  for (const lDef of LEAGUES) {
    const cIds = clubLists[lDef.id] ?? [];
    const ranked = [...cIds].sort((a, b) => (nextClubs[b]?.strength ?? 60) - (nextClubs[a]?.strength ?? 60));
    ranked.forEach((cid, i) => {
      if (nextClubs[cid]) nextClubs[cid].expectedPos = i + 1;
    });
    const fx = generateFixtures(s, cIds);
    s = fx.seed;
    const champ = tablesBefore[lDef.id]?.[0]?.clubId;
    nextLeagues[lDef.id] = {
      leagueId: lDef.id,
      clubIds: cIds,
      table: makeFreshTable(cIds),
      fixtures: fx.value,
      lastChampionId: champ,
    };
  }

  // Rebuild domestic cups
  const domesticCups: Record<string, CupState> = {};
  for (const country of PLAYABLE_COUNTRIES) {
    const cClubs = Object.values(nextClubs)
      .filter((cl) => CLUB_BY_ID[cl.clubId]?.country === country && !CLUB_BY_ID[cl.clubId]?.isReserveTeam)
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 32)
      .map((cl) => cl.clubId);
    const lTop = LEAGUES.find((l) => l.country === country && l.tier === 1)!;
    const cup = buildCup(s, `cup-${country}`, lTop.cupName, 'domestic', cClubs, country, state.player.clubId);
    s = cup.seed;
    domesticCups[country] = cup.value;
  }

  // Rebuild European competitions based on last season standings
  const uclList: string[] = [];
  const uelList: string[] = [];
  const ueclList: string[] = [];

  for (const lDef of LEAGUES.filter((l) => l.tier === 1 && !l.isLowerRebuild)) {
    const t = tablesBefore[lDef.id] ?? [];
    uclList.push(...t.slice(0, lDef.uclSpots).map((r) => r.clubId));
    uelList.push(...t.slice(lDef.uclSpots, lDef.uclSpots + lDef.uelSpots).map((r) => r.clubId));
    ueclList.push(...t.slice(lDef.uclSpots + lDef.uelSpots, lDef.uclSpots + lDef.uelSpots + lDef.ueclSpots).map((r) => r.clubId));
  }
  // Fill remaining slots with European guest clubs
  const guests = shuffle(s, EUROPEAN_GUEST_IDS);
  s = guests.seed;
  for (const g of guests.value) {
    if (uclList.length < 32) uclList.push(g);
    else if (uelList.length < 16) uelList.push(g);
    else if (ueclList.length < 16) ueclList.push(g);
  }
  // Top up UEL/UECL from remaining tier-1 clubs if needed
  const remainingT1 = Object.values(nextClubs)
    .filter((cl) => LEAGUE_BY_ID[cl.leagueId]?.tier === 1 && !uclList.includes(cl.clubId) && !uelList.includes(cl.clubId) && !ueclList.includes(cl.clubId))
    .sort((a, b) => b.strength - a.strength)
    .map((cl) => cl.clubId);
  while (uelList.length < 16 && remainingT1.length > 0) uelList.push(remainingT1.shift()!);
  while (ueclList.length < 16 && remainingT1.length > 0) ueclList.push(remainingT1.shift()!);

  const ucl = buildCup(s, 'ucl', 'UEFA Champions League', 'ucl', uclList, undefined, state.player.clubId);
  s = ucl.seed;
  const uel = buildCup(s, 'uel', 'UEFA Europa League', 'uel', uelList, undefined, state.player.clubId);
  s = uel.seed;
  const uecl = buildCup(s, 'uecl', 'UEFA Conference League', 'uecl', ueclList, undefined, state.player.clubId);
  s = uecl.seed;

  return {
    ...state,
    rngSeed: s,
    world: {
      ...state.world,
      leagues: nextLeagues,
      clubs: nextClubs,
      domesticCups,
      europeanCups: { ucl: ucl.value, uel: uel.value, uecl: uecl.value },
      intlTournament: null,
      lastPromotionLog: promoLog,
    },
  };
}
