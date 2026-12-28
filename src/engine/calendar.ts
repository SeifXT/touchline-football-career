import { GAME_CONFIG } from '../config/gameConfig';
import { applyWeeklyProgression, maybeTriggerInjury, rushPlayerBack } from './player';
import { adjustRelationship, seasonRolloverRival, simulateRivalWeek } from './relationships';
import { clamp } from './rng';
import { evaluateInternationalCallup } from './international';
import { generateContractOffers, isTransferWindowOpen } from './transfers';
import { processWeeklyFinances } from './life';
import { selectWeeklyEvent } from './events';
import { createWeeklyMatch, finalizeActiveMatch } from './match';
import { concludeSeason } from './legacy';
import { rolloverWorldSeason, simulateWorldWeek } from './world';
import type { AttributeKey, CareerState, WeeklyActionId } from './types';

export interface WeeklyActionDef {
  id: WeeklyActionId;
  label: string;
  summary: string;
  tradeoff: string;
  category: 'training' | 'recovery' | 'life' | 'setback';
  availableWhen: (state: CareerState) => boolean;
}

export const WEEKLY_ACTIONS: WeeklyActionDef[] = [
  {
    id: 'train_technical',
    label: 'Technical Session',
    summary: 'Sharpens passing, technique, and finishing/handling.',
    tradeoff: 'Light fitness cost; solid training grade.',
    category: 'training',
    availableWhen: (s) => !s.player.injury,
  },
  {
    id: 'train_physical',
    label: 'Physical Conditioning',
    summary: 'Weights, intervals, and repeat sprints for pace/stamina/strength.',
    tradeoff: 'Heavy fatigue; boosts long-term engine.',
    category: 'training',
    availableWhen: (s) => !s.player.injury,
  },
  {
    id: 'train_tactical',
    label: 'Tactical & Film Prep',
    summary: 'Drills positioning, composure, and opponent pressing traps.',
    tradeoff: 'Low drain; strong manager impression.',
    category: 'training',
    availableWhen: (s) => !s.player.injury,
  },
  {
    id: 'extra_work',
    label: 'After-Hours Extra Work',
    summary: 'Stay late with cones and floodlights.',
    tradeoff: 'High growth & trust vs knock & overload risk.',
    category: 'training',
    availableWhen: (s) => !s.player.injury,
  },
  {
    id: 'rest',
    label: 'Full Recovery & Ice Bath',
    summary: 'Massage, naps, mobility work.',
    tradeoff: 'Restores heavy legs; slight sharpness dip.',
    category: 'recovery',
    availableWhen: () => true,
  },
  {
    id: 'media',
    label: 'Club Media & Press Duty',
    summary: 'Sit down with local press and club TV.',
    tradeoff: 'Lifts reputation & fans; mild mental drain.',
    category: 'life',
    availableWhen: (s) => s.player.clubId !== null,
  },
  {
    id: 'social_night_out',
    label: 'Late Night Out',
    summary: 'Blow off steam with friends and teammates.',
    tradeoff: 'Morale boost vs fitness, training & press fallout.',
    category: 'life',
    availableWhen: () => true,
  },
  {
    id: 'family_visit',
    label: 'Evening With Family',
    summary: 'Step completely away from tables and headlines.',
    tradeoff: 'Steadies morale & family bond; uses a slot.',
    category: 'life',
    availableWhen: () => true,
  },
  {
    id: 'community_charity',
    label: 'Community Youth Clinic',
    summary: 'Run drills at a local school pitch.',
    tradeoff: 'Beloved by terrace; light leg fatigue.',
    category: 'life',
    availableWhen: (s) => s.player.clubId !== null,
  },
  {
    id: 'sponsor_shoot',
    label: 'Commercial Appearance',
    summary: 'Extra promo reel for quick cash.',
    tradeoff: 'Pays immediately; drains energy.',
    category: 'life',
    availableWhen: (s) => s.player.sponsors.length > 0,
  },
  {
    id: 'rehab_physio',
    label: 'Intensive Physio Rehab',
    summary: 'Controlled strength and pool work on your injury.',
    tradeoff: 'Steady, safe recovery with better morale.',
    category: 'setback',
    availableWhen: (s) => Boolean(s.player.injury),
  },
  {
    id: 'rush_back',
    label: 'Rush Back Early',
    summary: 'Strap it up and push past medical advice.',
    tradeoff: 'High relapse chance — risks permanent attribute loss.',
    category: 'setback',
    availableWhen: (s) => Boolean(s.player.injury),
  },
  {
    id: 'reserve_drill',
    label: 'Reserve Extra Intensity',
    summary: 'Prove to staff you refuse to sulk on the bench.',
    tradeoff: 'Costs fitness; fastest way back into contention.',
    category: 'setback',
    availableWhen: (s) => !s.player.injury && (s.player.lastSelection === 'bench' || s.player.lastSelection === 'left_out'),
  },
  {
    id: 'manager_talk',
    label: 'Knock on Manager\'s Door',
    summary: 'Ask plainly where you stand for selection.',
    tradeoff: 'Clears the air or bruises trust if poorly timed.',
    category: 'setback',
    availableWhen: (s) => !s.player.injury && s.player.clubId !== null && (s.player.lastSelection === 'bench' || s.player.lastSelection === 'left_out'),
  },
  {
    id: 'mindset_coach',
    label: 'Sports Psychologist',
    summary: 'Work through slumps, pressure, or abuse noise.',
    tradeoff: 'Small fee (£350); lifts confidence & cools heat.',
    category: 'setback',
    availableWhen: (s) => s.player.condition.morale < 65 || s.player.condition.confidence < 60 || s.player.abuseHeat >= 15,
  },
  {
    id: 'social_blackout',
    label: 'Social Media Blackout',
    summary: 'Delete apps and hand logins off for peace.',
    tradeoff: 'Cuts online abuse sharply; tiny fan visibility dip.',
    category: 'setback',
    availableWhen: (s) => s.player.abuseHeat >= 12,
  },
  {
    id: 'trial_prep',
    label: 'Free-Agent Fitness Camp',
    summary: 'Sharp drills designed to impress lower-league scouts.',
    tradeoff: 'Boosts fitness & sharpness while hunting a club.',
    category: 'setback',
    availableWhen: (s) => s.player.clubId === null && !s.player.injury,
  },
  {
    id: 'coaching_badge',
    label: 'Study Coaching Badges',
    summary: 'Work through UEFA licence modules off the grass.',
    tradeoff: 'Costs £1,500; shapes legacy and tactical IQ.',
    category: 'setback',
    availableWhen: (s) => !s.player.coachingBadges && (s.player.age >= 25 || Boolean(s.player.injury)) && s.player.money >= 1500,
  },
];

