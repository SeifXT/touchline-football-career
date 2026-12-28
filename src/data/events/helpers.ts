import type { CareerEventDef, EventChoice, EventConditions, EventEffect, RiskLevel } from '../../engine/types';

export interface CompactEventSpec {
  id: string;
  title: string;
  body: string;
  conditions?: EventConditions;
  weight?: number;
  cooldownWeeks?: number;
  oncePerCareer?: boolean;
  urgent?: boolean;
  choices: Array<{
    id: string;
    label: string;
    hint: string;
    riskTag: RiskLevel;
    good: [string, EventEffect];
    bad?: [string, EventEffect];
    goodWeight?: number;
  }>;
}

export function buildCategoryEvents(
  category: CareerEventDef['category'],
  specs: CompactEventSpec[],
): CareerEventDef[] {
  return specs.map((s) => {
    const choices: EventChoice[] = s.choices.map((ch) => ({
      id: ch.id,
      label: ch.label,
      hint: ch.hint,
      riskTag: ch.riskTag,
      outcomes: ch.bad
        ? [
            { weight: ch.goodWeight ?? 65, resultText: ch.good[0], effect: ch.good[1] },
            { weight: 100 - (ch.goodWeight ?? 65), resultText: ch.bad[0], effect: ch.bad[1] },
          ]
        : [{ weight: 100, resultText: ch.good[0], effect: ch.good[1] }],
    }));

    return {
      id: s.id,
      category,
      title: s.title,
      body: s.body,
      weight: s.weight ?? 10,
      cooldownWeeks: s.cooldownWeeks ?? 120,
      oncePerCareer: s.oncePerCareer,
      urgent: s.urgent,
      conditions: s.conditions ?? {},
      choices,
    };
  });
}
