import { ArrowRight, CalendarDays, FastForward, PlayCircle } from 'lucide-react';
import { CLUB_BY_ID } from '../../data/clubs';
import { COUNTRY_BY_CODE } from '../../data/countries';
import { getMiniGameDifficultyParams, getNextMatchPreview } from '../../engine/match';
import { getSeasonWeekLabel } from '../../engine/calendar';
import type { CareerState, KitColors, ScreenId } from '../../engine/types';
import { KitBadge } from '../KitBadge';
import { MiniGameHost } from '../minigames/MiniGameHost';

interface MatchScreenProps {
  state: CareerState;
  onPrepareMatch: () => void;
  onStartMatch: () => void;
  onPickDecision: (optionId: string) => void;
  onMiniGameComplete: (succeeded: boolean) => void;
  onMiniGameAutoResolve: () => void;
  onFinishWeek: () => void;
  onAdvanceWeek: () => void;
  onNavigate: (screen: ScreenId) => void;
}

function getColors(id: string): KitColors {
  return (
    CLUB_BY_ID[id]?.colors ??
    COUNTRY_BY_CODE[id]?.colors ?? { primary: '#334155', secondary: '#e2e8f0', pattern: 'solid' }
  );
}

function computeBgGoalsAtMinute(bgTotal: number, minute: number, seedOffset: number): number {
  let count = 0;
  for (let i = 0; i < bgTotal; i++) {
    const goalMin = Math.round(10 + ((i + 0.5) / Math.max(1, bgTotal)) * 74 + (((seedOffset + i * 7) % 11) - 5));
    if (Math.max(4, Math.min(89, goalMin)) <= minute) count += 1;
  }
  return count;
}

