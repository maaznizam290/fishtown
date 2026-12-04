import React from 'react';
import { Award, ArrowRight, Star } from 'lucide-react';
import { getLevelConfig } from '../game/progression';

interface LevelSuccessModalProps {
  completedLevel: number;
  onContinue: () => void;
}

const CONFETTI_COLORS = ['#facc15', '#38bdf8', '#34d399', '#f97316', '#f43f5e'];

export const LevelSuccessModal: React.FC<LevelSuccessModalProps> = ({
  completedLevel,
  onContinue,
}) => {
  const cfg = getLevelConfig(completedLevel);
  const isFinalLevel = completedLevel === 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-complete-heading"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-white text-slate-900 border-2 border-amber-400 shadow-2xl overflow-hidden">
        {/* Confetti Particles */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 overflow-hidden">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="confetti-piece absolute top-0 w-2.5 h-2.5 rounded-sm"
              style={{
                left: `${5 + (i * 5.3) % 90}%`,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 6) * 0.25}s`,
              }}
            />
          ))}
        </div>

        {/* Celebratory Banner */}
        <div className="relative bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 px-6 pt-8 pb-6 text-center text-slate-950">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Star className="w-7 h-7 fill-white text-white drop-shadow" />
            <Star className="w-10 h-10 fill-white text-white drop-shadow -mt-2" />
            <Star className="w-7 h-7 fill-white text-white drop-shadow" />
          </div>
          <h2
            id="level-complete-heading"
            className="font-display text-2xl sm:text-3xl font-extrabold leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Congratulations Level {completedLevel} Is Completed
          </h2>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-950/80 mt-2">
            {cfg.era}
          </p>
        </div>

        {/* Rewards Summary */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <div className="text-xs font-medium text-emerald-800">Cash Bonus</div>
              <div className="font-display text-2xl font-bold text-emerald-700 font-mono-num mt-0.5">
                +${cfg.rewardCash.toLocaleString()}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-center">
              <div className="text-xs font-medium text-sky-800">Tycoon XP</div>
              <div className="font-display text-2xl font-bold text-sky-700 font-mono-num mt-0.5">
                +{cfg.rewardXp.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
            <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-amber-900">Next Level Progression</div>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{cfg.unlockSummary}</p>
              {!isFinalLevel && (
                <p className="text-[11px] font-semibold text-amber-900 mt-1.5">
                  Lv.{completedLevel + 1} Activity: {cfg.nextActivityPreview}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={onContinue}
            className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-98"
          >
            <span>
              {isFinalLevel
                ? 'You Beat All 100 Levels! Play Endless Mode'
                : `Continue to Level ${completedLevel + 1}`}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
