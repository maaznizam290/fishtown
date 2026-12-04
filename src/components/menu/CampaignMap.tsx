import { ArrowLeft, Compass, Star } from 'lucide-react';
import { CHAPTER_DEFS } from '../../game/progression';
import { soundFX } from '../../game/audio';
import { SaveState } from '../../game/types';
import { ChapterCard } from './ChapterCard';
import { MenuCopy } from './i18n';

interface CampaignMapProps {
  save: SaveState;
  copy: MenuCopy;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
}

export function CampaignMap({ save, copy, onSelectLevel, onBack }: CampaignMapProps) {
  const highestUnlocked = Math.max(save.level, save.highestLevelReached ?? save.level);

  let totalStars = 0;
  for (let lvl = 1; lvl <= 100; lvl++) {
    totalStars += save.levelStars?.[lvl] ?? (lvl < highestUnlocked ? 3 : 0);
  }
  const completedLevels = Math.min(100, Math.max(0, highestUnlocked - 1));

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-gradient-to-b from-sky-950 via-slate-900 to-slate-950 text-white">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-4 border-b border-white/10 bg-slate-950/75">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onBack();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs sm:text-sm font-bold text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            {copy.backToMenu}
          </button>

          <div>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-amber-300 flex items-center gap-2">
              <Compass className="w-5 h-5 text-sky-300 shrink-0" />
              <span>{copy.campaignTitle}</span>
            </h2>
            <p className="text-xs text-slate-300 hidden sm:block">{copy.campaignSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono-num text-xs sm:text-sm">
          <span className="text-sky-200 font-bold">
            {completedLevels}/100 {copy.completedWord}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
            <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
            {totalStars}/300
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
          {CHAPTER_DEFS.map((chapter) => (
            <ChapterCard
              key={chapter.id}
              chapter={chapter}
              save={save}
              copy={copy}
              onSelectLevel={onSelectLevel}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
