import { useEffect, useRef, useState } from 'react';

interface GoalkeeperSaveGameProps {
  reactionSeconds: number;
  seedHint: number;
  onComplete: (succeeded: boolean) => void;
}

const ZONES = [
  { id: 0, label: 'Top Left', key: '1', x: 20, y: 18 },
  { id: 1, label: 'Top Centre', key: '2', x: 50, y: 16 },
  { id: 2, label: 'Top Right', key: '3', x: 80, y: 18 },
  { id: 3, label: 'Low Left', key: '4', x: 20, y: 40 },
  { id: 4, label: 'Low Centre', key: '5', x: 50, y: 42 },
  { id: 5, label: 'Low Right', key: '6', x: 80, y: 40 },
];

const WINDUP_MS = 850;

export function GoalkeeperSaveGame({ reactionSeconds, seedHint, onComplete }: GoalkeeperSaveGameProps) {
  const effectiveWindow = reactionSeconds + 0.5;
  const [targetZone] = useState<number>(() => Math.abs(Math.floor(seedHint)) % 6);
  const [ready, setReady] = useState(false);
  const [remaining, setRemaining] = useState(effectiveWindow);
  const [locked, setLocked] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), WINDUP_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready || locked) return;
    let raf = 0;
    const startAt = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - startAt) / 1000;
      const left = Math.max(0, effectiveWindow - elapsed);
      setRemaining(left);
      if (left <= 0 && !doneRef.current) {
        doneRef.current = true;
        setLocked(true);
        onComplete(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, locked, effectiveWindow, onComplete]);

  const dive = (zoneId: number) => {
    if (!ready || doneRef.current || locked) return;
    doneRef.current = true;
    setLocked(true);
    window.setTimeout(() => onComplete(zoneId === targetZone), 200);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '6') {
        dive(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const target = ZONES[targetZone];
  const pct = Math.max(0, Math.min(100, (remaining / effectiveWindow) * 100));

  return (
    <div className="stack-md">
      <div className="minigame-stage" style={{ aspectRatio: '16 / 9' }}>
        <svg viewBox="0 0 100 56" width="100%" height="100%" role="img" aria-label="Goalkeeper incoming shot">
          <rect x="0" y="0" width="100" height="56" fill="#0d231a" />
          <rect x="8" y="6" width="84" height="44" fill="rgba(255,255,255,0.04)" stroke="#f1f5f9" strokeWidth="1.5" />
          {!ready ? (
            <text x="50" y="30" textAnchor="middle" fill="#fbbf24" fontSize="4.6" fontWeight="bold" fontFamily="monospace">
              Get Set — Striker Winding Up...
            </text>
          ) : (
            <>
              <circle
                cx={target.x}
                cy={target.y}
                r={3.5 + (1 - pct / 100) * 3.5}
                fill="#fbbf24"
                stroke="#dc2626"
                strokeWidth="1.2"
              />
              <text x={target.x} y={target.y + 1.5} textAnchor="middle" fill="#0c1014" fontSize="3.4" fontWeight="bold" fontFamily="monospace">
                !
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="meter-row">
        <div className="meter-header">
          <span className="section-label">
            {ready ? 'React fast! Tap or press [1–6]' : 'Read the hips — shot coming...'}
          </span>
          <span className="mono">{remaining.toFixed(2)}s</span>
        </div>
        <div className="meter-track">
          <div className="meter-fill meter-amber" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="minigame-zones" role="group" aria-label="Dive zone">
        {ZONES.map((z) => (
          <button
            key={z.id}
            id={`mg-gk-zone-${z.id}`}
            type="button"
            className="minigame-zone-btn"
            onClick={() => dive(z.id)}
            disabled={!ready || locked}
          >
            <span>{z.label}</span>
            <span className="section-label">[{z.key}]</span>
          </button>
        ))}
      </div>
    </div>
  );
}
