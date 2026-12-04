import { useEffect, useState } from 'react';
import { Globe, Maximize2, Minimize2, Music, RotateCcw, Sliders, Volume2, VolumeX, X } from 'lucide-react';
import { soundFX } from '../../game/audio';
import { ControlPreference, GameSettings, MenuLanguage } from '../../game/types';
import { MenuCopy } from './i18n';

interface SettingsPanelProps {
  settings: GameSettings;
  copy: MenuCopy;
  onUpdateSettings: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const LANGUAGES: { code: MenuLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'pt', label: 'Português' },
];

export function SettingsPanel({
  settings,
  copy,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.documentElement.requestFullscreen);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = async () => {
    soundFX.playButtonClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside embedded iframe sandboxes
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div
        className="w-full max-w-lg rounded-3xl border-2 border-amber-300/40 bg-slate-900 text-white shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-sky-900 to-slate-900">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-amber-300" />
            <h2 id="settings-modal-title" className="font-display text-xl font-extrabold text-white">
              {copy.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onClose();
            }}
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200"
            aria-label={copy.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Music Volume & Toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-100">
                <Music className="w-4 h-4 text-sky-300" />
                <span>{copy.musicLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFX.playButtonClick();
                  onUpdateSettings({ ...settings, musicEnabled: !settings.musicEnabled });
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                  settings.musicEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {settings.musicEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                disabled={!settings.musicEnabled}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    musicVolume: Number(e.target.value) / 100,
                  })
                }
                className="flex-1 accent-amber-400 cursor-pointer"
              />
              <span className="w-11 text-right font-mono-num text-xs text-amber-300">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Sound Effects Volume & Toggle */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-100">
                {settings.sfxEnabled ? (
                  <Volume2 className="w-4 h-4 text-amber-300" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span>{copy.sfxLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ ...settings, sfxEnabled: !settings.sfxEnabled });
                  soundFX.playButtonClick();
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                  settings.sfxEnabled
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {settings.sfxEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                disabled={!settings.sfxEnabled}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    sfxVolume: Number(e.target.value) / 100,
                  })
                }
                className="flex-1 accent-emerald-400 cursor-pointer"
              />
              <span className="w-11 text-right font-mono-num text-xs text-emerald-300">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Language & Control Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-300" />
                {copy.languageLabel}
              </label>
              <select
                value={settings.language}
                onChange={(e) => {
                  soundFX.playButtonClick();
                  onUpdateSettings({ ...settings, language: e.target.value as MenuLanguage });
                }}
                className="w-full rounded-xl bg-slate-800 border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {copy.controlsLabel}
              </label>
              <select
                value={settings.controls}
                onChange={(e) => {
                  soundFX.playButtonClick();
                  onUpdateSettings({
                    ...settings,
                    controls: e.target.value as ControlPreference,
                  });
                }}
                className="w-full rounded-xl bg-slate-800 border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              >
                <option value="both">{copy.controlsBoth}</option>
                <option value="keyboard">{copy.controlsKeyboard}</option>
                <option value="touch">{copy.controlsTouch}</option>
              </select>
            </div>
          </div>

          {/* Fullscreen & Reset Save */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-sky-200 whitespace-nowrap"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    {copy.exitFullscreen}
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4" />
                    {copy.enterFullscreen}
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFX.playButtonClick();
                setConfirmReset(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-xs font-semibold text-rose-200 whitespace-nowrap ml-auto"
            >
              <RotateCcw className="w-4 h-4" />
              {copy.resetProgress}
            </button>
          </div>

          {confirmReset && (
            <div className="rounded-2xl bg-rose-950/90 border border-rose-500/50 p-4 space-y-3">
              <p className="font-display font-bold text-sm text-rose-100">{copy.resetConfirmTitle}</p>
              <p className="text-xs text-rose-200/90 leading-relaxed">{copy.resetConfirmBody}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  {copy.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playButtonClick();
                    setConfirmReset(false);
                    onResetProgress();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white"
                >
                  {copy.confirmReset}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3 border-t border-white/10 bg-slate-950/50 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onClose();
            }}
            className="px-6 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
}
