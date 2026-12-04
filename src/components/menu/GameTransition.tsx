import { Anchor, Compass, Home, Sparkles } from 'lucide-react';
import { soundFX } from '../../game/audio';
import { MenuCopy } from './i18n';
import { MenuButton } from './MenuButton';

interface FirstTimeIntroModalProps {
  copy: MenuCopy;
  onBegin: () => void;
  onCancel: () => void;
}

export function FirstTimeIntroModal({ copy, onBegin, onCancel }: FirstTimeIntroModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div
        className="w-full max-w-xl rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-sky-950 to-slate-900 text-white shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-modal-title"
      >
        <div className="px-6 py-5 border-b border-white/10 bg-gradient-to-r from-sky-800/80 to-cyan-900/80 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
            <Anchor className="w-6 h-6" />
          </div>
          <div>
            <h2 id="intro-modal-title" className="font-display text-xl sm:text-2xl font-extrabold text-amber-200">
              {copy.introTitle}
            </h2>
            <p className="text-xs text-sky-200 font-semibold">{copy.loadingTagline}</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Home className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-200 leading-relaxed">{copy.introHome}</p>
          </div>

          <div className="flex items-start gap-3">
            <Compass className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-200 leading-relaxed">{copy.introMission}</p>
          </div>

          <div className="rounded-2xl bg-emerald-950/70 border border-emerald-400/40 p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
            <p className="text-sm font-semibold text-emerald-100 leading-relaxed">
              &ldquo;{copy.introObjective}&rdquo;
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 bg-slate-950/50 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onCancel();
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-200"
          >
            {copy.cancel}
          </button>
          <MenuButton label={copy.startAdventure} variant="play" onClick={onBegin} />
        </div>
      </div>
    </div>
  );
}

interface NewGameConfirmModalProps {
  copy: MenuCopy;
  onConfirm: () => void;
  onCancel: () => void;
}

export function NewGameConfirmModal({ copy, onConfirm, onCancel }: NewGameConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div
        className="w-full max-w-md rounded-3xl border-2 border-rose-400/50 bg-slate-900 text-white p-6 space-y-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <h2 className="font-display text-xl font-extrabold text-amber-200">{copy.newGameConfirmTitle}</h2>
        <p className="text-sm text-slate-300 leading-relaxed">{copy.newGameConfirmBody}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onCancel();
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-slate-200"
          >
            {copy.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onConfirm();
            }}
            className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-sm font-bold text-white"
          >
            {copy.startFresh}
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameTransitionProps {
  visible: boolean;
  label?: string;
}

export function GameTransition({ visible, label }: GameTransitionProps) {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-sky-950/95 text-white transition-opacity duration-200">
      <Anchor className="w-10 h-10 text-amber-300 animate-bounce" />
      <p className="mt-3 font-display text-lg font-extrabold tracking-wide text-sky-100">
        {label || 'Setting Sail into Fish Town...'}
      </p>
    </div>
  );
}
