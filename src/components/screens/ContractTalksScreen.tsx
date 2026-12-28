import { useState } from 'react';
import { CLUB_BY_ID } from '../../data/clubs';
import { LEAGUE_BY_ID } from '../../data/leagues';
import { setLifestyleTier } from '../../engine/life';
import {
  acceptContractOffer,
  isTransferWindowOpen,
  negotiateOffer,
  requestTransferOrLoan,
  startLowerLeagueTrial,
} from '../../engine/transfers';
import type { CareerState, LifestyleTier } from '../../engine/types';
import { KitBadge } from '../KitBadge';

interface ContractTalksScreenProps {
  state: CareerState;
  onUpdateState: (next: CareerState, toastMsg?: string) => void;
}

const LIFESTYLES: Array<{ id: LifestyleTier; label: string; cost: string }> = [
  { id: 'frugal', label: 'Frugal', cost: '£350/wk' },
  { id: 'modest', label: 'Modest', cost: '£1,200/wk' },
  { id: 'flashy', label: 'Flashy', cost: '£4,500/wk' },
  { id: 'lavish', label: 'Lavish', cost: '£15,000/wk' },
];

export function ContractTalksScreen({ state, onUpdateState }: ContractTalksScreenProps) {
  const [feedback, setFeedback] = useState<string>('');
  const { player, offers, trial } = state;
  const club = player.clubId ? CLUB_BY_ID[player.clubId] : null;
  const windowOpen = isTransferWindowOpen(state.week);

  const handleNegotiate = (offerId: string, wagePctDelta: number, roleUpgrade: boolean) => {
    const res = negotiateOffer(state, offerId, { wagePctDelta, roleUpgrade });
    setFeedback(res.message);
    onUpdateState(res.state, res.message);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Contracts & Transfers</h1>
          <p className="page-subtitle">
            {windowOpen ? 'Transfer window OPEN' : 'Transfer window closed — renewals, loans, and trials still available.'}
          </p>
        </div>
        <span className={`tag ${windowOpen ? 'tag-emerald' : 'tag-neutral'}`}>
          {windowOpen ? 'Window Open' : 'Window Closed'}
        </span>
      </div>

      {feedback && <div className="callout">{feedback}</div>}

      {/* Current Deal */}
      <div className="panel">
        <div className="row-between">
          <div className="row">
            {club && <KitBadge colors={club.colors} size={38} label={club.name} />}
            <div>
              <span className="section-label">Current Agreement</span>
              <h2>{club ? club.name : 'Free Agent (Unattached)'}</h2>
            </div>
          </div>
          {player.contract && <span className="tag tag-neutral mono">{player.contract.role}</span>}
        </div>
        {player.contract ? (
          <div className="grid-4">
            <div>
              <span className="stat-label">Weekly Wage</span>
              <div className="stat-value">£{player.contract.weeklyWage.toLocaleString()}</div>
            </div>
            <div>
              <span className="stat-label">Remaining</span>
              <div className="stat-value">{player.contract.weeksRemaining}w</div>
            </div>
            <div>
              <span className="stat-label">Goal Bonus</span>
              <div className="stat-value">£{player.contract.goalBonus.toLocaleString()}</div>
            </div>
            <div>
              <span className="stat-label">Release Clause</span>
              <div className="stat-value">£{(player.contract.releaseClause / 1000000).toFixed(1)}M</div>
            </div>
          </div>
        ) : (
          <div className="stack-sm">
            <p style={{ color: 'var(--text-secondary)' }}>
              {trial
                ? `Active trial at ${CLUB_BY_ID[trial.clubId]?.name} (${trial.weeksRemaining} match week${trial.weeksRemaining === 1 ? '' : 's'} remaining, avg ${trial.averageRating || '—'}).`
                : 'No active contract. Ask your agent to line up a lower-league trial and play your way back in.'}
            </p>
            {!trial && (
              <button
                id="btn-arrange-trial"
                type="button"
                className="btn btn-amber"
                onClick={() => onUpdateState(startLowerLeagueTrial(state), 'Trial fixture booked!')}
              >
                Arrange Lower-League Trial
              </button>
            )}
          </div>
        )}

        {player.clubId && (
          <div className="row-wrap">
            <button
              id="btn-request-loan"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onUpdateState(requestTransferOrLoan(state, 'loan'), 'Loan request lodged — offers sought.')}
            >
              Request Loan Move
            </button>
            <button
              id="btn-request-transfer"
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onUpdateState(requestTransferOrLoan(state, 'transfer'), 'Transfer request lodged — gaffer unimpressed.')}
            >
              Hand In Transfer Request
            </button>
          </div>
        )}
      </div>

      {/* Offers */}
      <div className="stack-sm">
        <span className="section-label">Active Offers ({offers.length})</span>
        {offers.length === 0 ? (
          <div className="panel">
            <p style={{ color: 'var(--text-secondary)' }}>No live offers on the table right now. Request a loan/transfer or shine during the next transfer window.</p>
          </div>
        ) : (
          offers.map((off) => {
            const c = CLUB_BY_ID[off.clubId];
            const lg = LEAGUE_BY_ID[off.leagueId];
            return (
              <div key={off.id} className="panel">
                <div className="row-between">
                  <div className="row">
                    {c && <KitBadge colors={c.colors} size={36} label={c.name} />}
                    <div>
                      <h3>{c?.name ?? off.clubId}</h3>
                      <span className="section-label">{lg?.name} · {off.type.replace('_', ' ')}</span>
                    </div>
                  </div>
                  <span className="tag tag-amber mono">{off.expiresInWeeks}w left</span>
                </div>
                <p style={{ fontSize: '0.94rem', color: 'var(--text-secondary)' }}>{off.message}</p>
                <div className="grid-4">
                  <div>
                    <span className="stat-label">Wage</span>
                    <div className="mono" style={{ fontWeight: 700 }}>£{off.weeklyWage.toLocaleString()}/wk</div>
                  </div>
                  <div>
                    <span className="stat-label">Length</span>
                    <div className="mono" style={{ fontWeight: 700 }}>{off.years} yr{off.years > 1 ? 's' : ''}</div>
                  </div>
                  <div>
                    <span className="stat-label">Role</span>
                    <div className="mono" style={{ fontWeight: 700, textTransform: 'uppercase' }}>{off.role}</div>
                  </div>
                  <div>
                    <span className="stat-label">Signing Bonus</span>
                    <div className="mono" style={{ fontWeight: 700 }}>£{off.signingFee.toLocaleString()}</div>
                  </div>
                </div>
                <div className="row-wrap">
                  <button
                    id={`btn-accept-${off.id}`}
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onUpdateState(acceptContractOffer(state, off.id), `Signed with ${c?.name ?? 'club'}!`)}
                  >
                    Accept & Sign
                  </button>
                  <button
                    id={`btn-neg-wage-${off.id}`}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={off.roundsLeft <= 0}
                    onClick={() => handleNegotiate(off.id, 15, false)}
                  >
                    Push +15% Wage ({off.roundsLeft} left)
                  </button>
                  <button
                    id={`btn-neg-role-${off.id}`}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={off.roundsLeft <= 0}
                    onClick={() => handleNegotiate(off.id, 5, true)}
                  >
                    Demand Better Role
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Spending & Sponsors */}
      <div className="grid-2">
        <div className="panel">
          <h2>Lifestyle Spending</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Balance morale against long-term savings (career net: £{Math.round(player.money).toLocaleString()}).
          </p>
          <div className="grid-2" style={{ gap: 8 }}>
            {LIFESTYLES.map((l) => (
              <button
                key={l.id}
                id={`btn-life-${l.id}`}
                type="button"
                className={`choice-card ${player.lifestyle === l.id ? 'selected' : ''}`}
                onClick={() => onUpdateState(setLifestyleTier(state, l.id), `Lifestyle set to ${l.label}.`)}
              >
                <strong>{l.label}</strong>
                <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{l.cost}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>Sponsors</h2>
          {player.sponsors.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              No active endorsements yet. Higher reputation brings boot &amp; apparel deals.
            </p>
          ) : (
            player.sponsors.map((sp) => (
              <div key={sp.id} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div>
                  <strong>{sp.brand}</strong>
                  <div className="section-label">{sp.category} · {sp.weeksRemaining}w left</div>
                </div>
                <span className="mono tag tag-emerald">+£{sp.weeklyIncome.toLocaleString()}/wk</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