export function MatchScreen({
  state,
  onPrepareMatch,
  onStartMatch,
  onPickDecision,
  onMiniGameComplete,
  onMiniGameAutoResolve,
  onFinishWeek,
  onAdvanceWeek,
  onNavigate,
}: MatchScreenProps) {
  const m = state.activeMatch;

  if (!m) {
    const preview = getNextMatchPreview(state);
    const hasFixtureNow = Boolean(preview?.isThisWeek);
    return (
      <div className="page-stack">
        <div className="page-header">
          <div>
            <h1>Matchday</h1>
            <p className="page-subtitle">
              {getSeasonWeekLabel(state.week)} · Season {state.season}
            </p>
          </div>
        </div>
        <div className="panel" style={{ gap: 'var(--space-3)' }}>
          {state.player.injury ? (
            <>
              <p>You are out injured ({state.player.injury.name}, {state.player.injury.weeksRemaining}w left). Advance the week or visit Rehab in the Week Planner.</p>
              <div className="row-wrap">
                <button id="btn-match-rehab" type="button" className="btn btn-secondary" onClick={() => onNavigate('week')}>
                  <CalendarDays size={18} aria-hidden="true" />
                  Plan Rehab
                </button>
                <button id="btn-match-skip" type="button" className="btn btn-primary" onClick={onAdvanceWeek}>
                  <FastForward size={18} aria-hidden="true" />
                  Advance Week
                </button>
              </div>
            </>
          ) : state.player.suspensionWeeks > 0 ? (
            <>
              <p>You are suspended for {state.player.suspensionWeeks} more week(s).</p>
              <button id="btn-match-skip" type="button" className="btn btn-primary" onClick={onAdvanceWeek}>
                <FastForward size={18} aria-hidden="true" />
                Advance Week
              </button>
            </>
          ) : !state.player.clubId && !state.trial ? (
            <>
              <p>No active fixture while unattached. Head to Contract Talks to arrange a trial.</p>
              <button id="btn-match-contracts" type="button" className="btn btn-amber" onClick={() => onNavigate('contracts')}>
                Open Contract Talks
              </button>
            </>
          ) : hasFixtureNow ? (
            <div className="stack-md">
              <p>Team sheet is ready to be pinned to the dressing-room board.</p>
              <button id="btn-prepare-match" type="button" className="btn btn-primary" onClick={onPrepareMatch}>
                <PlayCircle size={18} aria-hidden="true" />
                Check Selection & Preview Fixture
              </button>
            </div>
          ) : (
            <div className="stack-md">
              <p>
                No fixture scheduled this week ({getSeasonWeekLabel(state.week)}).
                {preview
                  ? ` Next up: ${preview.opponentName} (${preview.competitionName}, Week ${preview.week}).`
                  : ' Focus on training, recovery, or personal affairs before the next matchweek.'}
              </p>
              <div className="row-wrap">
                {!state.actionsResolvedThisWeek && (
                  <button id="btn-match-plan-week" type="button" className="btn btn-secondary" onClick={() => onNavigate('week')}>
                    <CalendarDays size={18} aria-hidden="true" />
                    Plan This Week
                  </button>
                )}
                <button id="btn-match-advance-week" type="button" className="btn btn-primary" onClick={onAdvanceWeek}>
                  <FastForward size={18} aria-hidden="true" />
                  Advance to Next Week
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const finalHomeScore = m.isHome ? m.playerTeamScore : m.opponentScore;
  const finalAwayScore = m.isHome ? m.opponentScore : m.playerTeamScore;
  const currentMoment = m.phase === 'playing' ? m.moments[m.currentMomentIndex] : null;
  const prevMoment = m.currentMomentIndex > 0 ? m.moments[m.currentMomentIndex - 1] : null;

  const liveMinute = currentMoment?.minute ?? 90;
  const seedBase = m.season * 13 + m.week * 7;
  const bgPlayerGoals = Math.max(0, m.playerTeamScore - m.goals);
  const livePlayerScore = m.goals + computeBgGoalsAtMinute(bgPlayerGoals, liveMinute, seedBase + (m.isHome ? 1 : 5));
  const liveOppScore = computeBgGoalsAtMinute(m.opponentScore, liveMinute, seedBase + (m.isHome ? 9 : 3));
  const liveHomeScore = m.isHome ? livePlayerScore : liveOppScore;
  const liveAwayScore = m.isHome ? liveOppScore : livePlayerScore;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="section-label">{m.competitionName}</span>
          <h1>Matchday</h1>
        </div>
        <span className={`tag mono ${m.selection === 'start' ? 'tag-emerald' : m.selection === 'bench' ? 'tag-amber' : 'tag-red'}`}>
          {m.selection.replace('_', ' ')}
        </span>
      </div>

      <div className="scoreboard">
        <div className="scoreboard-team">
          <KitBadge colors={getColors(m.homeClubId)} size={42} label={m.homeLabel} />
          <span className="scoreboard-name">{m.homeLabel}</span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div className="scoreboard-score">
            {m.phase === 'selection'
              ? 'VS'
              : m.phase === 'fallout'
                ? `${finalHomeScore} – ${finalAwayScore}`
                : `${liveHomeScore} – ${liveAwayScore}`}
          </div>
          <span className="section-label">
            {m.phase === 'selection'
              ? 'Pre-Match'
              : m.phase === 'fallout'
                ? 'Full Time'
                : `Live · ${liveMinute}'`}
          </span>
        </div>
        <div className="scoreboard-team">
          <KitBadge colors={getColors(m.awayClubId)} size={42} label={m.awayLabel} />
          <span className="scoreboard-name">{m.awayLabel}</span>
        </div>
      </div>

      {/* PHASE 1: Selection */}
      {m.phase === 'selection' && (
        <div className="panel" style={{ gap: 'var(--space-4)' }}>
          <h2>Manager&apos;s Team Sheet</h2>
          <p style={{ fontSize: '1.02rem' }}>{m.selectionReason}</p>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            {m.selection === 'left_out'
              ? 'You will watch this one from the stand. Match result simulates directly.'
              : `${m.moments.length} key moment${m.moments.length === 1 ? '' : 's'} ahead — the rest simulates automatically.`}
          </p>
          <button id="btn-kickoff" type="button" className="btn btn-primary" onClick={onStartMatch}>
            <PlayCircle size={18} aria-hidden="true" />
            {m.selection === 'left_out' ? 'Simulate Match' : 'Kick Off'}
          </button>
        </div>
      )}

      {/* PHASE 2: Playing Moments */}
      {m.phase === 'playing' && currentMoment && (
        <div className="stack-md">
          {prevMoment?.resultText && (
            <div className={`callout ${prevMoment.succeeded ? 'callout-emerald' : 'callout-red'}`}>
              <strong>{prevMoment.minute}&apos;:</strong> {prevMoment.resultText}
            </div>
          )}

          <div className="panel">
            <div className="row-between">
              <span className="tag tag-amber mono">
                {currentMoment.minute}&apos; · Moment {m.currentMomentIndex + 1}/{m.moments.length}
              </span>
              <span className="section-label">
                Pressure: {currentMoment.pressure >= 75 ? 'Boiling' : currentMoment.pressure >= 55 ? 'High' : 'Steady'}
              </span>
            </div>
            <h2>{currentMoment.template.title}</h2>
            <p style={{ fontSize: '1.02rem' }}>{currentMoment.template.prompt}</p>
          </div>

          {currentMoment.template.kind === 'decision' && currentMoment.template.options && (
            <div className="grid-2">
              {currentMoment.template.options.map((opt) => (
                <button
                  key={opt.id}
                  id={`btn-match-opt-${opt.id}`}
                  type="button"
                  className="choice-card"
                  onClick={() => onPickDecision(opt.id)}
                >
                  <div className="row-between">
                    <strong style={{ fontSize: '1.02rem' }}>{opt.label}</strong>
                    <span
                      className={`tag ${
                        opt.risk === 'Low Risk'
                          ? 'tag-emerald'
                          : opt.risk === 'Measured Gamble'
                            ? 'tag-amber'
                            : 'tag-red'
                      }`}
                    >
                      {opt.risk}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{opt.detail}</span>
                </button>
              ))}
            </div>
          )}

          {currentMoment.template.kind === 'minigame' && currentMoment.template.miniGame && (
            <MiniGameHost
              key={`${m.id}-${currentMoment.index}`}
              miniGame={currentMoment.template.miniGame}
              params={getMiniGameDifficultyParams(state, currentMoment.template.miniGame, currentMoment.pressure)}
              onComplete={onMiniGameComplete}
              onAutoResolve={onMiniGameAutoResolve}
            />
          )}
        </div>
      )}

      {/* PHASE 3: Fallout */}
      {m.phase === 'fallout' && (
        <div className="panel" style={{ gap: 'var(--space-4)' }}>
          <div className="row-between">
            <h2>Full-Time Fallout</h2>
            <span className={`tag mono ${m.rating >= 7.2 ? 'tag-emerald' : m.rating >= 6.0 ? 'tag-amber' : 'tag-red'}`}>
              Rating {m.rating.toFixed(1)}
            </span>
          </div>
          <div className="stack-sm">
            {m.falloutSummary.map((line, i) => (
              <div key={i} className="callout callout-emerald">
                {line}
              </div>
            ))}
          </div>
          {m.moments.length > 0 && (
            <div className="stack-sm">
              <span className="section-label">Key Moment Recap</span>
              {m.moments.map((mo) => (
                <div key={mo.index} style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 6 }}>
                  <strong className="mono">{mo.minute}&apos;</strong> {mo.template.title}: {mo.resultText}
                </div>
              ))}
            </div>
          )}
          <button id="btn-finish-match-week" type="button" className="btn btn-primary" onClick={onFinishWeek}>
            Continue to Next Week
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
