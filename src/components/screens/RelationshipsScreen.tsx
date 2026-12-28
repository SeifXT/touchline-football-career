import { CLUB_BY_ID } from '../../data/clubs';
import { COUNTRY_BY_CODE } from '../../data/countries';
import { adjustRelationship, getRelationshipView } from '../../engine/relationships';
import { retireFromInternationalDuty, switchPlayerNationality } from '../../engine/international';
import { generatePersonName } from '../../engine/world';
import { clamp, randInt } from '../../engine/rng';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { CareerState, RelationshipKey } from '../../engine/types';

interface RelationshipsScreenProps {
  state: CareerState;
  onUpdateState: (next: CareerState, toastMsg?: string) => void;
}

const ORDER: RelationshipKey[] = ['manager', 'captain', 'teammates', 'agent', 'family', 'fans', 'rival'];

export function RelationshipsScreen({ state, onUpdateState }: RelationshipsScreenProps) {
  const { rival, international, player } = state;
  const rivalClub = CLUB_BY_ID[rival.clubId]?.name ?? rival.clubId;
  const secCountry = player.secondaryCountry ? COUNTRY_BY_CODE[player.secondaryCountry] : null;
  const primaryCountry = COUNTRY_BY_CODE[player.primaryCountry];
  const circleUsed = state.flags.includes('circle_action_used');

  const markCircleUsed = (s: CareerState): CareerState => ({
    ...s,
    flags: s.flags.includes('circle_action_used') ? s.flags : [...s.flags, 'circle_action_used'],
  });

  const handleSupportFamily = () => {
    if (circleUsed || player.money < 1000) return;
    let next: CareerState = {
      ...state,
      player: {
        ...state.player,
        money: state.player.money - 1000,
        condition: {
          ...state.player.condition,
          morale: clamp(state.player.condition.morale + 5, 0, 100),
        },
      },
    };
    next = adjustRelationship(next, 'family', 8, { summary: 'Sent support back home', tag: 'positive' });
    onUpdateState(markCircleUsed(next), 'Sent £1,000 back home — family bond strengthened.');
  };

  const handleFanSigning = () => {
    if (circleUsed) return;
    let next: CareerState = {
      ...state,
      player: {
        ...state.player,
        abuseHeat: clamp(state.player.abuseHeat - 6, 0, 100),
        condition: {
          ...state.player.condition,
          fitness: clamp(state.player.condition.fitness - 3, 15, 100),
        },
      },
    };
    next = adjustRelationship(next, 'fans', 6, { summary: 'Spent an afternoon meeting supporters', tag: 'positive' });
    onUpdateState(markCircleUsed(next), 'Supporters warmed to the signing session.');
  };

  const handleSwitchAgent = () => {
    if (circleUsed) return;
    const pickedName = generatePersonName(state.rngSeed, player.primaryCountry);
    const feeRoll = randInt(pickedName.seed, 6, 10);
    const newAgentName = `${pickedName.value.first} ${pickedName.value.last}`;
    const newFeePct = feeRoll.value / 100;
    const next: CareerState = {
      ...state,
      rngSeed: feeRoll.seed,
      relationships: {
        ...state.relationships,
        agent: {
          ...state.relationships.agent,
          name: newAgentName,
          feePct: newFeePct,
          score: 58,
          memories: [
            {
              id: `mem-${state.season}-${state.week}-agent-${state.relationships.agent.memories.length}`,
              season: state.season,
              week: state.week,
              summary: 'Hired as your new representative',
              impact: 0,
              tag: 'neutral' as const,
            },
            ...state.relationships.agent.memories,
          ].slice(0, 12),
        },
      },
    };
    onUpdateState(
      markCircleUsed(next),
      `Hired ${newAgentName} as your new agent (${feeRoll.value}% fee).`,
    );
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Circle & Rivalry</h1>
          <p className="page-subtitle">Everyone remembers what you did. Manager standing is read through body language, never raw numbers.</p>
        </div>
      </div>

      <div className="grid-2">
        {ORDER.map((k) => {
          const view = getRelationshipView(state.relationships[k]);
          return (
            <div key={k} className="panel" data-rel-key={k}>
              <div className="row-between">
                <div>
                  <span className="section-label">{view.roleLabel}</span>
                  <h3>{view.name}</h3>
                </div>
                {view.numericScore !== null ? (
                  <span className={`tag mono ${view.tone === 'emerald' ? 'tag-emerald' : view.tone === 'red' ? 'tag-red' : view.tone === 'amber' ? 'tag-amber' : 'tag-neutral'}`}>
                    {view.numericScore}
                  </span>
                ) : (
                  <span className={`tag ${view.tone === 'emerald' ? 'tag-emerald' : view.tone === 'red' ? 'tag-red' : view.tone === 'amber' ? 'tag-amber' : 'tag-neutral'}`}>
                    Unquantified
                  </span>
                )}
              </div>

              <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>{view.statusText}</p>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {view.trait}
                {view.feePct !== undefined ? ` · Agent fee ${Math.round(view.feePct * 100)}%` : ''}
              </span>

              {view.memories.length > 0 && (
                <div className="stack-sm" style={{ marginTop: 4 }}>
                  <span className="section-label">Remembered moments</span>
                  {view.memories.slice(0, 3).map((mem) => (
                    <div
                      key={mem.id}
                      style={{
                        fontSize: '0.85rem',
                        color: mem.tag === 'positive' ? 'var(--emerald-text)' : mem.tag === 'negative' ? 'var(--red-text)' : 'var(--text-secondary)',
                      }}
                    >
                      S{mem.season} W{mem.week}: {mem.summary}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Direct Weekly Circle Actions */}
      <div className="panel">
        <div className="row-between">
          <div>
            <span className="section-label">One Action Per Week</span>
            <h2>Direct Circle Actions</h2>
          </div>
          {circleUsed && <span className="tag tag-amber">Used This Week</span>}
        </div>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {circleUsed
            ? 'You have already made a personal move this week. Resets next week.'
            : 'Take a direct step with your family, supporters, or representation outside formal club training.'}
        </p>
        <div className="grid-3">
          <button
            id="btn-circle-support-family"
            type="button"
            className="btn btn-secondary"
            disabled={circleUsed || player.money < 1000}
            onClick={handleSupportFamily}
          >
            Support Family (£1,000)
          </button>
          <button
            id="btn-circle-fan-signing"
            type="button"
            className="btn btn-secondary"
            disabled={circleUsed}
            onClick={handleFanSigning}
          >
            Fan Signing Session
          </button>
          <button
            id="btn-circle-switch-agent"
            type="button"
            className="btn btn-secondary"
            disabled={circleUsed}
            onClick={handleSwitchAgent}
          >
            Switch Representative
          </button>
        </div>
      </div>

      {/* Career-long Rival Tracker */}
      <div className="panel">
        <div className="row-between">
          <div>
            <span className="section-label">Same-Age Benchmark</span>
            <h2>{rival.name}</h2>
          </div>
          <span className="tag tag-amber">{rivalClub}</span>
        </div>
        <div className="grid-4">
          <div>
            <span className="stat-label">Apps</span>
            <div className="stat-value">{rival.careerApps}</div>
          </div>
          <div>
            <span className="stat-label">Goals</span>
            <div className="stat-value">{rival.careerGoals}</div>
          </div>
          <div>
            <span className="stat-label">Trophies</span>
            <div className="stat-value">{rival.careerTrophies}</div>
          </div>
          <div>
            <span className="stat-label">Intl Caps</span>
            <div className="stat-value">{rival.internationalCaps}</div>
          </div>
        </div>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{rival.lastHeadline}</p>
      </div>

      {/* International Allegiance */}
      <div className="panel">
        <h2>International Career</h2>
        <div className="grid-4">
          <div>
            <span className="stat-label">U21 Caps</span>
            <div className="stat-value">{international.u21Caps}</div>
          </div>
          <div>
            <span className="stat-label">Senior Caps</span>
            <div className="stat-value">{international.seniorCaps}</div>
          </div>
          <div>
            <span className="stat-label">Senior Goals</span>
            <div className="stat-value">{international.seniorGoals}</div>
          </div>
          <div>
            <span className="stat-label">Club Friction</span>
            <div className="stat-value">{Math.round(international.clubFriction)}</div>
          </div>
        </div>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          {player.committedCountry
            ? `Cap-tied / committed to ${COUNTRY_BY_CODE[player.committedCountry]?.name}.`
            : `Eligible for ${primaryCountry?.name}${secCountry ? ` and ${secCountry.name}` : ''}.`}
          {international.isCaptain ? ' · National Team Captain.' : ''}
          {international.retiredIntl ? ' · Retired from international duty.' : ''}
        </p>
        <div className="row-wrap">
          {!player.committedCountry && secCountry && (
            <button
              id="btn-switch-nationality"
              type="button"
              className="btn btn-amber btn-sm"
              onClick={() =>
                onUpdateState(
                  switchPlayerNationality(state, secCountry.code),
                  `Committed international future to ${secCountry.name}.`,
                )
              }
            >
              Commit to {secCountry.name}
            </button>
          )}
          {!international.retiredIntl && player.age >= GAME_CONFIG.international.retireMinAge && (
            <button
              id="btn-retire-intl"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                onUpdateState(
                  retireFromInternationalDuty(state),
                  'Retired from international duty.',
                )
              }
            >
              Retire from International Duty
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
