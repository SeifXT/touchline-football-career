import { CLUBS, CLUB_BY_ID } from '../data/clubs';
import { COUNTRY_BY_CODE } from '../data/countries';
import { LEAGUE_BY_ID } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { calculateOverall, generateHiddenTraits, generateStartingAttributes } from './player';
import { hashString, pick, randInt } from './rng';
import { createInitialWorld, generatePersonName } from './world';
import type { CareerState, Position, RelationshipState } from './types';

export interface NewCareerOptions {
  firstName: string;
  lastName: string;
  position: Position;
  primaryCountry: string;
  secondaryCountry: string | null;
  startingClubId?: string;
  seedText?: string;
}

export function getSuggestedStartingClubs(primaryCountry: string): string[] {
  // Realistic academy starts: mostly Tier 2 & lower Tier 1 clubs (plus playable league if nationality matches)
  const local = CLUBS.filter((c) => !c.isEuropeanGuest && !c.isReserveTeam && c.country === primaryCountry && c.reputation <= 79);
  if (local.length >= 6) {
    return local.sort((a, b) => a.reputation - b.reputation).slice(0, 12).map((c) => c.id);
  }
  return CLUBS.filter((c) => !c.isEuropeanGuest && !c.isReserveTeam && c.reputation <= 76)
    .sort((a, b) => a.reputation - b.reputation)
    .slice(0, 18)
    .map((c) => c.id);
}

