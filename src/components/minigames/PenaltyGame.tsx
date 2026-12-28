import { useEffect, useRef, useState } from 'react';

interface PenaltyGameProps {
  windowSize: number;
  speed: number;
  tremor: number;
  onComplete: (succeeded: boolean) => void;
}

const ZONES = [
  { id: 0, label: 'Top Left', key: '1', x: 16, y: 28 },
  { id: 1, label: 'Top Centre', key: '2', x: 50, y: 26 },
  { id: 2, label: 'Top Right', key: '3', x: 84, y: 28 },
  { id: 3, label: 'Low Left', key: '4', x: 16, y: 74 },
  { id: 4, label: 'Low Centre', key: '5', x: 50, y: 76 },
  { id: 5, label: 'Low Right', key: '6', x: 84, y: 74 },
];

export function PenaltyGame({ windowSize, speed, tremor, onComplete }: PenaltyGameProps) {
  const [selectedZone, setSelectedZone] = useState<number>(2);
  const [meter, setMeter] = useState(0);
  const [locked, setLocked] = useState(false);
  const dirRef = useRef(1);
  const valRef = useRef(0);
  const doneRef = useRef(false);

  const sweetStart = Math.max(0.18, 0.5 - windowSize / 2);
  const sweetEnd = Math.min(0.88, 0.5 + windowSize / 2);

  useEffect(() => {
    if (locked) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      valRef.current += dirRef.current * dt * 1.15 * speed;
      if (valRef.current >= 1) {
        valRef.current = 1;
        dirRef.current = -1;
      } else if (valRef.current <= 0) {
        valRef.current = 0;
        dirRef.current = 1;
      }
      setMeter(valRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [locked, speed]);

  const strike = () => {
    if (doneRef.current || locked) return;
    doneRef.current = true;
    setLocked(true);
    const inSweet = valRef.current >= sweetStart && valRef.current <= sweetEnd;
    const cornerBonus = selectedZone === 0 || selectedZone === 2 || selectedZone === 3 || selectedZone === 5;
    const keeperBeat = cornerBonus ? inSweet : inSweet && Math.abs(valRef.current - 0.5) <= windowSize * 0.35;
    // Small tremor chance if wildly under pressure
    const luckyEdge = tremor < 0.45 && Math.abs(valRef.current - (sweetStart + sweetEnd) / 2) <= windowSize * 0.55;
    window.setTimeout(() => onComplete(Boolean(keeperBeat || luckyEdge)), 260);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '6') {
        setSelectedZone(Number(e.key) - 1);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        strike();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const target = ZONES[selectedZone];

  return (
    <div className="stack-md">
      <div className="minigame-stage" style={{ aspectRatio: '16 / 9', background: '#113022' }}>
        <svg viewBox="0 0 100 56" width="100%" height="100%" role="img" aria-label="Penalty goal target">
          <rect x="0" y="0" width="100" height="56" fill="#0f291e" />
          <rect x="0" y="42" width="100" height="14" fill="#17452f" />
          {/* Goal net */}
          <rect x="10" y="6" width="80" height="36" fill="rgba(255,255,255,0.05)" stroke="#f1f5f9" strokeWidth="1.6" />
          {/* Crossbar/posts grid */}
          {[22, 34, 46, 58, 70, 82].map((gx) => (
            <line key={gx} x1={gx} y1="6" x2={gx} y2="42" stroke="rgba(255,255,255,0.12)" strokeWidth="0.4" />
          ))}
          {[14, 22, 30, 38].map((gy) => (
            <line key={gy} x1="10" y1={gy} x2="90" y2={gy} stroke="rgba(255,255,255,0.12)" strokeWidth="0.4" />
          ))}
          {/* Goalkeeper silhouette */}
          <rect x="46" y="21" width="8" height="18" rx="2" fill="#f59e0b" />
          <circle cx="50" cy="17" r="3.2" fill="#fde68a" />
          {/* Target reticle */}
          <circle
            cx={target.x}
            cy={target.y * 0.48 + 4}
            r="4.6"
            fill="rgba(5,150,105,0.35)"
            stroke="#34d399"
            strokeWidth="1.2"
          />
          <circle cx={target.x} cy={target.y * 0.48 + 4} r="1.4" fill="#fbbf24" />
        </svg>
      </div>

      <div className="minigame-zones" role="group" aria-label="Choose penalty corner">
        {ZONES.map((z) => (
          <button
            key={z.id}
            id={`mg-pen-zone-${z.id}`}
            type="button"
            className="minigame-zone-btn"
            style={{
              borderColor: selectedZone === z.id ? 'var(--emerald-text)' : undefined,
              background: selectedZone === z.id ? 'var(--emerald-tint)' : undefined,
            }}
            onClick={() => setSelectedZone(z.id)}
            disabled={locked}
          >
            <span>{z.label}</span>
            <span className="section-label">[{z.key}]</span>
          </button>
        ))}
      </div>

      <div className="stack-sm">
        <div className="row-between">
          <span className="section-label">Strike timing meter</span>
          <span className="section-label">Keys 1–6 · Space/Tap Strike</span>
        </div>
        <div
          style={{
            position: 'relative',
            height: 22,
            borderRadius: 999,
            background: '#0a0f14',
            border: '1px solid var(--border-strong)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: `${sweetStart * 100}%`,
              width: `${(sweetEnd - sweetStart) * 100}%`,
              top: 0,
              bottom: 0,
              background: 'rgba(5, 150, 105, 0.55)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: `calc(${meter * 100}% - 4px)`,
              width: 8,
              top: 0,
              bottom: 0,
              background: '#fbbf24',
            }}
          />
        </div>
        <button
          id="mg-pen-strike"
          type="button"
          className="btn btn-primary btn-block"
          onClick={strike}
          disabled={locked}
        >
          Strike Penalty
        </button>
      </div>
    </div>
  );
}
