import { useState } from 'react';
import { Anchor } from 'lucide-react';
import { MenuCopy } from './i18n';

const LOGO_ASSET_PATH = '/src/assets/images/fish_town_logo_1796366684466.jpg';

interface GameLogoProps {
  variant?: 'splash' | 'header';
  className?: string;
}

export function GameLogo({ variant = 'header', className = '' }: GameLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (variant === 'splash') {
    return (
      <div className={`relative flex flex-col items-center select-none ${className}`}>
        {!imgFailed ? (
          <div className="relative overflow-hidden rounded-3xl border-4 border-amber-300/80 shadow-[0_24px_60px_rgba(8,47,73,0.45)] bg-sky-300">
            <img
              src={LOGO_ASSET_PATH}
              alt="Fish Town — Build, Fish, Grow"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full max-w-[680px] aspect-video object-cover block"
            />
          </div>
        ) : (
          <div className="w-full max-w-[640px] rounded-3xl border-4 border-amber-800 bg-gradient-to-b from-amber-700 via-amber-800 to-amber-950 px-10 py-8 shadow-2xl text-center">
            <div className="font-display font-black tracking-tight text-5xl sm:text-6xl drop-shadow-[0_4px_0_#0f172a]">
              <span className="text-amber-300">FISH </span>
              <span className="text-sky-300 inline-flex items-center">
                T
                <span className="inline-flex items-center justify-center mx-0.5 text-white">
                  <Anchor className="w-10 h-10 text-sky-200 stroke-[2.8]" />
                </span>
                WN
              </span>
            </div>
            <div className="mt-3 inline-block rounded-lg bg-amber-950/90 border border-amber-500/40 px-4 py-1 text-xs sm:text-sm font-bold tracking-[0.22em] text-amber-100">
              BUILD • FISH • GROW
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {!imgFailed ? (
        <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300/90 shadow-[0_8px_24px_rgba(12,74,110,0.4)] bg-sky-200 shrink-0">
          <img
            src={LOGO_ASSET_PATH}
            alt="Fish Town Logo"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-40 sm:w-52 h-20 sm:h-24 object-cover object-center scale-[1.16]"
          />
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-amber-700 bg-gradient-to-b from-amber-700 to-amber-900 px-4 py-2 shadow-lg">
          <div className="font-display font-black text-2xl leading-none drop-shadow-[0_2px_0_#0f172a]">
            <span className="text-amber-300">Fish </span>
            <span className="text-sky-200 inline-flex items-center">
              T<Anchor className="w-4 h-4 mx-0.5 text-white" />wn
            </span>
          </div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-amber-100 mt-1">
            BUILD • FISH • GROW
          </p>
        </div>
      )}
    </div>
  );
}

interface LogoSplashScreenProps {
  copy: MenuCopy;
  onContinue: () => void;
}

export function LogoSplashScreen({ copy, onContinue }: LogoSplashScreenProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onContinue}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinue();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-sky-300 via-sky-400 to-cyan-600 p-6 cursor-pointer"
    >
      <div className="ft-logo-pop flex flex-col items-center max-w-2xl w-full">
        <GameLogo variant="splash" className="w-full" />
        <p className="mt-5 font-display text-sm sm:text-base font-bold tracking-[0.28em] text-sky-950/90">
          {copy.loadingTagline}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onContinue();
          }}
          className="mt-5 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm shadow-lg border-b-4 border-amber-600 active:translate-y-0.5 transition-transform whitespace-nowrap"
        >
          {copy.enterHarbor}
        </button>
        <span className="mt-2 text-xs font-medium text-sky-950/75">{copy.tapToEnter}</span>
      </div>
    </div>
  );
}
