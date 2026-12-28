import { GAME_CONFIG } from '../config/gameConfig';
import { clamp, normalSample, pick, randInt, chance } from './rng';
import type {
  AttributeKey,
  CareerState,
  InjuryState,
  PlayerAttributes,
  PlayerState,
  Position,
} from './types';

export const ATTRIBUTE_KEYS: AttributeKey[] = [
  'pace',
  'stamina',
  'strength',
  'passing',
  'technique',
  'positioning',
  'composure',
  'finishing',
  'defending',
  'goalkeeping',
];

export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  pace: 'Pace',
  stamina: 'Stamina',
  strength: 'Strength',
  passing: 'Passing',
  technique: 'Technique',
  positioning: 'Positioning',
  composure: 'Composure',
  finishing: 'Finishing',
  defending: 'Defending',
  goalkeeping: 'Goalkeeping',
};

export function calculateOverall(attrs: PlayerAttributes, position: Position): number {
  const weights = GAME_CONFIG.positionWeights[position];
  let sum = 0;
  for (const key of ATTRIBUTE_KEYS) {
    sum += attrs[key] * weights[key];
  }
  return Math.round(clamp(sum, 20, 99));
}

export function generateHiddenTraits(seed: number) {
  let s = seed;
  const starRoll = chance(s, GAME_CONFIG.progression.superstarTailChance);
  s = starRoll.seed;
  let potential: number;
  if (starRoll.value) {
    const r = randInt(s, 86, GAME_CONFIG.progression.potentialMax);
    s = r.seed;
    potential = r.value;
  } else {
    const n = normalSample(s, GAME_CONFIG.progression.potentialMean, GAME_CONFIG.progression.potentialStdDev);
    s = n.seed;
    potential = Math.round(clamp(n.value, GAME_CONFIG.progression.potentialMin, 85));
  }
  const proneness = randInt(s, 18, 82);
  s = proneness.seed;
  const peakAge = randInt(s, GAME_CONFIG.progression.peakAgeMin, GAME_CONFIG.progression.peakAgeMax);
  s = peakAge.seed;
  const ambition = randInt(s, 30, 92);
  s = ambition.seed;
  const bigMatchTemp = randInt(s, 30, 90);
  s = bigMatchTemp.seed;
  return {
    value: {
      potential,
      injuryProneness: proneness.value,
      peakAge: peakAge.value,
      ambition: ambition.value,
      bigMatchTemp: bigMatchTemp.value,
    },
    seed: s,
  };
}

export function generateStartingAttributes(seed: number, position: Position, clubRep: number): { value: PlayerAttributes; seed: number } {
  let s = seed;
  const baseLevel = clamp(Math.round(clubRep - 9), 44, 62);
  const mk = (bonus: number) => {
    const r = randInt(s, -4, 5);
    s = r.seed;
    return clamp(baseLevel + bonus + r.value, 22, 68);
  };

  const attrs: PlayerAttributes = {
    pace: mk(position === 'STR' ? 8 : position === 'DEF' ? 4 : position === 'MID' ? 3 : -12),
    stamina: mk(position === 'MID' ? 8 : position === 'GK' ? -10 : 4),
    strength: mk(position === 'DEF' ? 7 : position === 'GK' ? 4 : position === 'STR' ? 3 : 0),
    passing: mk(position === 'MID' ? 9 : position === 'GK' ? -2 : 0),
    technique: mk(position === 'MID' ? 8 : position === 'STR' ? 6 : position === 'GK' ? -12 : -1),
    positioning: mk(position === 'GK' ? 4 : 3),
    composure: mk(0),
    finishing: mk(position === 'STR' ? 10 : position === 'MID' ? 1 : -16),
    defending: mk(position === 'DEF' ? 10 : position === 'MID' ? 2 : -18),
    goalkeeping: position === 'GK' ? mk(12) : 14,
  };
  return { value: attrs, seed: s };
}

