import { CLUB_BY_ID } from '../data/clubs';
import { LEAGUE_BY_ID } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { clamp, pick } from './rng';
import type { CareerState, LifestyleTier, SponsorDeal } from './types';

const SPONSOR_BRANDS: Array<{ brand: string; category: SponsorDeal['category']; basePay: number; rep: number }> = [
  { brand: 'Kestrel Boots', category: 'boots', basePay: 450, rep: 54 },
  { brand: 'Harbor Run', category: 'apparel', basePay: 900, rep: 62 },
  { brand: 'VoltZero Fuel', category: 'energy', basePay: 1800, rep: 70 },
  { brand: 'Mercer Chronographs', category: 'watch', basePay: 3600, rep: 78 },
  { brand: 'Northline Media', category: 'media', basePay: 5500, rep: 84 },
];

export function processWeeklyFinances(state: CareerState): CareerState {
  const { player } = state;
  const clubTier = player.clubId
    ? LEAGUE_BY_ID[state.world.clubs[player.clubId]?.leagueId ?? '']?.tier ?? 2
    : 3;

  const grossWage = player.contract?.weeklyWage ?? 0;
  const taxRate = GAME_CONFIG.contracts.taxRateByTier[clubTier] ?? 0.25;
  const agentRate = state.relationships.agent.feePct ?? 0.08;
  const agentFee = Math.round(grossWage * agentRate);
  const netWage = Math.round(grossWage * (1 - taxRate)) - agentFee;

  let sponsorIncome = 0;
  const activeSponsors: SponsorDeal[] = [];
  for (const sp of player.sponsors) {
    if (sp.scandalClause && player.scandalHeat >= 45) {
      continue; // terminated silently/handled by caller
    }
    sponsorIncome += sp.weeklyIncome;
    if (sp.weeksRemaining > 1) {
      activeSponsors.push({ ...sp, weeksRemaining: sp.weeksRemaining - 1 });
    }
  }

  const living = GAME_CONFIG.contracts.lifestyleCostPerWeek[player.lifestyle] ?? 350;
  const delta = netWage + sponsorIncome - living;
  const nextMoney = Math.max(0, player.money + delta);

  // Scandal and online abuse slowly cool down naturally
  const nextScandal = clamp(player.scandalHeat - 1, 0, 100);
  const nextAbuse = clamp(player.abuseHeat - 1.5, 0, 100);

  return {
    ...state,
    player: {
      ...player,
      money: nextMoney,
      totalEarnings: player.totalEarnings + Math.max(0, netWage + sponsorIncome),
      agentFeesPaid: player.agentFeesPaid + agentFee,
      sponsors: activeSponsors,
      scandalHeat: nextScandal,
      abuseHeat: nextAbuse,
      condition: {
        ...player.condition,
        // Persistent online abuse steadily drains morale & confidence
        morale: nextAbuse >= 30 ? clamp(player.condition.morale - 2, 0, 100) : player.condition.morale,
        confidence: nextAbuse >= 35 ? clamp(player.condition.confidence - 1, 0, 100) : player.condition.confidence,
      },
    },
  };
}

export function grantRandomSponsor(state: CareerState): CareerState {
  const eligible = SPONSOR_BRANDS.filter(
    (b) => state.player.reputation >= b.rep - 6 && !state.player.sponsors.some((s) => s.brand === b.brand),
  );
  const pool = eligible.length > 0 ? eligible : [SPONSOR_BRANDS[0]];
  const chosen = pick(state.rngSeed, pool);
  const deal: SponsorDeal = {
    id: `sp-${state.season}-${state.week}-${chosen.value.brand.replace(/\s+/g, '-')}`,
    brand: chosen.value.brand,
    category: chosen.value.category,
    weeklyIncome: chosen.value.basePay,
    weeksRemaining: 52,
    reputationReq: chosen.value.rep,
    scandalClause: true,
  };
  return {
    ...state,
    rngSeed: chosen.seed,
    player: {
      ...state.player,
      sponsors: [...state.player.sponsors, deal],
    },
    news: [
      {
        id: `news-sp-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        headline: `${state.player.lastName} signs endorsement with ${deal.brand}`,
        detail: `Worth £${deal.weeklyIncome.toLocaleString()}/wk subject to conduct clauses.`,
        category: 'life' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function setLifestyleTier(state: CareerState, tier: LifestyleTier): CareerState {
  const moraleShift =
    tier === 'lavish' ? 6 : tier === 'flashy' ? 3 : tier === 'frugal' ? -2 : 0;
  return {
    ...state,
    player: {
      ...state.player,
      lifestyle: tier,
      condition: {
        ...state.player.condition,
        morale: clamp(state.player.condition.morale + moraleShift, 0, 100),
      },
    },
  };
}

export function getClubLabel(clubId: string | null): string {
  if (!clubId) return 'Free Agent';
  return CLUB_BY_ID[clubId]?.name ?? clubId;
}
