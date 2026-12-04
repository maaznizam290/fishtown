import { ReactNode } from 'react';
import { soundFX } from '../../game/audio';

export type MenuButtonVariant = 'play' | 'continue' | 'map' | 'settings' | 'subtle';

interface MenuButtonProps {
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  variant?: MenuButtonVariant;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}

const VARIANT_CLASSES: Record<MenuButtonVariant, string> = {
  play:
    'bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 border-2 border-emerald-200 border-b-[6px] border-b-emerald-800 shadow-[0_12px_28px_rgba(6,78,59,0.42)]',
  continue:
    'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 border-2 border-amber-100 border-b-[6px] border-b-amber-700 shadow-[0_10px_24px_rgba(120,53,15,0.38)]',
  map:
    'bg-gradient-to-b from-sky-400 via-sky-500 to-blue-600 hover:from-sky-300 hover:to-blue-500 text-white border-2 border-sky-200/80 border-b-[6px] border-b-blue-900 shadow-[0_10px_24px_rgba(12,74,110,0.42)]',
  settings:
    'bg-gradient-to-b from-amber-700 via-amber-800 to-amber-900 hover:from-amber-600 hover:to-amber-800 text-amber-50 border-2 border-amber-400/60 border-b-[6px] border-b-stone-950 shadow-[0_10px_24px_rgba(28,25,23,0.45)]',
  subtle:
    'bg-slate-900/90 hover:bg-slate-800 text-white border border-white/25 border-b-4 border-b-slate-950 shadow-lg',
};

export function MenuButton({
  label,
  sublabel,
  icon,
  variant = 'play',
  disabled = false,
  onClick,
  className = '',
}: MenuButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        soundFX.playButtonClick();
        onClick();
      }}
      className={`group relative inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-3 min-h-[54px] font-display font-extrabold tracking-wide transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 ${
        disabled
          ? 'bg-slate-700/75 text-slate-400 border-2 border-slate-600 border-b-[5px] border-b-slate-900 cursor-not-allowed opacity-70'
          : `${VARIANT_CLASSES[variant]} active:translate-y-0.5 hover:-translate-y-0.5 cursor-pointer`
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-1 h-1.5 rounded-full bg-white/30"
      />
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="flex flex-col items-start text-left leading-tight">
        <span className="whitespace-nowrap text-base sm:text-lg">{label}</span>
        {sublabel && (
          <span className="whitespace-nowrap text-[11px] font-sans font-semibold opacity-85">
            {sublabel}
          </span>
        )}
      </span>
    </button>
  );
}