// Narrative-only hint for hidden potential (NEVER leak numeric potential!)
export function getPotentialHint(player: PlayerState): string {
  const ovr = calculateOverall(player.attributes, player.position);
  const gap = player.hidden.potential - ovr;
  if (player.age >= player.hidden.peakAge + 2) {
    return 'Coaches agree you are in the maintenance and craft phase of your career — intelligence now carries what fresh legs used to.';
  }
  if (gap >= 24 && player.age <= 20) {
    return 'Senior scouts whisper quietly when your name comes up. If your head stays right, there may be no ceiling on this.';
  }
  if (gap >= 16) {
    return 'Staff believe there is plenty of room left to climb — regular minutes and clean weeks should unlock real gears.';
  }
  if (gap >= 8) {
    return 'Academy notes call you a solid project who can carve out a dependable pro career with steady work.';
  }
  if (gap >= 3) {
    return 'You look close to the player you will become. Edges now come from mentality, habits, and smart positioning.';
  }
  return 'Coaches say you are squeezing nearly every drop out of your natural frame. Smart choices and grit keep you relevant.';
}

// Narrative-only hint for hidden injury proneness
export function getInjuryHint(player: PlayerState): string {
  const p = player.hidden.injuryProneness;
  if (p >= 70) return 'Physios monitor your load nervously — soft tissue niggles seem to find you easily.';
  if (p >= 52) return 'Generally durable when rested, though heavy streaks quickly flash amber on the charts.';
  if (p >= 34) return 'Reliable engine. You shrug off most knocks with standard recovery.';
  return 'Iron-man frame. Sports scientists joke you barely ever visit the treatment table.';
}

const INJURY_POOL: Array<{ name: string; severity: InjuryState['severity']; minW: number; maxW: number; attr: AttributeKey }> = [
  { name: 'Dead leg', severity: 'minor', minW: 1, maxW: 2, attr: 'pace' },
  { name: 'Tight calf', severity: 'minor', minW: 1, maxW: 3, attr: 'stamina' },
  { name: 'Minor groin strain', severity: 'minor', minW: 2, maxW: 3, attr: 'pace' },
  { name: 'Bruised ribs', severity: 'minor', minW: 1, maxW: 2, attr: 'strength' },
  { name: 'Grade-2 hamstring tear', severity: 'moderate', minW: 4, maxW: 7, attr: 'pace' },
  { name: 'Twisted ankle ligaments', severity: 'moderate', minW: 4, maxW: 8, attr: 'technique' },
  { name: 'Shoulder dislocation', severity: 'moderate', minW: 5, maxW: 9, attr: 'strength' },
  { name: 'Meniscus knee tear', severity: 'severe', minW: 10, maxW: 16, attr: 'pace' },
  { name: 'Ruptured ACL', severity: 'severe', minW: 18, maxW: 28, attr: 'pace' },
  { name: 'Metatarsal stress fracture', severity: 'severe', minW: 9, maxW: 14, attr: 'stamina' },
];

export function createInjury(
  seed: number,
  severity: InjuryState['severity'],
  position: Position,
): { value: InjuryState; seed: number } {
  let s = seed;
  const pool = INJURY_POOL.filter((i) => i.severity === severity);
  const picked = pick(s, pool);
  s = picked.seed;
  const w = randInt(s, picked.value.minW, picked.value.maxW);
  s = w.seed;
  const affectedAttr: AttributeKey =
    position === 'GK' && picked.value.attr === 'pace' ? 'goalkeeping' : picked.value.attr;
  return {
    value: {
      name: picked.value.name,
      severity,
      weeksRemaining: w.value,
      totalWeeks: w.value,
      affectedAttr,
      rushedBack: false,
      relapseRisk: severity === 'severe' ? 0.55 : severity === 'moderate' ? 0.38 : 0.24,
    },
    seed: s,
  };
}

export function applyAttributeDelta(
  attrs: PlayerAttributes,
  deltas: Partial<Record<AttributeKey, number>>,
): PlayerAttributes {
  const next = { ...attrs };
  for (const key of ATTRIBUTE_KEYS) {
    const d = deltas[key];
    if (d !== undefined && Number.isFinite(d)) {
      next[key] = clamp(Math.round(next[key] + d), 15, 99);
    }
  }
  return next;
}