export function applyWeeklyActions(state: CareerState, actions: WeeklyActionId[]): CareerState {
  if (state.actionsResolvedThisWeek || state.player.retired) return state;
  const slots = actions.slice(0, GAME_CONFIG.weeklyActionSlots);
  let next = state;
  const summary: string[] = [];

  // Default mild natural recovery baseline
  next = {
    ...next,
    player: {
      ...next.player,
      condition: {
        ...next.player.condition,
        fitness: clamp(next.player.condition.fitness + GAME_CONFIG.condition.naturalFitnessRecovery, 15, 100),
      },
      trainingScore: clamp(Math.round(next.player.trainingScore * 0.85 + 8), 0, 100),
    },
  };

  for (const act of slots) {
    const p = { ...next.player };
    const cond = { ...p.condition };
    switch (act) {
      case 'train_technical': {
        cond.fitness = clamp(cond.fitness - 6, 15, 100);
        cond.sharpness = clamp(cond.sharpness + 6, 0, 100);
        p.trainingScore = clamp(p.trainingScore + 10, 0, 100);
        p.condition = cond;
        next = applyWeeklyProgression({ ...next, player: p }, ['passing', 'technique', p.position === 'GK' ? 'goalkeeping' : p.position === 'DEF' ? 'defending' : 'finishing'], 1.15);
        summary.push('Technical session: touch and sharpness improved.');
        break;
      }
      case 'train_physical': {
        cond.fitness = clamp(cond.fitness - 11, 15, 100);
        cond.sharpness = clamp(cond.sharpness + 3, 0, 100);
        p.trainingScore = clamp(p.trainingScore + 9, 0, 100);
        p.condition = cond;
        next = applyWeeklyProgression({ ...next, player: p }, ['pace', 'stamina', 'strength'], 1.25);
        const inj = maybeTriggerInjury(next, 'training', 1.25);
        next = { ...next, rngSeed: inj.seed };
        if (inj.injury) {
          next = { ...next, player: { ...next.player, injury: inj.injury } };
          summary.push(`Gym overload: picked up ${inj.injury.name}.`);
        } else {
          summary.push('Physical work: engine pushed hard.');
        }
        break;
      }
      case 'train_tactical': {
        cond.fitness = clamp(cond.fitness - 4, 15, 100);
        cond.confidence = clamp(cond.confidence + 3, 0, 100);
        p.trainingScore = clamp(p.trainingScore + 11, 0, 100);
        p.condition = cond;
        next = applyWeeklyProgression({ ...next, player: p }, ['positioning', 'composure', 'passing'], 1.05);
        next = adjustRelationship(next, 'manager', 2);
        summary.push('Tactical prep: impressed the coaching staff.');
        break;
      }
      case 'extra_work': {
        cond.fitness = clamp(cond.fitness - 13, 15, 100);
        cond.confidence = clamp(cond.confidence + 4, 0, 100);
        p.trainingScore = clamp(p.trainingScore + 15, 0, 100);
        p.condition = cond;
        const focus: AttributeKey[] = p.position === 'GK' ? ['goalkeeping', 'composure'] : p.position === 'DEF' ? ['defending', 'positioning'] : p.position === 'MID' ? ['passing', 'technique'] : ['finishing', 'composure'];
        next = applyWeeklyProgression({ ...next, player: p }, focus, 1.6);
        next = adjustRelationship(next, 'manager', 4, { summary: 'Stayed late on the grass for extra reps', tag: 'positive' });
        const inj = maybeTriggerInjury(next, 'training', GAME_CONFIG.progression.overworkInjuryMult);
        next = { ...next, rngSeed: inj.seed };
        if (inj.injury) {
          next = { ...next, player: { ...next.player, injury: inj.injury } };
          summary.push(`Overworked after hours — suffered ${inj.injury.name}.`);
        } else {
          summary.push('Extra work: strong edge built with staff.');
        }
        break;
      }
      case 'rest': {
        cond.fitness = clamp(cond.fitness + GAME_CONFIG.condition.restActionRecovery, 15, 100);
        cond.morale = clamp(cond.morale + 3, 0, 100);
        cond.sharpness = clamp(cond.sharpness - 3, 0, 100);
        p.condition = cond;
        next = { ...next, player: p };
        summary.push('Recovery day: legs feel significantly lighter.');
        break;
      }
      case 'media': {
        cond.fitness = clamp(cond.fitness - 2, 15, 100);
        cond.morale = clamp(cond.morale + 2, 0, 100);
        p.reputation = clamp(p.reputation + 1, 15, 99);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'fans', 4);
        summary.push('Media appearance boosted your public standing.');
        break;
      }
      case 'social_night_out': {
        cond.fitness = clamp(cond.fitness - GAME_CONFIG.condition.nightlifeFitnessPenalty, 15, 100);
        cond.morale = clamp(cond.morale + GAME_CONFIG.condition.nightlifeMoraleBoost, 0, 100);
        cond.confidence = clamp(cond.confidence + 2, 0, 100);
        p.trainingScore = clamp(p.trainingScore - GAME_CONFIG.condition.nightlifeTrainingPenalty, 0, 100);
        p.money = Math.max(0, p.money - 650);
        p.scandalHeat = clamp(p.scandalHeat + 6, 0, 100);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'teammates', 4);
        next = adjustRelationship(next, 'manager', -6, { summary: 'Caught off the pace after a late night out', tag: 'negative' });
        summary.push('Late night out: mood up, legs leaden, manager annoyed.');
        break;
      }
      case 'family_visit': {
        cond.morale = clamp(cond.morale + 7, 0, 100);
        cond.confidence = clamp(cond.confidence + 2, 0, 100);
        p.abuseHeat = clamp(p.abuseHeat - 6, 0, 100);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'family', 5);
        summary.push('Evening with family cleared the head.');
        break;
      }
      case 'community_charity': {
        cond.fitness = clamp(cond.fitness - 3, 15, 100);
        cond.morale = clamp(cond.morale + 5, 0, 100);
        p.scandalHeat = clamp(p.scandalHeat - 5, 0, 100);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'fans', 7, { summary: 'Backed local youth clinic', tag: 'positive' });
        summary.push('Youth clinic: fans warmed strongly toward you.');
        break;
      }
      case 'sponsor_shoot': {
        const pay = 2200;
        p.money += pay;
        p.totalEarnings += pay;
        cond.fitness = clamp(cond.fitness - 6, 15, 100);
        p.condition = cond;
        next = { ...next, player: p };
        summary.push(`Sponsor shoot banked £${pay.toLocaleString()} (light fatigue cost).`);
        break;
      }
      case 'rehab_physio': {
        if (p.injury) {
          const nextWeeks = Math.max(0, p.injury.weeksRemaining - 1);
          p.injury = nextWeeks <= 0 ? null : { ...p.injury, weeksRemaining: nextWeeks };
          cond.morale = clamp(cond.morale + 3, 0, 100);
          p.condition = cond;
          next = { ...next, player: p };
          summary.push(nextWeeks <= 0 ? 'Rehab complete — cleared by physios!' : `Good rehab block (${nextWeeks}w remaining).`);
        }
        break;
      }
      case 'rush_back': {
        const res = rushPlayerBack(next);
        next = res.state;
        summary.push(res.message);
        break;
      }
      case 'reserve_drill': {
        cond.fitness = clamp(cond.fitness - 8, 15, 100);
        cond.sharpness = clamp(cond.sharpness + 8, 0, 100);
        p.trainingScore = clamp(p.trainingScore + 16, 0, 100);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'manager', 5, { summary: 'Grafted hard with the reserves instead of sulking', tag: 'positive' });
        summary.push('Reserve drill: sharp response noticed by staff.');
        break;
      }
      case 'manager_talk': {
        const ok = next.relationships.manager.score >= 38;
        if (ok) {
          next = adjustRelationship(next, 'manager', 6, { summary: 'Constructive meeting about winning a spot', tag: 'positive' });
          next = { ...next, player: { ...next.player, condition: { ...next.player.condition, confidence: clamp(next.player.condition.confidence + 5, 0, 100) } } };
          summary.push('Manager appreciated the direct honest chat.');
        } else {
          next = adjustRelationship(next, 'manager', -5);
          next = { ...next, player: { ...next.player, condition: { ...next.player.condition, morale: clamp(next.player.condition.morale - 4, 0, 100) } } };
          summary.push('Frosty meeting — staff told you to let training talk.');
        }
        break;
      }
      case 'mindset_coach': {
        p.money = Math.max(0, p.money - 350);
        cond.morale = clamp(cond.morale + 10, 0, 100);
        cond.confidence = clamp(cond.confidence + 9, 0, 100);
        p.abuseHeat = clamp(p.abuseHeat - 12, 0, 100);
        p.condition = cond;
        next = { ...next, player: p };
        summary.push('Sports psychologist steadied your focus.');
        break;
      }
      case 'social_blackout': {
        p.abuseHeat = clamp(p.abuseHeat - 24, 0, 100);
        cond.morale = clamp(cond.morale + 6, 0, 100);
        p.condition = cond;
        next = adjustRelationship({ ...next, player: p }, 'fans', -2);
        summary.push('Logged out completely — noise faded fast.');
        break;
      }
      case 'trial_prep': {
        cond.fitness = clamp(cond.fitness + 5, 15, 100);
        cond.sharpness = clamp(cond.sharpness + 10, 0, 100);
        p.condition = cond;
        next = { ...next, player: p };
        summary.push('Free-agent sharpness camp completed.');
        break;
      }
      case 'coaching_badge': {
        p.money = Math.max(0, p.money - 1500);
        p.coachingBadges = true;
        cond.morale = clamp(cond.morale + 6, 0, 100);
        p.condition = cond;
        next = applyWeeklyProgression({ ...next, player: p }, ['positioning', 'composure'], 1.3);
        summary.push('Earned coaching badge credits — new post-career path open.');
        break;
      }
    }
  }

  return {
    ...next,
    plannedActions: slots,
    actionsResolvedThisWeek: true,
    lastWeekSummary: summary.length > 0 ? summary : next.lastWeekSummary,
  };
}

