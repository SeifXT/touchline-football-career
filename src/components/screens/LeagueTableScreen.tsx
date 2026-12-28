import { useState } from 'react';
import { CLUB_BY_ID } from '../../data/clubs';
import { LEAGUES, LEAGUE_BY_ID } from '../../data/leagues';
import { sortTable } from '../../engine/world';
import type { CareerState, CupState } from '../../engine/types';
import { KitBadge } from '../KitBadge';

interface LeagueTableScreenProps {
  state: CareerState;
}

export function LeagueTableScreen({ state }: LeagueTableScreenProps) {
  const defaultLeague =
    (state.player.clubId && state.world.clubs[state.player.clubId]?.leagueId) || 'ENG_1';
  const [viewMode, setViewMode] = useState<'league' | 'cups' | 'europe'>('league');
  const [leagueId, setLeagueId] = useState<string>(defaultLeague);

  const lgDef = LEAGUE_BY_ID[leagueId];
  const lgRuntime = state.world.leagues[leagueId];
  const table = lgRuntime ? sortTable(lgRuntime.table) : [];

  const renderCup = (cup: CupState) => (
    <div key={cup.id} className="panel">
      <div className="row-between">
        <h3>{cup.name}</h3>
        <span className={`tag ${cup.winnerId ? 'tag-emerald' : 'tag-neutral'}`}>
          {cup.winnerId
            ? `Winner: ${CLUB_BY_ID[cup.winnerId]?.name ?? cup.winnerId}`
            : cup.roundNames[cup.currentRound] ?? 'Active'}
        </span>
      </div>
      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        {cup.activeTeams.length} teams remaining
        {cup.nextOpponentId && !cup.playerEliminated ? ` · Next opponent: ${CLUB_BY_ID[cup.nextOpponentId]?.name ?? cup.nextOpponentId}` : ''}
      </p>
      {cup.results.length > 0 && (
        <div className="stack-sm">
          {cup.results.slice(-6).reverse().map((res, i) => (
            <div key={i} className="row-between" style={{ fontSize: '0.86rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 4 }}>
              <span className="section-label">{res.roundName}</span>
              <span className="mono">
                {CLUB_BY_ID[res.homeId]?.shortName ?? res.homeId} {res.homeGoals}–{res.awayGoals}{' '}
                {CLUB_BY_ID[res.awayId]?.shortName ?? res.awayId}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Tables & Competitions</h1>
          <p className="page-subtitle">Verified 2026–27 club pyramids, domestic cups, European competitions &amp; managerial churn.</p>
        </div>
        <div className="tabs">
          <button id="tab-leagues" type="button" className={`tab-btn ${viewMode === 'league' ? 'active' : ''}`} onClick={() => setViewMode('league')}>
            Leagues
          </button>
          <button id="tab-cups" type="button" className={`tab-btn ${viewMode === 'cups' ? 'active' : ''}`} onClick={() => setViewMode('cups')}>
            Domestic Cups
          </button>
          <button id="tab-europe" type="button" className={`tab-btn ${viewMode === 'europe' ? 'active' : ''}`} onClick={() => setViewMode('europe')}>
            Europe
          </button>
        </div>
      </div>

      {viewMode === 'league' && (
        <>
          <div className="field">
            <label htmlFor="select-league-table">Division</label>
            <select
              id="select-league-table"
              className="select"
              value={leagueId}
              onChange={(e) => setLeagueId(e.target.value)}
            >
              {LEAGUES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.country} · Tier {l.tier})
                </option>
              ))}
            </select>
          </div>

          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Club</th>
                    <th className="num-col">P</th>
                    <th className="num-col">W</th>
                    <th className="num-col">D</th>
                    <th className="num-col">L</th>
                    <th className="num-col">GD</th>
                    <th className="num-col">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((row, idx) => {
                    const pos = idx + 1;
                    const club = CLUB_BY_ID[row.clubId];
                    const isPlayer = row.clubId === state.player.clubId;
                    let zone = '';
                    if (lgDef) {
                      if (lgDef.tier === 1 && pos <= lgDef.uclSpots) zone = 'euro-zone';
                      else if (lgDef.promoteCount > 0 && pos <= lgDef.promoteCount) zone = 'promo-zone';
                      else if (lgDef.relegateCount > 0 && pos > table.length - lgDef.relegateCount) zone = 'relegation-zone';
                    }
                    return (
                      <tr key={row.clubId} className={`${zone} ${isPlayer ? 'is-player-row' : ''}`}>
                        <td className="mono">{pos}</td>
                        <td>
                          <div className="row club-cell">
                            {club && <KitBadge colors={club.colors} size={20} />}
                            <span className="club-name-full">{club?.name ?? row.clubId}</span>
                            <span className="club-name-short mono">{club?.shortName ?? club?.name ?? row.clubId}</span>
                            {club?.isReserveTeam && <span className="tag tag-neutral" style={{ fontSize: '0.65rem' }}>B</span>}
                          </div>
                        </td>
                        <td className="num-col">{row.played}</td>
                        <td className="num-col">{row.won}</td>
                        <td className="num-col">{row.drawn}</td>
                        <td className="num-col">{row.lost}</td>
                        <td className="num-col">{row.gf - row.ga >= 0 ? `+${row.gf - row.ga}` : row.gf - row.ga}</td>
                        <td className="num-col" style={{ fontWeight: 700 }}>{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {state.world.recentSackings.length > 0 && (
            <div className="panel">
              <h3>Recent Manager Sackings</h3>
              {state.world.recentSackings.slice(0, 5).map((s, idx) => (
                <div key={idx} className="row-between" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <span>
                    <strong style={{ color: 'var(--text-primary)' }}>{CLUB_BY_ID[s.clubId]?.name ?? s.clubId}</strong>: {s.oldManager} → {s.newManager}
                  </span>
                  <span className="mono">S{s.season} W{s.week}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {viewMode === 'cups' && (
        <div className="grid-2">
          {Object.values(state.world.domesticCups).map(renderCup)}
        </div>
      )}

      {viewMode === 'europe' && (
        <div className="grid-2">
          {renderCup(state.world.europeanCups.ucl)}
          {renderCup(state.world.europeanCups.uel)}
          {renderCup(state.world.europeanCups.uecl)}
          {state.world.intlTournament && renderCup(state.world.intlTournament)}
        </div>
      )}
    </div>
  );
}