export function maybeTriggerInjury(
  state: CareerState,
  context: 'match' | 'training',
  extraMult = 1,
): { injury: InjuryState | null; seed: number } {
  if (state.player.injury) return { injury: null, seed: state.rngSeed };
  let s = state.rngSeed;
  const base =
    context === 'match'
      ? GAME_CONFIG.injuries.baseMatchChance
      : GAME_CONFIG.injuries.baseTrainingChance;
  const fitMult =
    state.player.condition.fitness < GAME_CONFIG.injuries.lowFitnessThreshold
      ? GAME_CONFIG.injuries.lowFitnessChanceMult
      : 1;
  const ageMult = state.player.age >= 30 ? 1 + (state.player.age - 29) * 0.08 : 1;
  const proneMult = 0.55 + state.player.hidden.injuryProneness * GAME_CONFIG.injuries.pronenessMultScale;
  const prob = base * fitMult * ageMult * proneMult * extraMult;

  const hit = chance(s, prob);
  s = hit.seed;
  if (!hit.value) return { injury: null, seed: s };

  const sevRoll = randInt(s, 1, 100);
  s = sevRoll.seed;
  const severity: InjuryState['severity'] =
    sevRoll.value <= 62 ? 'minor' : sevRoll.value <= 90 ? 'moderate' : 'severe';
  const created = createInjury(s, severity, state.player.position);
  return { injury: created.value, seed: created.seed };
}

export function rushPlayerBack(state: CareerState): { state: CareerState; message: string; relapsed: boolean } {
  const inj = state.player.injury;
  if (!inj) {
    return { state, message: 'You are not carrying an injury.', relapsed: false };
  }
  let s = state.rngSeed;
  const relapseChance = clamp(
    GAME_CONFIG.injuries.rushBackRelapseBase + (inj.severity === 'severe' ? 0.22 : inj.severity === 'moderate' ? 0.08 : -0.1) + state.player.hidden.injuryProneness * 0.0025,
    0.18,
    0.85,
  );
  const rel = chance(s, relapseChance);
  s = rel.seed;

  if (rel.value) {
    const lossRoll = randInt(
      s,
      GAME_CONFIG.injuries.rushBackPermanentLossMin,
      GAME_CONFIG.injuries.rushBackPermanentLossMax,
    );
    s = lossRoll.seed;
    const loss = lossRoll.value;
    const extraW = randInt(s, 4, 9);
    s = extraW.seed;
    const newAttrs = applyAttributeDelta(state.player.attributes, {
      [inj.affectedAttr]: -loss,
      stamina: -1,
    });
    const newHidden = {
      ...state.player.hidden,
      potential: clamp(state.player.hidden.potential - Math.ceil(loss * 0.8), 45, 99),
      injuryProneness: clamp(state.player.hidden.injuryProneness + 8, 10, 95),
    };
    const nextInj: InjuryState = {
      ...inj,
      name: `Aggravated ${inj.name}`,
      severity: 'severe',
      weeksRemaining: Math.max(inj.weeksRemaining + extraW.value, 6),
      totalWeeks: inj.totalWeeks + extraW.value,
      rushedBack: true,
      relapseRisk: clamp(inj.relapseRisk + 0.15, 0, 0.9),
    };
    const permanentLosses = [
      ...state.player.permanentLosses,
      {
        season: state.season,
        attr: inj.affectedAttr,
        loss,
        reason: `Rushed back from ${inj.name}`,
      },
    ];
    return {
      relapsed: true,
      message: `Disaster. Returning early tore straight back into your ${inj.name.toLowerCase()}. Physios warn of permanent damage (-${loss} ${ATTRIBUTE_LABELS[inj.affectedAttr]}).`,
      state: {
        ...state,
        rngSeed: s,
        player: {
          ...state.player,
          attributes: newAttrs,
          hidden: newHidden,
          injury: nextInj,
          permanentLosses,
          condition: {
            ...state.player.condition,
            fitness: clamp(state.player.condition.fitness - 16, 15, 100),
            morale: clamp(state.player.condition.morale - 14, 0, 100),
            confidence: clamp(state.player.condition.confidence - 10, 0, 100),
          },
        },
      },
    };
  }

  // Successful risky rush-back: clears injury early, leaves subtle risk flag & fatigue
  return {
    relapsed: false,
    message: `You strap up the ${inj.name.toLowerCase()} and clear yourself early. You can play, though your legs feel heavy and the physios aren't happy.`,
    state: {
      ...state,
      rngSeed: s,
      player: {
        ...state.player,
        injury: null,
        hidden: {
          ...state.player.hidden,
          injuryProneness: clamp(state.player.hidden.injuryProneness + 4, 10, 95),
        },
        condition: {
          ...state.player.condition,
          fitness: clamp(state.player.condition.fitness - 12, 15, 100),
          sharpness: clamp(state.player.condition.sharpness - 6, 0, 100),
        },
      },
    },
  };
}