export function advanceToNextWeek(state: CareerState): CareerState {
  if (state.player.retired) return state;
  let next = state;

  // If match is still open, auto-finalize it cleanly so state never deadlocks
  if (next.activeMatch && next.activeMatch.phase !== 'fallout') {
    next = finalizeActiveMatch(next);
  }

  // Clear finished match view
  next = { ...next, activeMatch: null };

  // Decrement injury / suspension / contract / offers
  const p = { ...next.player };
  if (p.injury) {
    const rw = p.injury.weeksRemaining - 1;
    p.injury = rw <= 0 ? null : { ...p.injury, weeksRemaining: rw };
    if (!p.injury) {
      next = {
        ...next,
        news: [
          {
            id: `news-fit-${next.season}-${next.week}`,
            season: next.season,
            week: next.week,
            headline: `${p.lastName} cleared by medical team`,
            detail: `Back in full training contention.`,
            category: 'club' as const,
          },
          ...next.news,
        ].slice(0, GAME_CONFIG.maxNewsItems),
      };
    }
  }
  if (p.suspensionWeeks > 0) p.suspensionWeeks -= 1;
  if (p.contract && p.contract.weeksRemaining > 0) {
    p.contract = { ...p.contract, weeksRemaining: p.contract.weeksRemaining - 1 };
  }

  const nextOffers = next.offers
    .map((o) => ({ ...o, expiresInWeeks: o.expiresInWeeks - 1 }))
    .filter((o) => o.expiresInWeeks > 0);

  next = {
    ...next,
    player: p,
    offers: nextOffers,
  };

  // Finances, world sim, rival sim
  next = processWeeklyFinances(next);
  next = simulateWorldWeek(next, false);
  next = simulateRivalWeek(next);

  // Move clock forward
  let nextWeek = next.week + 1;
  let nextSeason = next.season;
  let nextAbs = next.absoluteWeek + 1;
  let skipNote: string | null = null;

  if (nextWeek > GAME_CONFIG.seasonWeeks) {
    next = concludeSeason(next);
    if (next.player.retired) return next;
    next = rolloverWorldSeason(next);
    next = seasonRolloverRival(next);
    nextWeek = 1;
    nextSeason = next.season + 1;
    skipNote = `Season ${nextSeason} opened. Tables reset with promotion and relegation.`;
  }

  next = {
    ...next,
    season: nextSeason,
    week: nextWeek,
    absoluteWeek: nextAbs,
    actionsResolvedThisWeek: false,
    plannedActions: [],
    flags: next.flags.filter((f) => f !== 'circle_action_used'),
    skipLog: skipNote ? [skipNote, ...next.skipLog].slice(0, 12) : next.skipLog,
  };

  // International call-ups, transfer window offers, and events
  next = evaluateInternationalCallup(next);
  if (isTransferWindowOpen(next.week) || next.player.clubId === null) {
    next = generateContractOffers(next);
  }
  next = selectWeeklyEvent(next, 0.48);

  return next;
}

