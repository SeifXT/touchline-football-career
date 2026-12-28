import { useEffect, useRef, useState } from 'react';

interface TimingBarGameProps {
  idPrefix: string;
  actionLabel: string;
  instruction: string;
  windowSize: number;
  speed: number;
  sweetCenter: number;
  mode: 'tackle' | 'header' | 'pass';
  onComplete: (succeeded: boolean) => void;
}

type HeaderAim = 'near' | 'downward' | 'far';

export function TimingBarGame({
  idPrefix,
  actionLabel,
  instruction,
  windowSize,
  speed,
  sweetCenter,
  mode,
  onComplete,
}: TimingBarGameProps) {
  const [progress, setProgress] = useState(0);
  const [locked, setLocked] = useState(false);
  const [headerAim, setHeaderAim] = useState<HeaderAim>('downward');
  const valRef = useRef(0);
  const dirRef = useRef(1);
  const doneRef = useRef(false);

  const effectiveWindow =
    mode === 'header'
      ? headerAim === 'downward'
        ? Math.min(0.48, windowSize + 0.04)
        : headerAim === 'far'
          ? Math.min(0.48, windowSize + 0.02)
          : windowSize
      : windowSize;

  const start = Math.max(0.14, sweetCenter - effectiveWindow / 2);
  const end = Math.min(0.92, sweetCenter + effectiveWindow / 2);

  useEffect(() => {
    if (locked) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      valRef.current += dirRef.current * dt * 1.05 * speed;
      if (valRef.current >= 1) {
        valRef.current = 1;
        dirRef.current = -1;
      } else if (valRef.current <= 0) {
        valRef.current = 0;
        dirRef.current = 1;
      }
      setProgress(valRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [locked, speed]);

  const trigger = () => {
    if (doneRef.current || locked) return;
    doneRef.current = true;
    setLocked(true);
    const ok = valRef.current >= start && valRef.current <= end;
    window.setTimeout(() => onComplete(ok), 220);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (mode === 'header') {
        if (k === 'a' || e.key === 'ArrowLeft') setHeaderAim('near');
        else if (k === 's' || e.key === 'ArrowDown') setHeaderAim('downward');
        else if (k === 'd' || e.key === 'ArrowRight') setHeaderAim('far');
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        trigger();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const actorX = 12 + progress * 76;

  return (
    <div className="stack-md">
      <div className="minigame-stage" style={{ aspectRatio: '16 / 8' }}>
        <svg viewBox="0 0 100 50" width="100%" height="100%" role="img" aria-label={actionLabel}>
          <rect x="0" y="0" width="100" height="50" fill="#10291e" />
          <line x1="8" y1="25" x2="92" y2="25" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 2" strokeWidth="0.8" />
          <rect
            x={12 + start * 76}
            y="8"
            width={(end - start) * 76}
            height="34"
            rx="2"
            fill="rgba(5,150,105,0.38)"
            stroke="#34d399"
            strokeWidth="0.9"
          />
          {mode === 'tackle' && (
            <>
              <circle cx={actorX} cy="25" r="4" fill="#ef4444" />
              <circle cx={12 + sweetCenter * 76} cy="34" r="3.6" fill="#34d399" />
            </>
          )}
          {mode === 'header' && (
            <>
              <path d="M12 40 Q 50 2 88 40" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
              <circle cx={actorX} cy={40 - Math.sin(progress * Math.PI) * 30} r="3.2" fill="#fbbf24" />
              <line
                x1="50"
                y1="14"
                x2={headerAim === 'near' ? 28 : headerAim === 'far' ? 72 : 50}
                y2={headerAim === 'downward' ? 38 : 10}
                stroke="#34d399"
                strokeWidth="1.2"
                strokeDasharray="2 1.5"
              />
            </>
          )}
          {mode === 'pass' && (
            <>
              <line x1={12 + end * 76} y1="6" x2={12 + end * 76} y2="44" stroke="#f87171" strokeWidth="1" strokeDasharray="2 1" />
              <circle cx={actorX} cy="20" r="3.6" fill="#38bdf8" />
              <circle cx="12" cy="34" r="2.8" fill="#ffffff" />
            </>
          )}
        </svg>
      </div>

      {mode === 'header' && (
        <div className="grid-3" role="group" aria-label="Header aim direction">
          <button
            id="mg-header-near"
            type="button"
            className={`btn btn-sm ${headerAim === 'near' ? 'btn-amber' : 'btn-secondary'}`}
            onClick={() => setHeaderAim('near')}
            disabled={locked}
          >
            Near Post [A/←]
          </button>
          <button
            id="mg-header-down"
            type="button"
            className={`btn btn-sm ${headerAim === 'downward' ? 'btn-amber' : 'btn-secondary'}`}
            onClick={() => setHeaderAim('downward')}
            disabled={locked}
          >
            Downward [S/↓]
          </button>
          <button
            id="mg-header-far"
            type="button"
            className={`btn btn-sm ${headerAim === 'far' ? 'btn-amber' : 'btn-secondary'}`}
            onClick={() => setHeaderAim('far')}
            disabled={locked}
          >
            Far Post [D/→]
          </button>
        </div>
      )}

      <div className="stack-sm">
        <div className="row-between">
          <span className="section-label">{instruction}</span>
          <span className="section-label">Space / Tap</span>
        </div>
        <div style={{ position: 'relative', height: 22, borderRadius: 999, background: '#0a0f14', border: '1px solid var(--border-strong)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: `${start * 100}%`, width: `${(end - start) * 100}%`, top: 0, bottom: 0, background: 'rgba(5,150,105,0.65)' }} />
          <div style={{ position: 'absolute', left: `calc(${progress * 100}% - 4px)`, width: 8, top: 0, bottom: 0, background: '#fbbf24' }} />
        </div>
        <button id={`mg-${idPrefix}-btn`} type="button" className="btn btn-primary btn-block" onClick={trigger} disabled={locked}>
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
