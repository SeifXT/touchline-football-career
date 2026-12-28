import { useState } from 'react';
import { EVENT_BY_ID } from '../../data/events';
import type { CareerState } from '../../engine/types';

interface InboxScreenProps {
  state: CareerState;
  onResolveEvent: (eventId: string, choiceId: string) => void;
  onMarkRead: (msgId: string) => void;
}

export function InboxScreen({ state, onResolveEvent, onMarkRead }: InboxScreenProps) {
  const [selectedId, setSelectedId] = useState<string>(state.inbox[0]?.id ?? '');
  const selected = state.inbox.find((m) => m.id === selectedId) ?? state.inbox[0] ?? null;
  const linkedEvent = selected?.eventId ? EVENT_BY_ID[selected.eventId] : null;

  const openMsg = (id: string) => {
    setSelectedId(id);
    onMarkRead(id);
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Inbox</h1>
          <p className="page-subtitle">Dressing-room notes, press calls, FA updates, and dilemmas that shape your story.</p>
        </div>
        <span className="tag tag-neutral mono">{state.inbox.length} Messages</span>
      </div>

      <div className="grid-2">
        <div className="panel" style={{ gap: 'var(--space-2)' }}>
          <span className="section-label">Messages</span>
          {state.inbox.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>Quiet inbox right now.</p>
          ) : (
            state.inbox.map((msg) => (
              <button
                key={msg.id}
                id={`inbox-msg-${msg.id}`}
                type="button"
                className={`choice-card ${selected?.id === msg.id ? 'selected' : ''}`}
                onClick={() => openMsg(msg.id)}
              >
                <div className="row-between">
                  <strong style={{ fontSize: '0.95rem' }}>{msg.subject}</strong>
                  {msg.kind === 'event' && !msg.resolved && <span className="tag tag-amber">Action</span>}
                </div>
                <div className="row-between" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  <span>{msg.sender}</span>
                  <span className="mono">S{msg.season} W{msg.week}</span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="panel">
          {selected ? (
            <div className="stack-md">
              <div>
                <div className="row-between">
                  <span className="section-label">{selected.sender} · {selected.senderRole}</span>
                  <span className="mono section-label">S{selected.season} W{selected.week}</span>
                </div>
                <h2 style={{ marginTop: 4 }}>{selected.subject}</h2>
              </div>
              <p style={{ fontSize: '1.02rem' }}>{selected.body}</p>

              {selected.kind === 'event' && linkedEvent && !selected.resolved && (
                <div className="stack-sm">
                  <span className="section-label">Choose your response</span>
                  {linkedEvent.choices.map((ch) => (
                    <button
                      key={ch.id}
                      id={`btn-ev-${linkedEvent.id}-${ch.id}`}
                      type="button"
                      className="choice-card"
                      onClick={() => onResolveEvent(linkedEvent.id, ch.id)}
                    >
                      <div className="row-between">
                        <strong>{ch.label}</strong>
                        <span
                          className={`tag ${
                            ch.riskTag === 'Low Risk'
                              ? 'tag-emerald'
                              : ch.riskTag === 'Measured Gamble'
                                ? 'tag-amber'
                                : 'tag-red'
                          }`}
                        >
                          {ch.riskTag}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{ch.hint}</span>
                    </button>
                  ))}
                </div>
              )}

              {selected.resolved && selected.outcomeText && (
                <div className="callout callout-emerald">
                  <strong>Outcome:</strong> {selected.outcomeText}
                </div>
              )}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)' }}>Select a message to read.</p>
          )}
        </div>
      </div>
    </div>
  );
}
