import { Check, Lock, Star } from 'lucide-react';
import { soundFX } from '../../game/audio';

interface LevelButtonProps {
  level: number;
  title: string;
  highestUnlocked: number;
  currentLevel: number;
  starsEarned: number;
  onSelect: (level: number) => void;
}

export function LevelButton({
  level,
  title,
  highestUnlocked,
  currentLevel,
  starsEarned,
  onSelect,
}: LevelButtonProps) {
  const isLocked = level > highestUnlocked;
  const isCompleted = level < highestUnlocked || starsEarned > 0;
  const isCurrent = level === currentLevel;

  return (
    <button
      type="button"
      disabled={isLocked}
      title={isLocked ? `Level ${level} (Locked)` : `Level ${level}: ${title}`}
      onClick={() => {
        if (isLocked) return;
        soundFX.playButtonClick();
        onSelect(level);
      }}
      className={`relative flex flex-col items-center justify-center rounded-xl min-h-[54px] px-2 py-1.5 border transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
        isLocked
          ? 'bg-slate-800/75 border-slate-700/70 text-slate-500 cursor-not-allowed'
          : isCurrent
            ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-100 border-b-4 border-b-amber-700 text-slate-950 font-extrabold shadow-lg hover:-translate-y-0.5 cursor-pointer'
            : isCompleted
              ? 'bg-gradient-to-b from-emerald-500/90 to-emerald-700 border-emerald-300/60 border-b-4 border-b-emerald-950 text-white hover:-translate-y-0.5 cursor-pointer'
              : 'bg-gradient-to-b from-sky-500 to-sky-700 border-sky-300/60 border-b-4 border-b-sky-950 text-white hover:-translate-y-0.5 cursor-pointer'
      }`}
    >
      <div className="flex items-center gap-1 font-mono-num text-sm font-bold leading-none">
        <span>{level}</span>
        {isLocked && <Lock className="w-3 h-3 opacity-70" />}
        {!isLocked && isCompleted && !isCurrent && <Check className="w-3 h-3 text-emerald-100" />}
      </div>

      {!isLocked ? (
        <div className="mt-1 flex items-center gap-0.5" aria-label={`${starsEarned} of 3 stars`}>
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`w-2.5 h-2.5 ${
                idx <= starsEarned
                  ? isCurrent
                    ? 'fill-slate-950 text-slate-950'
                    : 'fill-amber-300 text-amber-300'
                  : isCurrent
                    ? 'text-amber-900/40'
                    : 'text-white/25'
              }`}
            />
          ))}
        </div>
      ) : (
        <span className="mt-1 text-[9px] font-medium opacity-65">Locked</span>
      )}
    </button>
  );
}
