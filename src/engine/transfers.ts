import { CLUB_BY_ID } from '../data/clubs';
import { LEAGUE_BY_ID } from '../data/leagues';
import { GAME_CONFIG } from '../config/gameConfig';
import { calculateOverall } from './player';
import { clamp, pick, randInt, chance } from './rng';
import type { CareerState, Contract, ContractOffer } from './types';

function computeFairWage(ovr: number, clubTier: number, age: number): number {
  const base = GAME_CONFIG.contracts.baseWeeklyWageByTier[clubTier] ?? 1200;
  const ovrMult = Math.pow(Math.max(0.45, (ovr - 38) / 30), 2.15);
  const ageMult = age <= 18 ? 0.42 : age <= 21 ? 0.72 : age >= 33 ? 0.78 : 1.0;
  return Math.max(250, Math.round((base * ovrMult * ageMult) / 50) * 50);
}

function decideRole(ovr: number, clubStrength: number): Contract['role'] {
  const diff = ovr - clubStrength;
  if (diff >= 5) return 'key';
  if (diff >= -2) return 'starter';
  if (diff >= -9) return 'rotation';
  if (diff >= -16) return 'fringe';
  return 'youth';
}

export function isTransferWindowOpen(week: number): boolean {
  return GAME_CONFIG.summerWindowWeeks.includes(week) || GAME_CONFIG.winterWindowWeeks.includes(week);
}

export function generateContractOffers(state: CareerState, forceCount = 0): CareerState {
  const isWindow = isTransferWindowOpen(state.week);
  const isFree = state.player.clubId === null;
  if (!isWindow && !isFree && !state.transferRequested && !state.loanRequested && forceCount === 0) {
    return state;
  }

  let s = state.rngSeed;
  const ovr = calculateOverall(state.player.attributes, state.player.position);
  const formBoost = (state.player.condition.form - 50) * 0.14;
  const marketLevel = clamp(Math.round(ovr + formBoost + (state.player.reputation - 50) * 0.12), 45, 95);

  const count = forceCount > 0 ? forceCount : isFree ? 2 : state.transferRequested || state.loanRequested ? 2 : 1;
  const nextOffers = [...state.offers].filter((o) => o.expiresInWeeks > 0);
  if (nextOffers.length >= 6) return state;

  const currentClubId = state.player.clubId;
  const candidates = Object.values(state.world.clubs).filter((cl) => {
    if (cl.clubId === currentClubId) return false;
    const def = CLUB_BY_ID[cl.clubId];
    if (!def || def.isEuropeanGuest || def.isReserveTeam) return false;
    return cl.strength >= marketLevel - 16 && cl.strength <= marketLevel + 10;
  });

  if (candidates.length === 0) return state;

  // Consider renewal offer if under 24 weeks remaining
  if (
    currentClubId &&
    state.player.contract &&
    state.player.contract.weeksRemaining <= 26 &&
    state.relationships.manager.score >= 38 &&
    !nextOffers.some((o) => o.type === 'renewal')
  ) {
    const clubRt = state.world.clubs[currentClubId];
    const lDef = LEAGUE_BY_ID[clubRt.leagueId];
    const wage = computeFairWage(ovr, lDef?.tier ?? 2, state.player.age);
    const years = state.player.age >= 32 ? 1 : state.player.age >= 28 ? 2 : 3;
    nextOffers.push({
      id: `off-ren-${state.season}-${state.week}`,
      clubId: currentClubId,
      leagueId: clubRt.leagueId,
      type: 'renewal',
      weeklyWage: Math.max(wage, Math.round(state.player.contract.weeklyWage * 1.08)),
      years,
      role: decideRole(ovr, clubRt.strength),
      goalBonus: state.player.position === 'GK' ? 0 : Math.round(wage * 0.12),
      cleanSheetBonus: state.player.position === 'GK' || state.player.position === 'DEF' ? Math.round(wage * 0.12) : 0,
      releaseClause: wage * 52 * 4,
      signingFee: Math.round(wage * 2),
      transferFee: 0,
      expiresInWeeks: 5,
      roundsLeft: 3,
      clubPatience: 75,
      message: `${CLUB_BY_ID[currentClubId]?.name ?? 'Your club'} want to tie you down on fresh terms.`,
    });
  }

  for (let i = 0; i < count; i++) {
    const p = pick(s, candidates);
    s = p.seed;
    const target = p.value;
    if (nextOffers.some((o) => o.clubId === target.clubId)) continue;
    const lDef = LEAGUE_BY_ID[target.leagueId];
    const tier = lDef?.tier ?? 2;
    const wage = computeFairWage(ovr, tier, state.player.age);
    const isLoan =
      !isFree &&
      (state.loanRequested || (state.player.age <= 22 && target.strength < (state.world.clubs[currentClubId!]?.strength ?? 70)));
    const yearsRoll = randInt(s, 2, 4);
    s = yearsRoll.seed;
    const transferFee = isFree || isLoan ? 0 : Math.round((Math.pow(Math.max(1, ovr - 45), 2.55) * 1800) / 50000) * 50000;

    nextOffers.push({
      id: `off-${state.season}-${state.week}-${target.clubId}`,
      clubId: target.clubId,
      leagueId: target.leagueId,
      type: isFree ? 'free_agent' : isLoan ? 'loan' : 'transfer',
      weeklyWage: isLoan ? Math.max(wage, state.player.contract?.weeklyWage ?? wage) : wage,
      years: isLoan ? 1 : state.player.age >= 32 ? 1 : yearsRoll.value,
      role: decideRole(ovr, target.strength),
      goalBonus: state.player.position === 'GK' ? 0 : Math.round(wage * 0.14),
      cleanSheetBonus: state.player.position === 'GK' || state.player.position === 'DEF' ? Math.round(wage * 0.14) : 0,
      releaseClause: wage * 52 * 5,
      signingFee: isLoan ? 0 : Math.round(wage * 3),
      transferFee,
      expiresInWeeks: 4,
      roundsLeft: 3,
      clubPatience: 72,
      parentClubId: isLoan ? currentClubId : null,
      message: isLoan
        ? `${CLUB_BY_ID[target.clubId]?.name} offer a season-long loan for guaranteed first-team football.`
        : isFree
          ? `${CLUB_BY_ID[target.clubId]?.name} want to bring you in on a free transfer.`
          : `${CLUB_BY_ID[target.clubId]?.name} have tabled an official approach for your signature.`,
    });
  }

  return {
    ...state,
    rngSeed: s,
    offers: nextOffers,
  };
}

