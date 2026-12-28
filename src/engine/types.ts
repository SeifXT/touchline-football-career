export type Position = 'GK' | 'DEF' | 'MID' | 'STR';

export type Confederation = 'UEFA' | 'CONMEBOL' | 'CAF' | 'AFC' | 'CONCACAF' | 'OFC';

export type KitPattern = 'solid' | 'stripes' | 'hoops' | 'halves' | 'sash';

export interface KitColors {
  primary: string;
  secondary: string;
  accent?: string;
  pattern: KitPattern;
}

export interface LeagueDef {
  id: string;
  name: string;
  shortName: string;
  country: string;
  tier: 1 | 2 | 3;
  reputation: number;
  cupName: string;
  promoteCount: number;
  relegateCount: number;
  playoffSlots?: number;
  promotedToId?: string;
  relegatedToId?: string;
  uclSpots: number;
  uelSpots: number;
  ueclSpots: number;
  isTopFive?: boolean;
  isLowerRebuild?: boolean;
}

export interface ClubDef {
  id: string;
  name: string;
  shortName: string;
  country: string;
  leagueId: string;
  reputation: number;
  wageBudgetTier: number;
  stadium: string;
  colors: KitColors;
  isReserveTeam?: boolean;
  isEuropeanGuest?: boolean;
}

export interface CountryDef {
  code: string;
  name: string;
  confederation: Confederation;
  strength: number;
  continentalCup: string;
  colors: KitColors;
  firstNames: string[];
  lastNames: string[];
}

export interface PlayerAttributes {
  pace: number;
  stamina: number;
  strength: number;
  passing: number;
  technique: number;
  positioning: number;
  composure: number;
  finishing: number;
  defending: number;
  goalkeeping: number;
}

export type AttributeKey = keyof PlayerAttributes;

export interface HiddenTraits {
  potential: number;
  injuryProneness: number;
  peakAge: number;
  ambition: number;
  bigMatchTemp: number;
}

export interface InjuryState {
  name: string;
  severity: 'minor' | 'moderate' | 'severe';
  weeksRemaining: number;
  totalWeeks: number;
  affectedAttr: AttributeKey;
  rushedBack: boolean;
  relapseRisk: number;
}

export interface PlayerCondition {
  fitness: number;
  form: number; // 0..100 (50 neutral)
  morale: number;
  confidence: number;
  sharpness: number;
}

export type LifestyleTier = 'frugal' | 'modest' | 'flashy' | 'lavish';

export interface SponsorDeal {
  id: string;
  brand: string;
  category: 'boots' | 'apparel' | 'energy' | 'watch' | 'media';
  weeklyIncome: number;
  weeksRemaining: number;
  reputationReq: number;
  scandalClause: boolean;
}

export interface Contract {
  clubId: string;
  weeklyWage: number;
  yearsRemaining: number;
  weeksRemaining: number;
  role: 'youth' | 'fringe' | 'rotation' | 'starter' | 'key';
  releaseClause: number;
  goalBonus: number;
  cleanSheetBonus: number;
  onLoanFromClubId?: string | null;
}

export interface RelationshipMemory {
  id: string;
  season: number;
  week: number;
  summary: string;
  impact: number;
  tag: 'positive' | 'negative' | 'neutral';
}

export type RelationshipKey =
  | 'manager'
  | 'captain'
  | 'teammates'
  | 'agent'
  | 'family'
  | 'fans'
  | 'rival';

export interface RelationshipState {
  key: RelationshipKey;
  name: string;
  roleLabel: string;
  score: number; // Hidden for manager in UI!
  trait: string;
  feePct?: number; // For agent
  clubId?: string; // For rival
  memories: RelationshipMemory[];
}

export interface RivalCareer {
  name: string;
  age: number;
  position: Position;
  clubId: string;
  overall: number;
  potential: number;
  seasonGoals: number;
  seasonAssists: number;
  seasonCleanSheets: number;
  careerGoals: number;
  careerApps: number;
  careerTrophies: number;
  internationalCaps: number;
  lastHeadline: string;
}