export function createNewCareer(options: NewCareerOptions): CareerState {
  const seedBase = options.seedText?.trim()
    ? hashString(options.seedText.trim())
    : hashString(`${options.firstName}:${options.lastName}:${options.position}:${options.primaryCountry}:${Date.now()}`);
  let s = seedBase || 133742;

  const suggested = getSuggestedStartingClubs(options.primaryCountry);
  let clubId = options.startingClubId && CLUB_BY_ID[options.startingClubId] ? options.startingClubId : '';
  if (!clubId) {
    const picked = pick(s, suggested);
    s = picked.seed;
    clubId = picked.value;
  }

  const clubDef = CLUB_BY_ID[clubId];
  const worldRes = createInitialWorld(s, clubId);
  s = worldRes.seed;
  const world = worldRes.value;

  const hiddenRes = generateHiddenTraits(s);
  s = hiddenRes.seed;
  const attrsRes = generateStartingAttributes(s, options.position, clubDef.reputation);
  s = attrsRes.seed;

  const ovr = calculateOverall(attrsRes.value, options.position);
  const leagueDef = LEAGUE_BY_ID[clubDef.leagueId];
  const startWage = Math.max(
    300,
    Math.round(((GAME_CONFIG.contracts.baseWeeklyWageByTier[leagueDef?.tier ?? 2] ?? 1200) * 0.25) / 50) * 50,
  );

  // Fictional characters for relationships
  const captN = generatePersonName(s, clubDef.country);
  s = captN.seed;
  const agentN = generatePersonName(s, options.primaryCountry);
  s = agentN.seed;
  const famN = generatePersonName(s, options.primaryCountry);
  s = famN.seed;
  const rivalN = generatePersonName(s, options.primaryCountry);
  s = rivalN.seed;

  // Rival starts at same-tier rival club
  const rivalPool = CLUBS.filter(
    (c) => !c.isEuropeanGuest && !c.isReserveTeam && c.id !== clubId && Math.abs(c.reputation - clubDef.reputation) <= 8,
  );
  const rivalClubPick = rivalPool.length > 0 ? pick(s, rivalPool) : { value: CLUBS[0], seed: s };
  s = rivalClubPick.seed;
  const rivalPot = randInt(s, Math.max(66, hiddenRes.value.potential - 4), Math.min(93, hiddenRes.value.potential + 7));
  s = rivalPot.seed;

  const agentFeePct = Number(((randInt(s, 6, 10)).value / 100).toFixed(2));
  s = randInt(s, 1, 999).seed;

  const relationships: Record<RelationshipState['key'], RelationshipState> = {
    manager: {
      key: 'manager',
      name: world.clubs[clubId].managerName,
      roleLabel: 'Head Coach',
      score: 54,
      trait: `${world.clubs[clubId].managerStyle[0].toUpperCase()}${world.clubs[clubId].managerStyle.slice(1)} tactics`,
      memories: [
        {
          id: 'init-mgr',
          season: 1,
          week: 1,
          summary: 'Handed you a pre-season senior squad chance at age 16',
          impact: 4,
          tag: 'positive',
        },
      ],
    },
    captain: {
      key: 'captain',
      name: `${captN.value.first} ${captN.value.last}`,
      roleLabel: 'Club Captain',
      score: 52,
      trait: 'Demands graft in every rondo',
      memories: [],
    },
    teammates: {
      key: 'teammates',
      name: 'First-Team Squad',
      roleLabel: 'Dressing Room',
      score: 50,
      trait: 'Curious whether the kid can handle senior pace',
      memories: [],
    },
    agent: {
      key: 'agent',
      name: `${agentN.value.first} ${agentN.value.last}`,
      roleLabel: 'Representative',
      score: 62,
      trait: agentFeePct >= 0.09 ? 'Hard-nosed dealmaker' : 'Steady local advisor',
      feePct: agentFeePct,
      memories: [
        {
          id: 'init-agent',
          season: 1,
          week: 1,
          summary: 'Signed your first scholar-to-pro representation deal',
          impact: 6,
          tag: 'positive',
        },
      ],
    },
    family: {
      key: 'family',
      name: `${options.lastName} Household`,
      roleLabel: 'Family',
      score: 78,
      trait: 'Quietly proud, worried about the noise',
      memories: [],
    },
    fans: {
      key: 'fans',
      name: `${clubDef.shortName} Supporters`,
      roleLabel: 'Terrace & Online',
      score: 52,
      trait: 'Forgiving toward academy kids who run',
      memories: [],
    },
    rival: {
      key: 'rival',
      name: `${rivalN.value.first} ${rivalN.value.last}`,
      roleLabel: 'Academy Rival (Age 16)',
      score: 40,
      trait: 'Same age, louder headlines, relentless edge',
      clubId: rivalClubPick.value.id,
      memories: [
        {
          id: 'init-rival',
          season: 1,
          week: 1,
          summary: `Broke through at ${rivalClubPick.value.name} the same summer as you`,
          impact: 0,
          tag: 'neutral',
        },
      ],
    },
  };

  const primaryDef = COUNTRY_BY_CODE[options.primaryCountry];
  const seasonLabel = `${GAME_CONFIG.startYear}-${String((GAME_CONFIG.startYear + 1) % 100).padStart(2, '0')}`;

  return {
    id: `career-${seedBase}`,
    rngSeed: s,
    season: 1,
    week: 1,
    absoluteWeek: 1,
    player: {
      firstName: options.firstName.trim() || 'Alex',
      lastName: options.lastName.trim() || 'Mercer',
      age: GAME_CONFIG.startAge,
      birthYear: GAME_CONFIG.startYear - GAME_CONFIG.startAge,
      position: options.position,
      primaryCountry: options.primaryCountry,
      secondaryCountry: options.secondaryCountry && options.secondaryCountry !== options.primaryCountry ? options.secondaryCountry : null,
      committedCountry: null,
      clubId,
      contract: {
        clubId,
        weeklyWage: startWage,
        yearsRemaining: 2,
        weeksRemaining: 104,
        role: ovr >= world.clubs[clubId].strength - 6 ? 'rotation' : 'youth',
        releaseClause: startWage * 52 * 10,
        goalBonus: options.position === 'GK' ? 0 : Math.round(startWage * 0.15),
        cleanSheetBonus: options.position === 'GK' || options.position === 'DEF' ? Math.round(startWage * 0.15) : 0,
      },
      attributes: attrsRes.value,
      hidden: hiddenRes.value,
      condition: {
        fitness: 88,
        form: 50,
        morale: 66,
        confidence: 58,
        sharpness: 52,
      },
      injury: null,
      suspensionWeeks: 0,
      trainingScore: 58,
      lastSelection: 'bench',
      reputation: Math.max(42, Math.round(clubDef.reputation * 0.68)),
      money: 2400,
      totalEarnings: 2400,
      agentFeesPaid: 0,
      lifestyle: 'frugal',
      sponsors: [],
      scandalHeat: 0,
      abuseHeat: 0,
      coachingBadges: false,
      retired: false,
      permanentLosses: [],
    },
    relationships,
    rival: {
      name: `${rivalN.value.first} ${rivalN.value.last}`,
      age: GAME_CONFIG.startAge,
      position: options.position,
      clubId: rivalClubPick.value.id,
      overall: Math.max(46, ovr + 1),
      potential: rivalPot.value,
      seasonGoals: 0,
      seasonAssists: 0,
      seasonCleanSheets: 0,
      careerGoals: 0,
      careerApps: 0,
      careerTrophies: 0,
      internationalCaps: 0,
      lastHeadline: `Tipped for early senior minutes at ${rivalClubPick.value.name}.`,
    },
    international: {
      u21Caps: 0,
      u21Goals: 0,
      seniorCaps: 0,
      seniorGoals: 0,
      seniorCleanSheets: 0,
      isCaptain: false,
      calledUp: false,
      callupLevel: 'none',
      callupCountry: null,
      retiredIntl: false,
      droppedRecently: false,
      clubFriction: 0,
      pendingDualApproach: null,
      lastTournament: null,
      honours: [],
    },
    trial: null,
    offers: [],
    world,
    inbox: [
      {
        id: 'welcome-1',
        season: 1,
        week: 1,
        sender: world.clubs[clubId].managerName,
        senderRole: 'Head Coach',
        subject: `Pre-season starts Monday at ${clubDef.name}`,
        body: `Welcome to the senior building, ${options.firstName}. Nobody cares about academy highlights here. Work hard in training, protect your legs, and earn a shirt in the ${leagueDef?.name ?? 'league'}.`,
        read: false,
        kind: 'system',
      },
    ],
    news: [
      {
        id: 'news-init-1',
        season: 1,
        week: 1,
        headline: `${seasonLabel} pre-season opens: ${options.lastName} joins ${clubDef.name} first team`,
        detail: `${options.position} prospect (${primaryDef?.name ?? options.primaryCountry}) earns a chance at age 16.`,
        category: 'club',
      },
    ],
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
    history: [],
    awards: [],
    trophies: [],
    records: {
      bestSeasonGoals: { value: 0, seasonLabel, clubName: clubDef.name },
      bestSeasonRating: { value: 0, seasonLabel, clubName: clubDef.name },
      highestWage: { value: startWage, clubName: clubDef.name, seasonLabel },
      highestTransferFee: { value: 0, clubName: clubDef.name, seasonLabel },
      totalApps: 0,
      totalGoals: 0,
      totalAssists: 0,
      totalCleanSheets: 0,
      totalTrophies: 0,
      totalAwards: 0,
      clubsPlayed: [clubDef.name],
    },
    activeMatch: null,
    pendingEventId: null,
    eventHistory: {},
    onceEventsDone: [],
    flags: [],
    plannedActions: [],
    actionsResolvedThisWeek: false,
    skipLog: [],
    lastWeekSummary: [`Pre-season begins with ${clubDef.name} (${leagueDef?.name ?? ''}).`],
    transferRequested: false,
    loanRequested: false,
  };
}
