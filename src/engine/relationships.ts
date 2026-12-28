import { CLUB_BY_ID } from '../data/clubs';
import { getSelectionHintForManager } from './player';
import { clamp, pick, randInt } from './rng';
import type {
  CareerState,
  RelationshipKey,
  RelationshipMemory,
  RelationshipState,
} from './types';

export function adjustRelationship(
  state: CareerState,
  key: RelationshipKey,
  delta: number,
  memory?: { summary: string; tag: RelationshipMemory['tag'] },
): CareerState {
  const current = state.relationships[key];
  const nextScore = clamp(Math.round(current.score + delta), 0, 100);
  const nextMemories = memory
    ? [
        {
          id: `mem-${state.season}-${state.week}-${key}-${current.memories.length}`,
          season: state.season,
          week: state.week,
          summary: memory.summary,
          impact: delta,
          tag: memory.tag,
        },
        ...current.memories,
      ].slice(0, 12)
    : current.memories;

  return {
    ...state,
    relationships: {
      ...state.relationships,
      [key]: {
        ...current,
        score: nextScore,
        memories: nextMemories,
      },
    },
  };
}

export function getRelationshipView(rel: RelationshipState): {
  key: RelationshipKey;
  name: string;
  roleLabel: string;
  trait: string;
  feePct?: number;
  statusText: string;
  tone: 'emerald' | 'amber' | 'red' | 'neutral';
  numericScore: number | null; // Strictly NULL for manager!
  memories: RelationshipMemory[];
} {
  const s = rel.score;
  const tone: 'emerald' | 'amber' | 'red' | 'neutral' =
    s >= 68 ? 'emerald' : s >= 45 ? 'neutral' : s >= 30 ? 'amber' : 'red';

  if (rel.key === 'manager') {
    return {
      key: rel.key,
      name: rel.name,
      roleLabel: rel.roleLabel,
      trait: rel.trait,
      statusText: getSelectionHintForManager(s),
      tone,
      numericScore: null, // NEVER expose manager opinion as a number
      memories: rel.memories,
    };
  }

  let statusText = 'Steady terms';
  if (rel.key === 'fans') {
    statusText = s >= 80 ? 'Terrace favourite' : s >= 62 ? 'Backed warmly' : s >= 45 ? 'Mixed murmurs' : s >= 28 ? 'On your back' : 'Toxic hostility';
  } else if (rel.key === 'rival') {
    statusText = s >= 70 ? 'Grudging respect' : s >= 45 ? 'Sharp edge' : 'Bad blood';
  } else {
    statusText = s >= 80 ? 'Rock solid' : s >= 62 ? 'Strong bond' : s >= 45 ? 'Professional' : s >= 28 ? 'Strained' : 'Fractured';
  }

  return {
    key: rel.key,
    name: rel.name,
    roleLabel: rel.roleLabel,
    trait: rel.trait,
    feePct: rel.feePct,
    statusText,
    tone,
    numericScore: s,
    memories: rel.memories,
  };
}

export function simulateRivalWeek(state: CareerState): CareerState {
  let s = state.rngSeed;
  const { rival } = state;
  const rPlay = randInt(s, 1, 100);
  s = rPlay.seed;

  if (state.week >= 5 && state.week <= 42 && rPlay.value <= 78) {
    rival.careerApps += 1;
    let headline = rival.lastHeadline;
    const clubName = CLUB_BY_ID[rival.clubId]?.name ?? 'his club';
    const contribRoll = randInt(s, 1, 100);
    s = contribRoll.seed;

    if (rival.position === 'STR' && contribRoll.value <= 38) {
      rival.seasonGoals += 1;
      rival.careerGoals += 1;
      headline = `${rival.name} scores again for ${clubName} (${rival.seasonGoals} this term).`;
    } else if (rival.position === 'MID' && contribRoll.value <= 28) {
      rival.seasonAssists += 1;
      if (contribRoll.value <= 12) {
        rival.seasonGoals += 1;
        rival.careerGoals += 1;
      }
      headline = `${rival.name} pulls the strings for ${clubName}.`;
    } else if (rival.position === 'GK' && contribRoll.value <= 34) {
      rival.seasonCleanSheets += 1;
      headline = `${rival.name} posts another clean sheet for ${clubName}.`;
    } else if (rival.position === 'DEF' && contribRoll.value <= 25) {
      rival.seasonCleanSheets += 1;
      headline = `${rival.name} earns plaudits anchoring ${clubName}'s back line.`;
    }

    return {
      ...state,
      rngSeed: s,
      rival: { ...rival, lastHeadline: headline },
    };
  }
  return state;
}

export function seasonRolloverRival(state: CareerState): CareerState {
  let s = state.rngSeed;
  const rival = { ...state.rival };
  rival.age += 1;
  if (rival.age <= 24 && rival.overall < rival.potential) {
    const g = randInt(s, 1, 3);
    s = g.seed;
    rival.overall = clamp(rival.overall + g.value, 45, rival.potential);
  } else if (rival.age >= 31) {
    const d = randInt(s, 0, 2);
    s = d.seed;
    rival.overall = clamp(rival.overall - d.value, 45, 95);
  }
  if (rival.seasonGoals >= 18 || rival.overall >= 82) {
    const capAdd = randInt(s, 2, 8);
    s = capAdd.seed;
    rival.internationalCaps += capAdd.value;
  }
  const trophyRoll = randInt(s, 1, 100);
  s = trophyRoll.seed;
  if (rival.overall >= 79 && trophyRoll.value <= 22) {
    rival.careerTrophies += 1;
    rival.lastHeadline = `${rival.name} lifted silverware while analysts compared your paths.`;
  }
  // Occasionally move rival to stronger club if thriving
  const currentClub = CLUB_BY_ID[rival.clubId];
  if (currentClub && rival.overall >= currentClub.reputation + 5) {
    const upgradePool = Object.values(CLUB_BY_ID).filter(
      (c) => !c.isEuropeanGuest && c.reputation >= rival.overall - 3 && c.reputation <= rival.overall + 8,
    );
    if (upgradePool.length > 0) {
      const target = pick(s, upgradePool);
      s = target.seed;
      rival.clubId = target.value.id;
      rival.lastHeadline = `${rival.name} sealed a big move to ${target.value.name}.`;
    }
  }
  rival.seasonGoals = 0;
  rival.seasonAssists = 0;
  rival.seasonCleanSheets = 0;

  return { ...state, rngSeed: s, rival };
}
