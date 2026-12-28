import { useState } from 'react';
import { Upload, Shield } from 'lucide-react';
import { CLUB_BY_ID } from '../../data/clubs';
import { COUNTRIES } from '../../data/countries';
import { LEAGUE_BY_ID } from '../../data/leagues';
import { createNewCareer, getSuggestedStartingClubs } from '../../engine/generator';
import { parseSaveJson } from '../../engine/save';
import type { CareerState, Position } from '../../engine/types';
import { KitBadge } from '../KitBadge';

interface NewPlayerScreenProps {
  hasExistingSave: boolean;
  onResume: () => void;
  onCreate: (state: CareerState) => void;
}

const POSITIONS: Array<{ id: Position; label: string; desc: string }> = [
  { id: 'GK', label: 'Goalkeeper', desc: 'Command the box, penalty saves, sweeping.' },
  { id: 'DEF', label: 'Defender', desc: 'Last-ditch tackles, headers, tunnel grit.' },
  { id: 'MID', label: 'Midfielder', desc: 'Through balls, tempo calls, set pieces.' },
  { id: 'STR', label: 'Striker', desc: 'One-on-ones, spot kicks, ruthless finishing.' },
];

export function NewPlayerScreen({ hasExistingSave, onResume, onCreate }: NewPlayerScreenProps) {
  const [firstName, setFirstName] = useState('Callum');
  const [lastName, setLastName] = useState('Dawson');
  const [position, setPosition] = useState<Position>('MID');
  const [primaryCountry, setPrimaryCountry] = useState('ENG');
  const [secondaryCountry, setSecondaryCountry] = useState<string>('');
  const [startingClubId, setStartingClubId] = useState<string>('');
  const [seedText, setSeedText] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [showImport, setShowImport] = useState(false);

  const suggestedClubIds = getSuggestedStartingClubs(primaryCountry);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const state = createNewCareer({
      firstName: firstName.trim() || 'Alex',
      lastName: lastName.trim() || 'Mercer',
      position,
      primaryCountry,
      secondaryCountry: secondaryCountry || null,
      startingClubId: startingClubId || undefined,
      seedText: seedText || undefined,
    });
    onCreate(state);
  };

  const handleImport = () => {
    try {
      setImportError('');
      const parsed = parseSaveJson(importText);
      onCreate(parsed);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not parse save JSON.');
    }
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg-pitch)', padding: 'var(--space-4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 820 }} className="page-stack">
        <div className="panel" style={{ gap: 'var(--space-4)', borderTop: '3px solid var(--emerald-fill)' }}>
          <div className="row-between">
            <div className="stack-sm" style={{ gap: 4 }}>
              <span className="section-label">2026–27 Season · Age 16 to Retirement</span>
              <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.2rem)' }}>Touchline</h1>
              <p className="page-subtitle">
                Most careers aren&apos;t superstardom. Live every match moment, dressing-room clash, injury gamble, and transfer fight across twelve verified 2026–27 European leagues and six international confederations.
              </p>
            </div>
            <Shield size={42} color="#34d399" aria-hidden="true" />
          </div>

          {hasExistingSave && (
            <div className="callout callout-emerald row-between">
              <span>Autosaved career found in your browser.</span>
              <button id="btn-resume-save" type="button" className="btn btn-primary btn-sm" onClick={onResume}>
                Continue Career
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-md">
            <div className="grid-2">
              <div className="field">
                <label htmlFor="input-first-name">First Name</label>
                <input
                  id="input-first-name"
                  className="input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={24}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="input-last-name">Last Name</label>
                <input
                  id="input-last-name"
                  className="input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={24}
                  required
                />
              </div>
            </div>

            <div className="field">
              <span className="section-label">Position</span>
              <div className="grid-2">
                {POSITIONS.map((p) => (
                  <button
                    key={p.id}
                    id={`btn-pos-${p.id}`}
                    type="button"
                    className={`choice-card ${position === p.id ? 'selected' : ''}`}
                    onClick={() => setPosition(p.id)}
                  >
                    <div className="row-between">
                      <strong>{p.label}</strong>
                      <span className="tag tag-neutral mono">{p.id}</span>
                    </div>
                    <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="select-primary-country">Primary Nationality</label>
                <select
                  id="select-primary-country"
                  className="select"
                  value={primaryCountry}
                  onChange={(e) => {
                    setPrimaryCountry(e.target.value);
                    setStartingClubId('');
                  }}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.confederation})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="select-secondary-country">Second Eligibility (Optional)</label>
                <select
                  id="select-secondary-country"
                  className="select"
                  value={secondaryCountry}
                  onChange={(e) => setSecondaryCountry(e.target.value)}
                >
                  <option value="">None</option>
                  {COUNTRIES.filter((c) => c.code !== primaryCountry).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.confederation})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="select-starting-club">Starting Academy Club</label>
                <select
                  id="select-starting-club"
                  className="select"
                  value={startingClubId}
                  onChange={(e) => setStartingClubId(e.target.value)}
                >
                  <option value="">Random realistic academy start</option>
                  {suggestedClubIds.map((cid) => {
                    const cl = CLUB_BY_ID[cid];
                    const lg = cl ? LEAGUE_BY_ID[cl.leagueId] : null;
                    return (
                      <option key={cid} value={cid}>
                        {cl?.name} ({lg?.name})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="field">
                <label htmlFor="input-seed">Career Seed (Optional)</label>
                <input
                  id="input-seed"
                  className="input mono"
                  placeholder="Leave blank for random"
                  value={seedText}
                  onChange={(e) => setSeedText(e.target.value)}
                />
              </div>
            </div>

            {startingClubId && CLUB_BY_ID[startingClubId] && (
              <div className="panel-elevated row">
                <KitBadge colors={CLUB_BY_ID[startingClubId].colors} size={38} label={CLUB_BY_ID[startingClubId].name} />
                <div>
                  <strong>{CLUB_BY_ID[startingClubId].name}</strong>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    {LEAGUE_BY_ID[CLUB_BY_ID[startingClubId].leagueId]?.name} · {CLUB_BY_ID[startingClubId].stadium}
                  </div>
                </div>
              </div>
            )}

            <button id="btn-start-career" type="submit" className="btn btn-primary btn-block" style={{ minHeight: 52, fontSize: '1.05rem' }}>
              Start Career at Age 16
            </button>
          </form>

          <hr className="divider" />
          <div className="row-between">
            <span className="section-label">Have a saved career JSON file?</span>
            <button
              id="btn-toggle-import"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowImport(!showImport)}
            >
              <Upload size={16} aria-hidden="true" />
              Import Save
            </button>
          </div>
          {showImport && (
            <div className="stack-sm">
              <textarea
                id="textarea-import-save"
                className="textarea"
                placeholder="Paste exported Touchline JSON save here..."
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
              {importError && <div className="callout callout-red">{importError}</div>}
              <button id="btn-confirm-import" type="button" className="btn btn-secondary" onClick={handleImport}>
                Load Save Data
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