export function isWeekQuiet(state: CareerState): boolean {
  if (state.player.retired) return false;
  if (state.pendingEventId) return false;
  if (state.offers.length > 0 && (isTransferWindowOpen(state.week) || state.player.clubId === null)) return false;
  if (state.trial) return false;
  if (state.player.injury || state.player.suspensionWeeks > 0) return false;
  // Check if there is a playable match this week
  const probe = createWeeklyMatch(state);
  if (probe.activeMatch) return false;
  return true;
}

// Automatically fast-forward uneventful weeks so a season stays snappy (~20–30 min)
export function autoSkipQuietWeeks(state: CareerState, maxSkip = 6): CareerState {
  let next = state;
  let skipped = 0;
  while (skipped < maxSkip && isWeekQuiet(next)) {
    next = applyWeeklyActions(next, ['rest', 'train_technical']);
    next = advanceToNextWeek(next);
    skipped += 1;
  }
  if (skipped > 0) {
    next = {
      ...next,
      skipLog: [`Fast-forwarded ${skipped} quiet week${skipped > 1 ? 's' : ''}.`, ...next.skipLog].slice(0, 12),
    };
  }
  return next;
}

export function prepareWeekMatch(state: CareerState): CareerState {
  if (state.activeMatch) return state;
  return createWeeklyMatch(state);
}

export function getSeasonWeekLabel(week: number): string {
  if (week <= GAME_CONFIG.preSeasonEndWeek) return `Pre-Season · W${week}`;
  if (week <= GAME_CONFIG.regularSeasonEndWeek) {
    if (GAME_CONFIG.internationalWindows.includes(week)) return `Intl Window · W${week}`;
    return `Matchweek ${week - GAME_CONFIG.preSeasonEndWeek}`;
  }
  if (week <= GAME_CONFIG.tournamentWindowEnd) return `Summer Finals · W${week}`;
  return `Off-Season · W${week}`;
}
