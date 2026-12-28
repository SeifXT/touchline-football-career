import type { MiniGameType } from '../../engine/types';
import { PenaltyGame } from './PenaltyGame';
import { FreeKickGame } from './FreeKickGame';
import { OneOnOneGame } from './OneOnOneGame';
import { TimingBarGame } from './TimingBarGame';
import { GoalkeeperSaveGame } from './GoalkeeperSaveGame';

interface MiniGameHostProps {
  miniGame: MiniGameType;
  params: {
    windowSize: number;
    speed: number;
    reactionSeconds: number;
    tremor: number;
  };
  onComplete: (succeeded: boolean) => void;
  onAutoResolve: () => void;
}

export function MiniGameHost({ miniGame, params, onComplete, onAutoResolve }: MiniGameHostProps) {
  return (
    <div className="panel" style={{ gap: 'var(--space-4)' }}>
      {miniGame === 'penalty' && (
        <PenaltyGame
          windowSize={params.windowSize}
          speed={params.speed}
          tremor={params.tremor}
          onComplete={onComplete}
        />
      )}
      {miniGame === 'free_kick' && (
        <FreeKickGame windowSize={params.windowSize} speed={params.speed} onComplete={onComplete} />
      )}
      {miniGame === 'one_on_one' && (
        <OneOnOneGame windowSize={params.windowSize} speed={params.speed} onComplete={onComplete} />
      )}
      {miniGame === 'tackle_timing' && (
        <TimingBarGame
          idPrefix="tackle"
          mode="tackle"
          actionLabel="Commit Tackle"
          instruction="Snap in inside the clean-ball green zone"
          windowSize={params.windowSize}
          speed={params.speed}
          sweetCenter={0.62}
          onComplete={onComplete}
        />
      )}
      {miniGame === 'header' && (
        <TimingBarGame
          idPrefix="header"
          mode="header"
          actionLabel="Jump & Head"
          instruction="Meet the cross at the apex zone"
          windowSize={params.windowSize}
          speed={params.speed}
          sweetCenter={0.5}
          onComplete={onComplete}
        />
      )}
      {miniGame === 'pass_timing' && (
        <TimingBarGame
          idPrefix="pass"
          mode="pass"
          actionLabel="Release Through Ball"
          instruction="Slide the pass while the runner is onside"
          windowSize={params.windowSize}
          speed={params.speed}
          sweetCenter={0.58}
          onComplete={onComplete}
        />
      )}
      {miniGame === 'goalkeeper_save' && (
        <GoalkeeperSaveGame
          reactionSeconds={params.reactionSeconds}
          seedHint={Math.round(params.speed * 1000 + params.reactionSeconds * 100 + params.tremor * 37)}
          onComplete={onComplete}
        />
      )}

      <hr className="divider" />
      <div className="row-between">
        <span className="section-label">Difficulty scaled by attributes, fitness, morale & pressure</span>
        <button
          id="btn-minigame-autoresolve"
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onAutoResolve}
        >
          Auto-Resolve
        </button>
      </div>
    </div>
  );
}
