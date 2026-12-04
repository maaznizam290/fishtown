import { useState } from 'react';
import { Anchor, Compass } from 'lucide-react';
import { getLevelConfig } from '../../game/progression';
import { CampaignChapterDef, SaveState } from '../../game/types';
import { MenuCopy } from './i18n';
import { LevelButton } from './LevelButton';

const CHAPTER_ART: Record<CampaignChapterDef['artVariant'], string> = {
  harbor: '/src/assets/images/chapter_harbor_home_1796366685462.jpg',
  storm: '/src/assets/images/chapter_storm_seas_1796366685716.jpg',
  tidehaven: '/src/assets/images/chapter_tidehaven_fleet_1796366687312.jpg',
};

interface ChapterCardProps {
  chapter: CampaignChapterDef;
  save: SaveState;
  copy: MenuCopy;
  onSelectLevel: (level: number) => void;
}

export function ChapterCard({ chapter, save, copy, onSelectLevel }: ChapterCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const highestUnlocked = Math.max(save.level, save.highestLevelReached ?? save.level);

  const levels = Array.from(
    { length: chapter.endLevel - chapter.startLevel + 1 },
    (_, i) => chapter.startLevel + i,
  );

  let completedInChapter = 0;
  let chapterStars = 0;
  for (const lvl of levels) {
    const stars = save.levelStars?.[lvl] ?? (lvl < highestUnlocked ? 3 : 0);
    if (lvl < highestUnlocked || stars > 0) completedInChapter++;
    chapterStars += stars;
  }
  const completionPct = Math.round((completedInChapter / levels.length) * 100);
  const chapterLocked = chapter.startLevel > highestUnlocked;

  return (
    <section
      className={`rounded-3xl border overflow-hidden shadow-xl transition-opacity ${
        chapterLocked
          ? 'bg-slate-900/80 border-white/10 opacity-80'
          : 'bg-slate-900/95 border-amber-300/30'
      }`}
    >
      <div className="relative h-36 sm:h-40 overflow-hidden bg-gradient-to-r from-sky-900 to-slate-900">
        {!imgFailed ? (
          <img
            src={CHAPTER_ART[chapter.artVariant]}
            alt={chapter.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-800 via-cyan-900 to-slate-900">
            <Compass className="w-12 h-12 text-sky-300/60" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Anchor className="w-3.5 h-3.5 shrink-0" />
              <span>
                {copy.chapterLabel} {chapter.id}
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="font-mono-num text-sky-200">
                {copy.levelLabel} {chapter.startLevel}–{chapter.endLevel}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-white truncate mt-0.5">
              {chapter.title}
            </h3>
            <p className="text-xs text-slate-300 truncate">{chapter.subtitle}</p>
          </div>

          <div className="text-right shrink-0">
            <div className="font-mono-num text-base font-extrabold text-emerald-400">
              {completionPct}%
            </div>
            <div className="text-[11px] font-mono-num text-amber-200">
              {chapterStars}/30 ★ · {copy.completedWord}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 grid grid-cols-5 gap-2.5">
        {levels.map((lvl) => {
          const lvlCfg = getLevelConfig(lvl);
          const stars = save.levelStars?.[lvl] ?? (lvl < highestUnlocked ? 3 : 0);
          return (
            <LevelButton
              key={lvl}
              level={lvl}
              title={lvlCfg.activityTitle}
              highestUnlocked={highestUnlocked}
              currentLevel={save.level}
              starsEarned={stars}
              onSelect={onSelectLevel}
            />
          );
        })}
      </div>
    </section>
  );
}