export function negotiateOffer(
  state: CareerState,
  offerId: string,
  demands: { wagePctDelta: number; years?: number; roleUpgrade?: boolean },
): { state: CareerState; result: 'accepted' | 'counter' | 'withdrawn'; message: string } {
  const idx = state.offers.findIndex((o) => o.id === offerId);
  if (idx < 0) return { state, result: 'withdrawn', message: 'Offer is no longer on the table.' };
  const offer = state.offers[idx];
  if (offer.roundsLeft <= 0) {
    return { state, result: 'withdrawn', message: 'The club said take it or leave it — no more rounds.' };
  }

  let s = state.rngSeed;
  const greed = demands.wagePctDelta + (demands.roleUpgrade ? 12 : 0) + ((demands.years ?? offer.years) > offer.years ? 6 : 0);
  const agentBonus = (state.relationships.agent.score - 50) * 0.25;
  const patienceDrop = Math.max(8, Math.round(greed * 1.4 - agentBonus));
  const nextPatience = offer.clubPatience - patienceDrop;

  if (nextPatience <= 0 || greed >= 45) {
    const nextOffers = state.offers.filter((o) => o.id !== offerId);
    return {
      result: 'withdrawn',
      message: `${CLUB_BY_ID[offer.clubId]?.name ?? 'The club'} pulled the contract off the table after you pushed too hard.`,
      state: { ...state, rngSeed: s, offers: nextOffers },
    };
  }

  const acceptRoll = chance(s, clamp(0.85 - greed * 0.018 + agentBonus * 0.005, 0.15, 0.92));
  s = acceptRoll.seed;

  const roles: Contract['role'][] = ['youth', 'fringe', 'rotation', 'starter', 'key'];
  const roleIdx = roles.indexOf(offer.role);
  const nextRole = demands.roleUpgrade && roleIdx < roles.length - 1 ? roles[roleIdx + 1] : offer.role;

  if (acceptRoll.value) {
    const updated: ContractOffer = {
      ...offer,
      weeklyWage: Math.round((offer.weeklyWage * (1 + demands.wagePctDelta / 100)) / 50) * 50,
      years: demands.years ?? offer.years,
      role: nextRole,
      roundsLeft: offer.roundsLeft - 1,
      clubPatience: nextPatience,
      message: 'Terms agreed. Ready to sign when you are.',
    };
    const nextOffers = [...state.offers];
    nextOffers[idx] = updated;
    return {
      result: 'accepted',
      message: `${CLUB_BY_ID[offer.clubId]?.name} met your revised demand (£${updated.weeklyWage.toLocaleString()}/wk).`,
      state: { ...state, rngSeed: s, offers: nextOffers },
    };
  }

  // Meet halfway
  const compromisedWage = Math.round((offer.weeklyWage * (1 + (demands.wagePctDelta * 0.45) / 100)) / 50) * 50;
  const updated: ContractOffer = {
    ...offer,
    weeklyWage: compromisedWage,
    roundsLeft: offer.roundsLeft - 1,
    clubPatience: nextPatience,
    message: `Counter-offer: £${compromisedWage.toLocaleString()}/wk is as far as the board will stretch.`,
  };
  const nextOffers = [...state.offers];
  nextOffers[idx] = updated;
  return {
    result: 'counter',
    message: updated.message,
    state: { ...state, rngSeed: s, offers: nextOffers },
  };
}

