import { useState } from 'react';
import { Compass, Map as MapIcon, Play, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import { soundFX } from '../../game/audio';
import { getChapterForLevel, hasSavedCampaignProgress } from '../../game/progression';
import { GameSettings, SaveState } from '../../game/types';
import { GameLogo } from './GameLogo';
import { MenuCopy } from './i18n';
import { MenuButton } from './MenuButton';
import { PlayerProfile } from './PlayerProfile';

const BACKDROP_ASSET_PATH = '/src/assets/images/fish_town_harbor_backdrop_1796366683980.jpg';

interface MainMenuProps {
  save: SaveState;
  settings: GameSettings;
  copy: MenuCopy;
  onPlay: () => void;
  onContinue: () => void;
  onRequestNewGame: () => void;
  onOpenCampaignMap: () => void;
  onOpenSettings: () => void;
  onToggleAudioQuick: () => void;
  onRenamePlayer: (name: string) => void;
}

export function MainMenu({
  save,
  settings,
  copy,
  onPlay,
  onContinue,
  onRequestNewGame,
  onOpenCampaignMap,
  onOpenSettings,
  onToggleAudioQuick,
  onRenamePlayer,
}: MainMenuProps) {
  const [backdropError, setBackdropError] = useState(false);

  const hasSave = hasSavedCampaignProgress(save);
  const currentChapter = getChapterForLevel(save.level);
  const audioOn = settings.musicEnabled || settings.sfxEnabled;

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-sky-400 via-sky-500 to-cyan-700 select-none"
      onPointerDown={() => soundFX.startAmbientMusic()}
    >
      {/* Animated Illustrated Coastal Harbor Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {!backdropError && (
          <img
            src={BACKDROP_ASSET_PATH}
            alt="Fish Town Coastal Village"
            referrerPolicy="no-referrer"
            onError={() => setBackdropError(true)}
            className="w-full h-full object-cover object-center scale-[1.16]"
          />
        )}

        {/* Warm Sun & Soft Contrast Vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-sky-950/35 via-transparent to-slate-950/75"
        />

        {/* Animated Drifting Clouds */}
        <div className="ft-cloud-slow absolute top-10 left-0 w-44 h-12 opacity-75">
          <svg viewBox="0 0 180 50" className="w-full h-full fill-white/85">
            <circle cx="45" cy="30" r="18" />
            <circle cx="78" cy="22" r="22" />
            <circle cx="115" cy="28" r="18" />
            <rect x="42" y="28" width="76" height="18" rx="9" />
          </svg>
        </div>
        <div
          className="ft-cloud-med absolute top-24 left-0 w-36 h-10 opacity-65"
          style={{ animationDelay: '-14s' }}
        >
          <svg viewBox="0 0 160 44" className="w-full h-full fill-white/80">
            <circle cx="40" cy="26" r="15" />
            <circle cx="70" cy="20" r="19" />
            <circle cx="104" cy="25" r="15" />
            <rect x="38" y="24" width="68" height="16" rx="8" />
          </svg>
        </div>

        {/* Flying Seagulls */}
        <div className="ft-seagull absolute top-20 left-0 w-10 h-5">
          <svg viewBox="0 0 48 20" className="w-full h-full stroke-slate-900/75 fill-none stroke-[2.5]">
            <path d="M4 14 Q14 2 24 12 Q34 2 44 14" strokeLinecap="round" />
          </svg>
        </div>
        <div
          className="ft-seagull absolute top-32 left-0 w-8 h-4"
          style={{ animationDelay: '-9s' }}
        >
          <svg viewBox="0 0 48 20" className="w-full h-full stroke-slate-900/65 fill-none stroke-[2.4]">
            <path d="M4 14 Q14 3 24 12 Q34 3 44 14" strokeLinecap="round" />
          </svg>
        </div>

        {/* Rotating Lighthouse Light Beam & Harbor Flags */}
        <div className="hidden md:block absolute top-[23%] right-[31%] w-64 h-16">
          <div className="ft-lighthouse-beam w-full h-full bg-gradient-to-r from-amber-200/70 via-amber-100/20 to-transparent rounded-r-full" />
        </div>
        <div className="hidden sm:flex absolute bottom-[36%] left-[21%] items-center gap-8">
          <div className="w-1 h-8 bg-amber-950 relative">
            <div className="ft-flag-wave absolute top-0 left-1 w-6 h-3.5 bg-rose-500 rounded-r-sm shadow" />
          </div>
          <div className="w-1 h-8 bg-amber-950 relative">
            <div className="ft-flag-wave absolute top-0 left-1 w-6 h-3.5 bg-amber-400 rounded-r-sm shadow" />
          </div>
        </div>

        {/* Leaping Fish in Harbor Bay */}
        <div className="ft-fish-jump absolute bottom-[27%] right-[24%] w-12 h-10">
          <svg viewBox="0 0 64 42" className="w-full h-full">
            <ellipse cx="34" cy="21" rx="18" ry="10" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.5" />
            <polygon points="16,21 4,11 4,31" fill="#0284c7" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="43" cy="18" r="2.2" fill="#0f172a" />
          </svg>
        </div>

        {/* Bobbing Foreground Fishing Boat */}
        <div className="ft-boat-bob absolute bottom-[20%] right-[12%] sm:right-[16%] w-28 sm:w-36 h-24">
          <svg viewBox="0 0 140 96" className="w-full h-full drop-shadow-xl">
            <path d="M16 62 L124 62 L108 82 L28 82 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="3" />
            <rect x="44" y="40" width="34" height="22" rx="4" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.5" />
            <rect x="52" y="46" width="16" height="10" rx="2" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
            <line x1="86" y1="62" x2="86" y2="18" stroke="#78350f" strokeWidth="3.5" />
            <polygon points="88,20 116,32 88,42" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
          </svg>
        </div>

        {/* Continuous Rolling Ocean Wave Crest Overlay */}
        <div className="ft-wave-slide absolute inset-x-[-36px] bottom-0 h-28 opacity-85">
          <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0,45 C150,15 300,75 450,45 C600,15 750,75 900,45 C1050,15 1140,60 1200,40 L1200,120 L0,120 Z"
              fill="rgba(8, 145, 178, 0.55)"
            />
            <path
              d="M0,68 C180,40 340,95 520,66 C700,36 860,92 1040,64 C1120,52 1170,70 1200,66 L1200,120 L0,120 Z"
              fill="rgba(15, 23, 42, 0.65)"
            />
          </svg>
        </div>
      </div>

      {/* Top Bar: Fish Town Logo + Profile + Quick Shortcuts */}
      <header className="relative z-10 flex flex-wrap items-start justify-between gap-3 p-4 sm:px-8 sm:pt-6">
        <div className="flex flex-col items-start gap-2">
          <GameLogo variant="header" />
          <p className="text-xs font-display font-extrabold tracking-[0.22em] text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] px-1">
            {copy.loadingTagline}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-3">
          <PlayerProfile save={save} copy={copy} onRenamePlayer={onRenamePlayer} />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onToggleAudioQuick();
                soundFX.playButtonClick();
              }}
              aria-label={audioOn ? 'Mute Audio' : 'Enable Audio'}
              className="w-11 h-11 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-amber-300 flex items-center justify-center shadow-lg"
            >
              {audioOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
            </button>
            <button
              type="button"
              onClick={() => {
                soundFX.playButtonClick();
                onOpenSettings();
              }}
              aria-label={copy.settings}
              className="w-11 h-11 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/20 text-sky-200 flex items-center justify-center shadow-lg"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Center Scenic Window (kept open so animated village, boats & ocean shine) */}
      <div className="relative z-10 flex-1 pointer-events-none" />

      {/* Bottom Action Bar: Primary Illustrated Game Buttons */}
      <footer className="relative z-10 px-4 sm:px-8 pb-5 sm:pb-8 flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-4xl w-full">
          <MenuButton
            label={copy.play}
            sublabel={hasSave ? `${copy.chapterLabel} ${currentChapter.id} · ${copy.levelLabel} ${save.level}` : copy.levelLabel + ' 1'}
            icon={<Play className="w-6 h-6 fill-current" />}
            variant="play"
            onClick={onPlay}
            className="min-w-[168px] sm:min-w-[196px]"
          />

          <MenuButton
            label={copy.continueGame}
            sublabel={
              hasSave
                ? `${copy.chapterLabel} ${currentChapter.id} · ${copy.levelLabel} ${save.level}`
                : 'No Save Yet'
            }
            icon={<Compass className="w-5 h-5" />}
            variant="continue"
            disabled={!hasSave}
            onClick={onContinue}
            className="min-w-[168px]"
          />

          <MenuButton
            label={copy.levelMap}
            sublabel={`10 ${copy.chapterLabel}s · 100 ${copy.levelLabel}s`}
            icon={<MapIcon className="w-5 h-5" />}
            variant="map"
            onClick={onOpenCampaignMap}
            className="min-w-[168px]"
          />

          <MenuButton
            label={copy.settings}
            icon={<Settings className="w-5 h-5" />}
            variant="settings"
            onClick={onOpenSettings}
            className="min-w-[144px]"
          />
        </div>

        {hasSave && (
          <button
            type="button"
            onClick={() => {
              soundFX.playButtonClick();
              onRequestNewGame();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200/90 hover:text-white underline-offset-4 hover:underline py-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{copy.newGame}</span>
          </button>
        )}
      </footer>
    </div>
  );
}
