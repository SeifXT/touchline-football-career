import { useState } from 'react';
import { Download, Upload, Trophy } from 'lucide-react';
import { GAME_CONFIG } from '../../config/gameConfig';
import { generateRetirementSummary, retirePlayerNow } from '../../engine/legacy';
import { parseSaveJson, serializeSave } from '../../engine/save';
import type { CareerState } from '../../engine/types';

interface CareerHistoryScreenProps {
  state: CareerState;
  onUpdateState: (next: CareerState, toastMsg?: string) => void;
}

export function CareerHistoryScreen({ state, onUpdateState }: CareerHistoryScreenProps) {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const summary = generateRetirementSummary(state);

  const handleExportDownload = () => {
    const json = serializeSave(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `touchline-${state.player.lastName.toLowerCase()}-s${state.season}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported versioned save JSON.');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(serializeSave(state));
      setStatusMsg('Save JSON copied to clipboard.');
    } catch {
      setStatusMsg('Download button ready if clipboard is unavailable.');
    }
  };

  const handleImport = () => {
    try {
      const loaded = parseSaveJson(importText);
      onUpdateState(loaded, 'Save imported cleanly.');
      setImportText('');
      setStatusMsg('Loaded imported career.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Invalid save file.');
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Career & Legacy</h1>
          <p className="page-subtitle">
            {state.player.firstName} {state.player.lastName} · {state.records.totalApps + state.currentSeason.apps} career appearances · Save v{GAME_CONFIG.saveVersion}
          </p>
        </div>
        {!state.player.retired && state.player.age >= GAME_CONFIG.retirementMinAge && (
          <button
            id="btn-retire-career"
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onUpdateState(retirePlayerNow(state), 'Boots hung up.')}
          >
            Retire From Football
          </button>
        )}
      </div>

      {state.player.retired && (
        <div className="panel" style={{ borderTop: '3px solid var(--amber-fill)' }}>
          <span className="section-label">Retirement Summary · {summary.archetype}</span>
          <h2>{summary.headline}</h2>
          <div className="stack-sm">
            {summary.paragraphs.map((p, i) => (
              <p key={i} style={{ color: 'var(--text-primary)' }}>{p}</p>
            ))}
          </div>
        </div>
      )}

      {/* Records */}
      <div className="grid-4">
        <div className="panel">
          <span className="stat-label">Appearances</span>
          <span className="stat-value">{state.records.totalApps + state.currentSeason.apps}</span>
        </div>
        <div className="panel">
          <span className="stat-label">Goals</span>
          <span className="stat-value">{state.records.totalGoals + state.currentSeason.goals}</span>
        </div>
        <div className="panel">
          <span className="stat-label">Trophies</span>
          <span className="stat-value">{state.trophies.length}</span>
        </div>
        <div className="panel">
          <span className="stat-label">Senior Caps</span>
          <span className="stat-value">{state.international.seniorCaps}</span>
        </div>
      </div>

      {/* Honours & Awards */}
      {(state.trophies.length > 0 || state.awards.length > 0) && (
        <div className="grid-2">
          <div className="panel">
            <div className="row" style={{ gap: 8 }}>
              <Trophy size={18} color="#fbbf24" aria-hidden="true" />
              <h3>Trophies</h3>
            </div>
            {state.trophies.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>None yet.</p>
            ) : (
              state.trophies.map((t, i) => (
                <div key={i} className="row-between" style={{ fontSize: '0.9rem' }}>
                  <span>{t.title}</span>
                  <span className="section-label">S{t.season} · {t.clubName}</span>
                </div>
              ))
            )}
          </div>
          <div className="panel">
            <h3>Individual Awards</h3>
            {state.awards.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>None yet.</p>
            ) : (
              state.awards.map((a, i) => (
                <div key={i} className="row-between" style={{ fontSize: '0.9rem' }}>
                  <span>{a.title}</span>
                  <span className="section-label">S{a.season} · {a.clubName}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Season-by-Season History */}
      <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: 'var(--space-4)' }}>
          <h2>Season Ledger</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Season</th>
                <th>Club</th>
                <th>League</th>
                <th className="num-col">Apps</th>
                <th className="num-col">G</th>
                <th className="num-col">A</th>
                <th className="num-col">CS</th>
                <th className="num-col">Avg</th>
                <th className="num-col">Pos</th>
              </tr>
            </thead>
            <tbody>
              {state.history.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>
                    First season still underway — complete week 52 to archive your opening campaign.
                  </td>
                </tr>
              ) : (
                state.history.map((h) => (
                  <tr key={h.season}>
                    <td className="mono">{h.seasonLabel}</td>
                    <td>{h.clubName}</td>
                    <td>{h.leagueName}</td>
                    <td className="num-col">{h.apps}</td>
                    <td className="num-col">{h.goals}</td>
                    <td className="num-col">{h.assists}</td>
                    <td className="num-col">{h.cleanSheets}</td>
                    <td className="num-col">{h.avgRating.toFixed(1)}</td>
                    <td className="num-col">{h.leagueFinish ?? '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Save Export / Import */}
      <div className="panel">
        <h2>Save Export &amp; Import</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Your career autosaves instantly in this browser. Export a versioned JSON backup anytime or move between devices.
        </p>
        <div className="row-wrap">
          <button id="btn-export-download" type="button" className="btn btn-primary btn-sm" onClick={handleExportDownload}>
            <Download size={16} aria-hidden="true" />
            Download Save JSON
          </button>
          <button id="btn-export-copy" type="button" className="btn btn-secondary btn-sm" onClick={handleCopyJson}>
            Copy Save JSON
          </button>
        </div>
        <textarea
          id="textarea-history-import"
          className="textarea"
          placeholder="Paste a Touchline save JSON to restore..."
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
        <button id="btn-history-import" type="button" className="btn btn-secondary btn-sm" disabled={!importText.trim()} onClick={handleImport}>
          <Upload size={16} aria-hidden="true" />
          Import Save
        </button>
        {statusMsg && <div className="callout callout-emerald">{statusMsg}</div>}
      </div>
    </div>
  );
}