export function acceptContractOffer(state: CareerState, offerId: string): CareerState {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) return state;

  const club = CLUB_BY_ID[offer.clubId];
  const agentCutPct = state.relationships.agent.feePct ?? 0.08;
  const agentCut = Math.round(offer.signingFee * agentCutPct);
  const netSigning = Math.max(0, offer.signingFee - agentCut);

  const newContract: Contract = {
    clubId: offer.clubId,
    weeklyWage: offer.weeklyWage,
    yearsRemaining: offer.years,
    weeksRemaining: offer.years * 52,
    role: offer.role,
    releaseClause: offer.releaseClause,
    goalBonus: offer.goalBonus,
    cleanSheetBonus: offer.cleanSheetBonus,
    onLoanFromClubId: offer.type === 'loan' ? offer.parentClubId ?? null : null,
  };

  const isSameClub = state.player.clubId === offer.clubId;
  const clubName = club?.name ?? offer.clubId;
  const seasonLabel = `${GAME_CONFIG.startYear + state.season - 1}-${String((GAME_CONFIG.startYear + state.season) % 100).padStart(2, '0')}`;

  const nextRecords = {
    ...state.records,
    highestWage:
      offer.weeklyWage > state.records.highestWage.value
        ? { value: offer.weeklyWage, clubName, seasonLabel }
        : state.records.highestWage,
    highestTransferFee:
      offer.transferFee > state.records.highestTransferFee.value
        ? { value: offer.transferFee, clubName, seasonLabel }
        : state.records.highestTransferFee,
    clubsPlayed: state.records.clubsPlayed.includes(clubName)
      ? state.records.clubsPlayed
      : [...state.records.clubsPlayed, clubName],
  };

  // Update domestic cup / Europe tracking if club changed
  const headline =
    offer.type === 'renewal'
      ? `${state.player.lastName} signs new ${offer.years}-year deal at ${clubName}`
      : offer.type === 'loan'
        ? `${state.player.lastName} joins ${clubName} on season loan`
        : `${clubName} complete signing of ${state.player.lastName}`;

  const mgrName = state.world.clubs[offer.clubId]?.managerName ?? state.relationships.manager.name;

  return {
    ...state,
    player: {
      ...state.player,
      clubId: offer.clubId,
      contract: newContract,
      money: state.player.money + netSigning,
      totalEarnings: state.player.totalEarnings + netSigning,
      agentFeesPaid: state.player.agentFeesPaid + agentCut,
      lastSelection: 'bench',
      condition: {
        ...state.player.condition,
        morale: clamp(state.player.condition.morale + 10, 0, 100),
      },
    },
    relationships: isSameClub
      ? {
          ...state.relationships,
          manager: { ...state.relationships.manager, score: clamp(state.relationships.manager.score + 8, 0, 100) },
          fans: { ...state.relationships.fans, score: clamp(state.relationships.fans.score + 8, 0, 100) },
        }
      : {
          ...state.relationships,
          manager: {
            ...state.relationships.manager,
            name: mgrName,
            score: 58,
            memories: [
              {
                id: `join-${state.season}-${state.week}`,
                season: state.season,
                week: state.week,
                summary: `Signed you as a ${offer.role} player`,
                impact: 8,
                tag: 'positive',
              },
            ],
          },
          fans: {
            ...state.relationships.fans,
            score: 56,
            memories: [
              {
                id: `fan-join-${state.season}-${state.week}`,
                season: state.season,
                week: state.week,
                summary: `Unveiled at ${clubName}`,
                impact: 6,
                tag: 'neutral',
              },
            ],
          },
          teammates: {
            ...state.relationships.teammates,
            score: 52,
          },
        },
    offers: state.offers.filter((o) => o.id !== offerId && offer.type === 'renewal'),
    trial: null,
    transferRequested: false,
    loanRequested: false,
    records: nextRecords,
    news: [
      {
        id: `news-tr-${state.season}-${state.week}-${offer.clubId}`,
        season: state.season,
        week: state.week,
        headline,
        detail: `${offer.years}-year agreement worth £${offer.weeklyWage.toLocaleString()}/wk (${offer.role}).`,
        category: 'transfer' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function startLowerLeagueTrial(state: CareerState): CareerState {
  let s = state.rngSeed;
  const ovr = calculateOverall(state.player.attributes, state.player.position);
  const lowerPool = Object.values(state.world.clubs).filter((c) => {
    const lDef = LEAGUE_BY_ID[c.leagueId];
    return lDef && (lDef.isLowerRebuild || lDef.tier === 2 || c.strength <= Math.max(66, ovr + 4));
  });
  const pool = lowerPool.length > 0 ? lowerPool : Object.values(state.world.clubs).filter((c) => !CLUB_BY_ID[c.clubId]?.isEuropeanGuest);
  const picked = pick(s, pool);
  s = picked.seed;
  const club = picked.value;

  return {
    ...state,
    rngSeed: s,
    trial: {
      clubId: club.clubId,
      leagueId: club.leagueId,
      weeksRemaining: 2,
      matchesPlayed: 0,
      averageRating: 0,
      offeredContract: null,
    },
    player: {
      ...state.player,
      lastSelection: 'trial',
    },
    news: [
      {
        id: `news-trial-${state.season}-${state.week}`,
        season: state.season,
        week: state.week,
        headline: `${state.player.lastName} earns trial at ${CLUB_BY_ID[club.clubId]?.name ?? club.clubId}`,
        detail: `Two weeks to impress the coaching staff and win a contract back into the game.`,
        category: 'transfer' as const,
      },
      ...state.news,
    ].slice(0, GAME_CONFIG.maxNewsItems),
  };
}

export function requestTransferOrLoan(state: CareerState, kind: 'transfer' | 'loan'): CareerState {
  const next = {
    ...state,
    transferRequested: kind === 'transfer' ? true : state.transferRequested,
    loanRequested: kind === 'loan' ? true : state.loanRequested,
    relationships: {
      ...state.relationships,
      manager: {
        ...state.relationships.manager,
        score: clamp(state.relationships.manager.score - (kind === 'transfer' ? 12 : 4), 0, 100),
      },
      fans: {
        ...state.relationships.fans,
        score: clamp(state.relationships.fans.score - (kind === 'transfer' ? 8 : 0), 0, 100),
      },
    },
  };
  return generateContractOffers(next, 1);
}
