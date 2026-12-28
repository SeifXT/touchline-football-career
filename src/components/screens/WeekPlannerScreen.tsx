import { useState } from 'react';
import { Check, PlayCircle, ArrowRight } from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { WEEKLY_ACTIONS, getSeasonWeekLabel } from '../../engine/calendar';
import type { CareerState, ScreenId, WeeklyActionId } from '../../engine/types';

interface WeekPlannerScreenProps {
  state: CareerState;
  onConfirmActions: (actions: WeeklyActionId[]) => void;
  onAdvanceWeek: () => void;
  onNavigate: (screen: ScreenId) => void;
}

export function WeekPlannerScreen({
  state,
  onConfirmActions,
  onAdvanceWeek,
  onNavigate,
}: WeekPlannerScreenProps) {
  const [selected, setSelected] = useState<WeeklyActionId[]>(
    state.plannedActions.length > 0 ? state.plannedActions : [],
  );

  const available = WEEKLY_ACTIONS.filter((a) => a.availableWhen(state));

  const toggle = (id: WeeklyActionId) => {
    if (state.actionsResolvedThisWeek) return;
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
    } else if (selected.length < GAME_CONFIG.weeklyActionSlots) {
      setSelected([...selected, id]);
    } else {
      setSelected([...selected.slice(1), id]);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Week Planner</h1>
          <p className="page-subtitle">
            Season {state.season} · {getSeasonWeekLabel(state.week)} — Pick up to {GAME_CONFIG.weeklyActionSlots} focused actions. Every choice trades something away.
          </p>
        </div>
        <span className="tag tag-neutral mono">
          {selected.length} / {GAME_CONFIG.weeklyActionSlots} Slots
        </span>
      </div>

      {state.actionsResolvedThisWeek ? (
        <div className="panel" style={{ borderColor: 'var(--emerald-fill)' }}>
          <h2>Week Complete</h2>
          <div className="stack-sm">
            {state.lastWeekSummary.map((line, i) => (
              <div key={i} className="callout callout-emerald">
                {line}
              </div>
            ))}
          </div>
          <div className="row-wrap">
            {!state.player.injury && state.player.suspensionWeeks === 0 && (
              <button id="btn-week-to-match" type="button" className="btn btn-primary" onClick={() => onNavigate('match')}>
                <PlayCircle size={18} aria-hidden="true" />
                Go to Matchday
              </button>
            )}
            <button id="btn-week-advance" type="button" className="btn btn-secondary" onClick={onAdvanceWeek}>
              Advance to Next Week
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {(['training', 'recovery', 'life', 'setback'] as const).map((cat) => {
            const list = available.filter((a) => a.category === cat);
            if (list.length === 0) return null;
            const title =
              cat === 'training'
                ? 'Training Pitch'
                : cat === 'recovery'
                  ? 'Recovery'
                  : cat === 'life'
                    ? 'Off-Pitch & Life'
                    : 'Setback Options';
            return (
              <section key={cat} className="stack-sm">
                <span className="section-label">{title}</span>
                <div className="grid-2">
                  {list.map((action) => {
                    const isPicked = selected.includes(action.id);
                    return (
                      <button
                        key={action.id}
                        id={`btn-action-${action.id}`}
                        type="button"
                        className={`choice-card ${isPicked ? 'selected' : ''}`}
                        onClick={() => toggle(action.id)}
                      >
                        <div className="row-between">
                          <strong style={{ fontSize: '1.02rem' }}>{action.label}</strong>
                          {isPicked && (
                            <span className="tag tag-emerald">
                              <Check size={13} aria-hidden="true" /> Selected
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{action.summary}</span>
                        <span style={{ fontSize: '0.82rem', color: 'var(--amber-text)' }}>{action.tradeoff}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <div className="panel row-between">
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Fitness: <strong className="mono">{Math.round(state.player.condition.fitness)}%</strong> · Morale:{' '}
              <strong className="mono">{Math.round(state.player.condition.morale)}%</strong> · Training grade:{' '}
              <strong className="mono">{Math.round(state.player.trainingScore)}</strong>
            </span>
            <button
              id="btn-confirm-week"
              type="button"
              className="btn btn-primary"
              disabled={selected.length === 0}
              onClick={() => onConfirmActions(selected)}
            >
              Lock In Week ({selected.length}/{GAME_CONFIG.weeklyActionSlots})
            </button>
          </div>
        </>
      )}
    </div>
  );
}