export interface PlayerState {
  firstName: string;
  lastName: string;
  age: number;
  birthYear: number;
  position: Position;
  primaryCountry: string;
  secondaryCountry: string | null;
  committedCountry: string | null;
  clubId: string | null; // null = free agent
  contract: Contract | null;
  attributes: PlayerAttributes;
  hidden: HiddenTraits;
  condition: PlayerCondition;
  injury: InjuryState | null;
  suspensionWeeks: number;
  trainingScore: number; // rolling recent week training grade 0..100
  lastSelection: 'start' | 'bench' | 'left_out' | 'injured' | 'suspended' | 'trial' | 'free_agent';
  reputation: number; // 1..99
  money: number;
  totalEarnings: number;
  agentFeesPaid: number;
  lifestyle: LifestyleTier;
  sponsors: SponsorDeal[];
  scandalHeat: number; // 0..100
  abuseHeat: number; // 0..100 online abuse pressure
  coachingBadges: boolean;
  retired: boolean;
  retireReason?: string;
  permanentLosses: Array<{ season: number; attr: AttributeKey; loss: number; reason: string }>;
}

export interface InternationalState {
  u21Caps: number;
  u21Goals: number;
  seniorCaps: number;
  seniorGoals: number;
  seniorCleanSheets: number;
  isCaptain: boolean;
  calledUp: boolean;
  callupLevel: 'none' | 'u21' | 'senior';
  callupCountry: string | null;
  retiredIntl: boolean;
  droppedRecently: boolean;
  clubFriction: number;
  pendingDualApproach: string | null;
  lastTournament: string | null;
  honours: string[];
}

export interface TrialState {
  clubId: string;
  leagueId: string;
  weeksRemaining: number;
  matchesPlayed: number;
  averageRating: number;
  offeredContract: ContractOffer | null;
}

export interface ContractOffer {
  id: string;
  clubId: string;
  leagueId: string;
  type: 'transfer' | 'loan' | 'renewal' | 'free_agent' | 'trial_contract';
  weeklyWage: number;
  years: number;
  role: Contract['role'];
  goalBonus: number;
  cleanSheetBonus: number;
  releaseClause: number;
  signingFee: number;
  transferFee: number;
  expiresInWeeks: number;
  roundsLeft: number;
  clubPatience: number;
  message: string;
  parentClubId?: string | null;
}

export interface ClubRuntime {
  clubId: string;
  leagueId: string;
  strength: number;
  managerName: string;
  managerStyle: 'pragmatic' | 'pressing' | 'possession' | 'direct' | 'youth';
  managerTenureWeeks: number;
  managerPressure: number; // 0..100
  expectedPos: number;
}

export interface LeagueRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  form: Array<'W' | 'D' | 'L'>;
}

export interface Fixture {
  round: number;
  week: number;
  homeId: string;
  awayId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
}

export interface CupRoundResult {
  roundName: string;
  homeId: string;
  awayId: string;
  homeGoals: number;
  awayGoals: number;
  winnerId: string;
}

export interface CupState {
  id: string;
  name: string;
  country?: string;
  kind: 'domestic' | 'ucl' | 'uel' | 'uecl' | 'international';
  participants: string[];
  activeTeams: string[];
  currentRound: number;
  roundNames: string[];
  results: CupRoundResult[];
  winnerId: string | null;
  playerEliminated: boolean;
  nextOpponentId: string | null;
  nextWeek: number | null;
}

export interface LeagueRuntime {
  leagueId: string;
  clubIds: string[];
  table: LeagueRow[];
  fixtures: Fixture[];
  lastChampionId?: string;
}

export interface WorldState {
  leagues: Record<string, LeagueRuntime>;
  clubs: Record<string, ClubRuntime>;
  domesticCups: Record<string, CupState>;
  europeanCups: {
    ucl: CupState;
    uel: CupState;
    uecl: CupState;
  };
  intlTournament: CupState | null;
  recentSackings: Array<{
    season: number;
    week: number;
    clubId: string;
    oldManager: string;
    newManager: string;
  }>;
  lastPromotionLog: string[];
}

export type WeeklyActionId =
  | 'train_technical'
  | 'train_physical'
  | 'train_tactical'
  | 'extra_work'
  | 'rest'
  | 'media'
  | 'social_night_out'
  | 'family_visit'
  | 'community_charity'
  | 'sponsor_shoot'
  | 'rehab_physio'
  | 'rush_back'
  | 'mindset_coach'
  | 'manager_talk'
  | 'reserve_drill'
  | 'trial_prep'
  | 'coaching_badge'
  | 'social_blackout';

export type MiniGameType =
  | 'penalty'
  | 'free_kick'
  | 'one_on_one'
  | 'tackle_timing'
  | 'header'
  | 'pass_timing'
  | 'goalkeeper_save';

export type RiskLevel = 'Low Risk' | 'Measured Gamble' | 'High Risk' | 'Reckless';

