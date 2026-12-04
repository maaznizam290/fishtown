import { useState } from 'react';
import { Coins, Compass, Pencil, User } from 'lucide-react';
import { getChapterForLevel } from '../../game/progression';
import { SaveState } from '../../game/types';
import { MenuCopy } from './i18n';

interface PlayerProfileProps {
  save: SaveState;
  copy: MenuCopy;
  onRenamePlayer: (name: string) => void;
}

export function PlayerProfile({ save, copy, onRenamePlayer }: PlayerProfileProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(save.playerName ?? 'Guest Fisher');

  const chapter = getChapterForLevel(save.level);
  const xpGoalForLevel = Math.max(100, save.level * 120);
  const xpInBar = save.xp % xpGoalForLevel;
  const xpPct = Math.min(100, Math.round((xpInBar / xpGoalForLevel) * 100));

  const commitName = () => {
    const cleaned = draft.trim().slice(0, 20) || 'Guest Fisher';
    onRenamePlayer(cleaned);
    setDraft(cleaned);
    setEditing(false);
  };

  return (
    <div
      className="rounded-2xl border border-white/20 px-4 py-2.5 text-white shadow-xl min-w-[235px] max-w-xs"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-500/25 border border-sky-300/40 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-sky-200" />
          </div>
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitName();
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitName}
                autoFocus
                maxLength={20}
                className="w-28 rounded bg-slate-800 border border-amber-400 px-1.5 py-0.5 text-xs font-semibold text-white focus:outline-none"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(save.playerName ?? 'Guest Fisher');
                setEditing(true);
              }}
              className="flex items-center gap-1.5 text-left group min-w-0"
              title="Rename Fisher Profile"
            >
              <span className="font-display font-bold text-sm text-amber-200 truncate">
                {save.playerName || 'Guest Fisher'}
              </span>
              <Pencil className="w-3 h-3 text-slate-400 group-hover:text-amber-300 shrink-0" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 text-emerald-400 font-mono-num text-xs font-bold shrink-0">
          <Coins className="w-3.5 h-3.5" />
          <span>${save.cash.toLocaleString()}</span>
        </div>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-300 font-mono-num">
        <span>
          {copy.levelLabel} {save.level}
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="inline-flex items-center gap-1 text-sky-200 truncate font-sans font-medium">
          <Compass className="w-3 h-3 shrink-0 text-amber-300" />
          {copy.chapterLabel} {chapter.id}: {chapter.title}
        </span>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <span className="text-[10px] font-mono-num text-amber-300 shrink-0">{copy.xpLabel}</span>
        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all"
            style={{ width: `${Math.max(8, xpPct)}%` }}
          />
        </div>
        <span className="text-[10px] font-mono-num text-slate-300 shrink-0">
          {save.xp.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
