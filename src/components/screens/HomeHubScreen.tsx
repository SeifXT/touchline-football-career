import { CalendarDays, PlayCircle, Mail, AlertTriangle, TrendingUp, FastForward } from 'lucide-react';
import { CLUB_BY_ID } from '../../data/clubs';
import { COUNTRY_BY_CODE } from '../../data/countries';
import { LEAGUE_BY_ID } from '../../data/leagues';
import { getSeasonWeekLabel } from '../../engine/calendar';
import {
  ATTRIBUTE_KEYS,
  ATTRIBUTE_LABELS,
  calculateOverall,
  getInjuryHint,
  getPotentialHint,
} from '../../engine/player';
import { getSelectionHintForManager } from '../../engine/player';
import { getNextMatchPreview } from '../../engine/match';
import type { CareerState, ScreenId } from '../../engine/types';
import { KitBadge } from '../KitBadge';

interface HomeHubScreenProps {
  state: CareerState;
  onNavigate: (screen: ScreenId) => void;
  onAdvanceWeek: () => void;
  onSkipQuiet: () => void;
}

export function HomeHubScreen({ state, onNavigate, onAdvanceWeek, onSkipQuiet }: HomeHubScreenProps) {
  const { player, international, relationships } = state;
  const club = player.clubId ? CLUB_BY_ID[player.clubId] : null;
  const league = club ? LEAGUE_BY_ID[state.world.clubs[club.id]?.leagueId ?? club.leagueId] : null;
  const country = COUNTRY_BY_CODE[player.committedCountry ?? player.primaryCountry];
  const ovr = calculateOverall(player.attributes, player.position);
  const unreadEvents = state.inbox.filter((m) => m.kind === 'event' && !m.resolved).length;
  const nextMatch = getNextMatchPreview(state);
  const oppColors = nextMatch
    ? CLUB_BY_ID[nextMatch.opponentId]?.colors ?? COUNTRY_BY_CODE[nextMatch.opponentId]?.colors ?? { primary: '#334155', secondary: '#e2e8f0', pattern: 'solid' as const }
    : null;

  const meterTone = (v: number) => (v >= 70 ? 'meter-emerald' : v >= 45 ? 'meter-amber' : 'meter-red');

  return (
    <div className="page-stack">
      <div className="page-header">
        <div className="row" style={{ gap: 'var(--space-3)' }}>
          <KitBadge
            colors={club?.colors ?? country?.colors ?? { primary: '#059669', secondary: '#FFFFFF', pattern: 'solid' }}
            size={48}
            label={club?.name ?? country?.name}
          />
          <div>
            <h1>
              {player.firstName} {player.lastName}
            </h1>
            <p className="page-subtitle">
              {player.position} · Age {player.age} · {club ? `${club.name} (${league?.name ?? ''})` : 'Free Agent'} ·{' '}
              {country?.name}
              {international.seniorCaps > 0 ? ` (${international.seniorCaps} caps)` : ''}
            </p>
          </div>
        </div>
        <div className="row-wrap">
          <span className="tag tag-emerald mono">OVR {ovr}</span>
          <span className="tag tag-neutral mono">S{state.season} · {getSeasonWeekLabel(state.week)}</span>
        </div>
      </div>

      {/* Urgent status banners */}
      {player.retired && (
        <div className="callout callout-emerald row-between">
          <div>
            <strong>Career Complete.</strong> {player.retireReason}
          </div>
          <button id="btn-home-view-legacy" type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('history')}>
            View Retirement Summary
          </button>
        </div>
      )}

      {player.injury && (
        <div className="callout callout-red row-between">
          <div className="row" style={{ gap: 8 }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              <strong>Injured:</strong> {player.injury.name} ({player.injury.weeksRemaining}w remaining). Use the Week Planner for safe rehab or risky rush-back.
            </span>
          </div>
          <button id="btn-home-rehab" type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('week')}>
            Plan Rehab
          </button>
        </div>
      )}

      {!player.clubId && !player.retired && (
        <div className="callout row-between">
          <span>
            <strong>Unattached Free Agent.</strong> {state.trial ? `On trial at ${CLUB_BY_ID[state.trial.clubId]?.name}.` : 'Head to Contract Talks to arrange a lower-league trial or review offers.'}
          </span>
          <button id="btn-home-trials" type="button" className="btn btn-amber btn-sm" onClick={() => onNavigate('contracts')}>
            Find Club
          </button>
        </div>
      )}

      {unreadEvents > 0 && (
        <div className="callout row-between">
          <div className="row" style={{ gap: 8 }}>
            <Mail size={18} aria-hidden="true" />
            <span>
              <strong>{unreadEvents} story decision{unreadEvents > 1 ? 's' : ''}</strong> waiting in your Inbox.
            </span>
          </div>
          <button id="btn-home-open-inbox" type="button" className="btn btn-amber btn-sm" onClick={() => onNavigate('inbox')}>
            Open Inbox
          </button>
        </div>
      )}

      {/* Next Match Card */}
      {nextMatch && !player.retired && (
        <div className="panel" id="home-next-match-card" style={{ borderLeft: '3px solid var(--emerald-fill)' }}>
          <div className="row-between">
            <div className="row" style={{ gap: 'var(--space-3)' }}>
              {oppColors && <KitBadge colors={oppColors} size={42} label={nextMatch.opponentName} />}
              <div>
                <span className="section-label">
                  Next Match · {nextMatch.competitionName}
                </span>
                <h2 style={{ marginTop: 2 }}>{nextMatch.opponentName}</h2>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {nextMatch.venue} · Week {nextMatch.week}
                  {nextMatch.isThisWeek ? ' (This week)' : ` (in ${Math.max(1, nextMatch.week - state.week)}w)`}
                </span>
              </div>
            </div>
            <span className={`tag mono ${nextMatch.isThisWeek ? 'tag-emerald' : 'tag-neutral'}`}>
              {nextMatch.isThisWeek ? 'This Week' : `In ${Math.max(1, nextMatch.week - state.week)}w`}
            </span>
          </div>
        </div>
      )}

      {/* Primary Action Strip */}
      {!player.retired && (
        <div className="grid-3">
          <button
            id="btn-home-week"
            type="button"
            className={`btn ${!state.actionsResolvedThisWeek ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onNavigate('week')}
          >
            <CalendarDays size={18} aria-hidden="true" />
            {state.actionsResolvedThisWeek ? 'Week Planned' : 'Plan This Week'}
          </button>
          <button
            id="btn-home-match"
            type="button"
            className={`btn ${state.actionsResolvedThisWeek && !player.injury && player.suspensionWeeks === 0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onNavigate('match')}
          >
            <PlayCircle size={18} aria-hidden="true" />
            Go to Matchday
          </button>
          <div className="row" style={{ gap: 8 }}>
            <button id="btn-home-next-week" type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onAdvanceWeek}>
              Next Week
            </button>
            <button id="btn-home-skip" type="button" className="btn btn-ghost" title="Skip quiet weeks automatically" aria-label="Skip quiet weeks" onClick={onSkipQuiet}>
              <FastForward size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid-4">
        <div className="panel">
          <span className="stat-label">Season Form</span>
          <span className="stat-value">
            {state.currentSeason.apps > 0
              ? (state.currentSeason.ratingSum / state.currentSeason.apps).toFixed(1)
              : '—'}
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {state.currentSeason.apps} apps · {state.currentSeason.goals} G · {state.currentSeason.assists} A
          </span>
        </div>
        <div className="panel">
          <span className="stat-label">Bank Balance</span>
          <span className="stat-value">£{Math.round(player.money).toLocaleString()}</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            £{(player.contract?.weeklyWage ?? 0).toLocaleString()}/wk · {player.lifestyle}
          </span>
        </div>
        <div className="panel">
          <span className="stat-label">Reputation</span>
          <span className="stat-value">{player.reputation}</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {player.sponsors.length} sponsor{player.sponsors.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className="panel">
          <span className="stat-label">Status</span>
          <span className="stat-value" style={{ fontSize: '1.15rem', textTransform: 'uppercase' }}>
            {player.injury ? 'Injured' : player.suspensionWeeks > 0 ? 'Suspended' : player.lastSelection.replace('_', ' ')}
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {international.calledUp ? `Intl: ${international.callupLevel.toUpperCase()}` : `Abuse heat: ${Math.round(player.abuseHeat)}`}
          </span>
        </div>
      </div>

      {/* Condition & Coach Notes */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h2>Condition</h2>
            <span className="section-label">Feeds selection & injury</span>
          </div>
          {[
            { label: 'Fitness', val: Math.round(player.condition.fitness) },
            { label: 'Match Form', val: Math.round(player.condition.form) },
            { label: 'Morale', val: Math.round(player.condition.morale) },
            { label: 'Confidence', val: Math.round(player.condition.confidence) },
          ].map((m) => (
            <div key={m.label} className="meter-row">
              <div className="meter-header">
                <span>{m.label}</span>
                <span className="mono">{m.val}%</span>
              </div>
              <div className="meter-track">
                <div className={`meter-fill ${meterTone(m.val)}`} style={{ width: `${m.val}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>Scouting & Dugout Notes</h2>
            <TrendingUp size={18} color="#34d399" aria-hidden="true" />
          </div>
          <div className="stack-sm">
            <div>
              <span className="section-label">Manager reading ({relationships.manager.name})</span>
              <p style={{ color: 'var(--text-primary)', marginTop: 3 }}>
                {getSelectionHintForManager(relationships.manager.score)}
              </p>
            </div>
            <hr className="divider" />
            <div>
              <span className="section-label">Ceiling whisper</span>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: 3 }}>
                {getPotentialHint(player)}
              </p>
            </div>
            <hr className="divider" />
            <div>
              <span className="section-label">Durability note</span>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: 3 }}>
                {getInjuryHint(player)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Attributes & Latest News */}
      <div className="grid-2">
        <div className="panel">
          <h2>Visible Attributes</h2>
          <div className="grid-2" style={{ gap: 'var(--space-2)' }}>
            {ATTRIBUTE_KEYS.map((key) => (
              <div key={key} className="row-between" style={{ padding: '6px 10px', background: 'var(--bg-elevated)', borderRadius: 6 }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{ATTRIBUTE_LABELS[key]}</span>
                <span className="mono" style={{ fontWeight: 700 }}>{player.attributes[key]}</span>
              </div>
            ))}
          </div>
          {player.permanentLosses.length > 0 && (
            <div className="callout callout-red" style={{ fontSize: '0.86rem' }}>
              Permanent injury losses: {player.permanentLosses.map((l) => `-${l.loss} ${ATTRIBUTE_LABELS[l.attr]} (S${l.season})`).join(', ')}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>Latest News</h2>
            <span className="section-label">{state.news.length} updates</span>
          </div>
          <div className="stack-sm">
            {state.news.slice(0, 5).map((item) => (
              <div key={item.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div className="row-between">
                  <strong style={{ fontSize: '0.95rem' }}>{item.headline}</strong>
                  <span className="section-label">W{item.week}</span>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{item.detail}</p>
              </div>
            ))}
          </div>
          {state.lastWeekSummary.length > 0 && (
            <div style={{ marginTop: 4, fontSize: '0.84rem', color: 'var(--emerald-text)' }}>
              {state.lastWeekSummary[state.lastWeekSummary.length - 1]}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