export interface MatchDecisionOption {
  id: string;
  label: string;
  detail: string;
  risk: RiskLevel;
  keyAttr: AttributeKey;
  secondaryAttr?: AttributeKey;
  difficulty: number; // internal, never shown directly as exact odds
  successOutcome: {
    commentary: string;
    goalScored?: boolean;
    assist?: boolean;
    goalPrevented?: boolean;
    ratingDelta: number;
    confidenceDelta: number;
    moraleDelta: number;
    managerDelta: number;
    fansDelta: number;
    teammatesDelta: number;
    yellowCard?: boolean;
    redCard?: boolean;
  };
  failOutcome: {
    commentary: string;
    goalConceded?: boolean;
    ratingDelta: number;
    confidenceDelta: number;
    moraleDelta: number;
    managerDelta: number;
    fansDelta: number;
    teammatesDelta: number;
    injuryRisk?: number;
    yellowCard?: boolean;
    redCard?: boolean;
  };
}

export interface MatchMomentTemplate {
  id: string;
  positions: Position[];
  kind: 'decision' | 'minigame';
  miniGame?: MiniGameType;
  minuteRange: [number, number];
  title: string;
  prompt: string;
  pressureBase: number;
  options?: MatchDecisionOption[];
  miniGameSuccess?: {
    commentary: string;
    goalScored?: boolean;
    assist?: boolean;
    goalPrevented?: boolean;
    ratingDelta: number;
    confidenceDelta: number;
    fansDelta: number;
    managerDelta: number;
  };
  miniGameFail?: {
    commentary: string;
    goalConceded?: boolean;
    ratingDelta: number;
    confidenceDelta: number;
    fansDelta: number;
    managerDelta: number;
    yellowCard?: boolean;
  };
}

export interface ActiveMatchMoment {
  index: number;
  minute: number;
  template: MatchMomentTemplate;
  pressure: number; // 0..100
  resolved: boolean;
  resultText?: string;
  succeeded?: boolean;
  ratingDelta?: number;
  autoResolved?: boolean;
}

export interface ActiveMatchState {
  id: string;
  week: number;
  season: number;
  competitionName: string;
  competitionKind: 'league' | 'domestic_cup' | 'europe' | 'international' | 'trial' | 'friendly';
  homeClubId: string;
  awayClubId: string;
  isHome: boolean;
  playerTeamScore: number;
  opponentScore: number;
  selection: 'start' | 'bench' | 'left_out';
  selectionReason: string;
  homeLabel: string;
  awayLabel: string;
  opponentStrength: number;
  moments: ActiveMatchMoment[];
  currentMomentIndex: number;
  phase: 'selection' | 'playing' | 'fallout';
  rating: number;
  goals: number;
  assists: number;
  saves: number;
  yellowCards: number;
  redCard: boolean;
  injuryOccurred: InjuryState | null;
  falloutSummary: string[];
  leagueId?: string;
  cupKey?: string;
  intlFixtureLabel?: string;
  isTrialMatch?: boolean;
}

export interface EventConditions {
  minAge?: number;
  maxAge?: number;
  positions?: Position[];
  leagues?: string[];
  tiers?: Array<1 | 2 | 3>;
  isInjured?: boolean;
  isFreeAgent?: boolean;
  isBenchedOrOut?: boolean;
  onInternationalDuty?: boolean;
  hasDualEligibility?: boolean;
  minMorale?: number;
  maxMorale?: number;
  minFitness?: number;
  maxFitness?: number;
  minMoney?: number;
  maxMoney?: number;
  minManager?: number;
  maxManager?: number;
  minFans?: number;
  maxFans?: number;
  minRival?: number;
  maxRival?: number;
  minScandal?: number;
  minAbuse?: number;
  minForm?: number;
  maxForm?: number;
  minReputation?: number;
  maxReputation?: number;
  minSeason?: number;
  weeks?: number[];
  transferWindow?: boolean;
  hasSponsor?: boolean;
  abroad?: boolean;
  flagsRequired?: string[];
  flagsForbidden?: string[];
}

