import { useEffect, useRef, useState } from 'react';

interface OneOnOneGameProps {
  windowSize: number;
  speed: number;
  onComplete: (succeeded: boolean) => void;
}

const LEAD_IN_MS = 850;

export function OneOnOneGame({ windowSize, speed, onComplete }: OneOnOneGameProps) {
  const [ready, setReady] = useState(false);
  const [keeperShift, setKeeperShift] = useState<'left' | 'right' | 'center'>('center');
  const [distance, setDistance] = useState(0); // 0 -> 1 approaching keeper
  const [locked, setLocked] = useState(false);
  const distRef = useRef(0);
  const doneRef = useRef(false);
  const shiftRef = useRef<'left' | 'right' | 'center'>('center');

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), LEAD_IN_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready || locked) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      distRef.current += dt * 0.42 * speed;
      if (distRef.current > 0.35 && shiftRef.current === 'center') {
        shiftRef.current = Math.round(now) % 2 === 0 ? 'left' : 'right';
        setKeeperShift(shiftRef.current);
      }
      if (distRef.current >= 1) {
        doneRef.current = true;
        setLocked(true);
        onComplete(false);
        return;
      }
      setDistance(distRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, locked, speed, onComplete]);

  const finish = (choice: 'left' | 'chip' | 'right') => {
    if (!ready || doneRef.current || locked) return;
    doneRef.current = true;
    setLocked(true);
    const timingGood = distRef.current >= 0.28 && distRef.current <= Math.min(0.95, 0.76 + windowSize * 0.4);
    const beatKeeper =
      choice === 'chip'
        ? distRef.current >= 0.42 && distRef.current <= 0.88
        : shiftRef.current !== 'center' && choice !== shiftRef.current && timingGood;
    window.setTimeout(() => onComplete(beatKeeper), 220);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') finish('left');
      else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') finish('chip');
      else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') finish('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const keeperX = keeperShift === 'left' ? 38 : keeperShift === 'right' ? 62 : 50;
  const keeperY = 18 + distance * 14;

  return (
    <div className="stack-md">
      <div className="minigame-stage" style={{ aspectRatio: '16 / 9' }}>
        <svg viewBox="0 0 100 56" width="100%" height="100%" role="img" aria-label="One-on-one vs goalkeeper">
          <rect x="0" y="0" width="100" height="56" fill="#102b1f" />
          <rect x="18" y="4" width="64" height="14" fill="rgba(255,255,255,0.06)" stroke="#f1f5f9" strokeWidth="1.4" />
          <circle cx={keeperX} cy={keeperY} r="4.5" fill="#f59e0b" stroke="#111" strokeWidth="1" />
          <circle cx="50" cy={50 - distance * 8} r="2.6" fill="#ffffff" />
          <text x="50" y="53" textAnchor="middle" fill="#b0bece" fontSize="3.4" fontFamily="monospace">
            {!ready
              ? 'Breaking Clear...'
              : keeperShift === 'center'
                ? 'Watch keeper lean...'
                : `Keeper commits ${keeperShift.toUpperCase()}!`}
          </text>
        </svg>
      </div>
      <div className="grid-3">
        <button id="mg-1v1-left" type="button" className="btn btn-primary" onClick={() => finish('left')} disabled={!ready || locked}>
          Slot Left [A/←]
        </button>
        <button id="mg-1v1-chip" type="button" className="btn btn-amber" onClick={() => finish('chip')} disabled={!ready || locked}>
          Chip Keeper [W/↑]
        </button>
        <button id="mg-1v1-right" type="button" className="btn btn-primary" onClick={() => finish('right')} disabled={!ready || locked}>
          Slot Right [D/→]
        </button>
      </div>
      <p className="section-label" style={{ textAlign: 'center' }}>
        Wait for the keeper to commit, then finish into the open side before he closes the ball down.
      </p>
    </div>
  );
}
