import { useEffect, useRef, useState } from 'react';

interface FreeKickGameProps {
  windowSize: number;
  speed: number;
  onComplete: (succeeded: boolean) => void;
}

export function FreeKickGame({ windowSize, speed, onComplete }: FreeKickGameProps) {
  const [curl, setCurl] = useState<'left' | 'right'>('right');
  const [meter, setMeter] = useState(0);
  const [locked, setLocked] = useState(false);
  const valRef = useRef(0);
  const dirRef = useRef(1);
  const doneRef = useRef(false);

  const sweetStart = Math.max(0.28, 0.62 - windowSize / 2);
  const sweetEnd = Math.min(0.92, 0.62 + windowSize / 2);

  useEffect(() => {
    if (locked) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      valRef.current += dirRef.current * dt * 1.2 * speed;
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

  const kick = () => {
    if (doneRef.current || locked) return;
    doneRef.current = true;
    setLocked(true);
    const hit = valRef.current >= sweetStart && valRef.current <= sweetEnd;
    window.setTimeout(() => onComplete(hit), 240);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') setCurl('left');
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') setCurl('right');
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        kick();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="stack-md">
      <div className="minigame-stage" style={{ aspectRatio: '16 / 9' }}>
        <svg viewBox="0 0 100 56" width="100%" height="100%" role="img" aria-label="Free kick wall and goal">
          <rect x="0" y="0" width="100" height="56" fill="#0f291e" />
          <rect x="16" y="6" width="68" height="22" fill="rgba(255,255,255,0.05)" stroke="#f1f5f9" strokeWidth="1.4" />
          {/* Defensive wall */}
          {[36, 42, 48, 54].map((wx) => (
            <rect key={wx} x={wx} y="24" width="4.4" height="12" rx="1.2" fill="#e2e8f0" />
          ))}
          {/* Curved flight preview */}
          <path
            d={curl === 'right' ? 'M50 50 Q 74 34 69 13' : 'M50 50 Q 26 34 29 13'}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle cx={curl === 'right' ? 69 : 29} cy="13" r="3" fill="#34d399" />
          <circle cx="50" cy="50" r="2.2" fill="#ffffff" />
        </svg>
      </div>

      <div className="grid-2">
        <button
          id="mg-fk-left"
          type="button"
          className={`btn ${curl === 'left' ? 'btn-amber' : 'btn-secondary'}`}
          onClick={() => setCurl('left')}
          disabled={locked}
        >
          Curl Left [A / ←]
        </button>
        <button
          id="mg-fk-right"
          type="button"
          className={`btn ${curl === 'right' ? 'btn-amber' : 'btn-secondary'}`}
          onClick={() => setCurl('right')}
          disabled={locked}
        >
          Curl Right [D / →]
        </button>
      </div>

      <div className="stack-sm">
        <div className="row-between">
          <span className="section-label">Lift & bend window</span>
          <span className="section-label">Space / Tap to shoot</span>
        </div>
        <div style={{ position: 'relative', height: 22, borderRadius: 999, background: '#0a0f14', border: '1px solid var(--border-strong)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: `${sweetStart * 100}%`, width: `${(sweetEnd - sweetStart) * 100}%`, top: 0, bottom: 0, background: 'rgba(5,150,105,0.6)' }} />
          <div style={{ position: 'absolute', left: `calc(${meter * 100}% - 4px)`, width: 8, top: 0, bottom: 0, background: '#fbbf24' }} />
        </div>
        <button id="mg-fk-shoot" type="button" className="btn btn-primary btn-block" onClick={kick} disabled={locked}>
          Whip Free Kick
        </button>
      </div>
    </div>
  );
}