export interface EventEffect {
  fitness?: number;
  form?: number;
  morale?: number;
  confidence?: number;
  sharpness?: number;
  money?: number;
  reputation?: number;
  scandalHeat?: number;
  abuseHeat?: number;
  trainingScore?: number;
  injuryProneness?: number;
  attributes?: Partial<Record<AttributeKey, number>>;
  relationships?: Partial<Record<RelationshipKey, number>>;
  memory?: {
    who: RelationshipKey;
    summary: string;
    tag: 'positive' | 'negative' | 'neutral';
    impact: number;
  };
  addFlag?: string;
  removeFlag?: string;
  triggerInjury?: 'minor' | 'moderate' | 'severe';
  rushRecovery?: boolean;
  suspensionWeeks?: number;
  grantSponsor?: boolean;
  revokeSponsor?: boolean;
  triggerAgentOffer?: boolean;
  coachingBadges?: boolean;
  requestLoan?: boolean;
  clubFriction?: number;
  retireIntl?: boolean;
  dualApproachCountry?: boolean;
  switchNationality?: boolean;
  newsHeadline?: string;
  inboxNote?: string;
  changeLifestyle?: LifestyleTier;
  fireAgent?: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  riskTag: RiskLevel;
  outcomes: Array<{
    weight: number;
    resultText: string;
    effect: EventEffect;
  }>;
}

export interface CareerEventDef {
  id: string;
  category:
    | 'youth'
    | 'dressing_room'
    | 'manager'
    | 'transfers'
    | 'money'
    | 'media'
    | 'family'
    | 'injury'
    | 'international'
    | 'rival_veteran';
  title: string;
  body: string;
  weight: number;
  cooldownWeeks: number;
  oncePerCareer?: boolean;
  urgent?: boolean;
  conditions: EventConditions;
  choices: EventChoice[];
}

export interface InboxMessage {
  id: string;
  season: number;
  week: number;
  sender: string;
  senderRole: string;
  subject: string;
  body: string;
  read: boolean;
  kind: 'event' | 'news' | 'offer' | 'intl' | 'injury' | 'system';
  eventId?: string;
  resolved?: boolean;
  outcomeText?: string;
}

export interface NewsItem {
  id: string;
  season: number;
  week: number;
  headline: string;
  detail: string;
  category: 'match' | 'transfer' | 'club' | 'intl' | 'life' | 'award' | 'sacking';
}

export interface SeasonStats {
  season: number;
  seasonLabel: string;
  clubId: string | null;
  clubName: string;
  leagueId: string | null;
  leagueName: string;
  apps: number;
  starts: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  ratingSum: number;
  avgRating: number;
  leagueFinish: number | null;
  trophies: string[];
  awards: string[];
  intlApps: number;
  intlGoals: number;
}

export interface CurrentSeasonStats {
  apps: number;
  starts: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  ratingSum: number;
  intlApps: number;
  intlGoals: number;
  lastMatchRatings: number[];
}

export interface CareerRecords {
  bestSeasonGoals: { value: number; seasonLabel: string; clubName: string };
  bestSeasonRating: { value: number; seasonLabel: string; clubName: string };
  highestWage: { value: number; clubName: string; seasonLabel: string };
  highestTransferFee: { value: number; clubName: string; seasonLabel: string };
  totalApps: number;
  totalGoals: number;
  totalAssists: number;
  totalCleanSheets: number;
  totalTrophies: number;
  totalAwards: number;
  clubsPlayed: string[];
}

export interface CareerState {
  id: string;
  rngSeed: number;
  season: number;
  week: number;
  player: PlayerState;
  relationships: Record<RelationshipKey, RelationshipState>;
  rival: RivalCareer;
  international: InternationalState;
  trial: TrialState | null;
  offers: ContractOffer[];
  world: WorldState;
  inbox: InboxMessage[];
  news: NewsItem[];
  currentSeason: CurrentSeasonStats;
  history: SeasonStats[];
  awards: Array<{ season: number; title: string; clubName: string }>;
  trophies: Array<{ season: number; title: string; clubName: string }>;
  records: CareerRecords;
  activeMatch: ActiveMatchState | null;
  pendingEventId: string | null;
  eventHistory: Record<string, number>; // eventId -> last triggered absolute week
  onceEventsDone: string[];
  flags: string[];
  plannedActions: WeeklyActionId[];
  actionsResolvedThisWeek: boolean;
  skipLog: string[];
  lastWeekSummary: string[];
  absoluteWeek: number;
  transferRequested: boolean;
  loanRequested: boolean;
}

export interface SaveEnvelope {
  format: 'touchline-career-save';
  version: number;
  savedAt: string;
  state: CareerState;
}

export type ScreenId =
  | 'home'
  | 'week'
  | 'match'
  | 'inbox'
  | 'relationships'
  | 'contracts'
  | 'table'
  | 'history';