export function applyWeeklyProgression(
  state: CareerState,
  focusAttrs: AttributeKey[],
  qualityMultiplier: number,
): CareerState {
  const { player } = state;
  if (player.injury) return state;

  let s = state.rngSeed;
  const ovr = calculateOverall(player.attributes, player.position);
  const gap = player.hidden.potential - ovr;
  const nextAttrs = { ...player.attributes };
  const weights = GAME_CONFIG.positionWeights[player.position];

  const isDeclining = player.age >= player.hidden.peakAge + GAME_CONFIG.progression.declineStartOffset;

  for (const key of ATTRIBUTE_KEYS) {
    if (key === 'goalkeeping' && player.position !== 'GK') continue;
    if (key === 'finishing' && player.position === 'GK') continue;

    if (isDeclining && (key === 'pace' || key === 'stamina' || key === 'strength')) {
      const dropRoll = chance(
        s,
        GAME_CONFIG.progression.declinePhysicalRate * (1 + (player.age - player.hidden.peakAge) * 0.12),
      );
      s = dropRoll.seed;
      if (dropRoll.value) {
        nextAttrs[key] = clamp(nextAttrs[key] - 1, 20, 99);
      }
      continue;
    }

    if (gap <= 0 && !isDeclining) continue;
    if (isDeclining && (key === 'positioning' || key === 'composure' || key === 'passing')) {
      const mRoll = chance(s, GAME_CONFIG.progression.declineMentalGrowth);
      s = mRoll.seed;
      if (mRoll.value && nextAttrs[key] < player.hidden.potential + 4) {
        nextAttrs[key] = clamp(nextAttrs[key] + 1, 20, 99);
      }
      continue;
    }

    const ageFactor =
      player.age <= 20
        ? GAME_CONFIG.progression.youthGrowthBase
        : player.age <= player.hidden.peakAge
          ? GAME_CONFIG.progression.primeGrowthBase
          : 0.02;
    const focusBoost = focusAttrs.includes(key) ? 2.1 : 0.7;
    const weightBoost = 0.5 + weights[key] * 2.5;
    const gapFactor = clamp(gap / 18, 0.12, 1.3);
    const minuteBoost = player.lastSelection === 'start' ? 1.25 : player.lastSelection === 'bench' ? 0.95 : 0.65;
    const prob =
      ageFactor *
      GAME_CONFIG.progression.trainingEfficiency *
      focusBoost *
      weightBoost *
      gapFactor *
      minuteBoost *
      qualityMultiplier *
      6;

    const r = chance(s, clamp(prob, 0, 0.42));
    s = r.seed;
    if (r.value) {
      nextAttrs[key] = clamp(nextAttrs[key] + 1, 20, 99);
    }
  }

  return {
    ...state,
    rngSeed: s,
    player: {
      ...player,
      attributes: nextAttrs,
    },
  };
}

export function getSelectionHintForManager(score: number): string {
  if (score >= 82) return 'He leans on you like a trusted lieutenant — first name scribbled on the whiteboard.';
  if (score >= 68) return 'Warm nods in the canteen. You are firmly in his plans.';
  if (score >= 54) return 'Professional and unreadable. Keep performing and the shirt stays yours.';
  if (score >= 40) return 'Conversations have clipped shorter this month. You are on thin ice.';
  if (score >= 25) return 'He barely makes eye contact passing in the corridor. One slip sends you to the reserves.';
  return 'Frozen out. His assistant handles every word between you two.';
}
