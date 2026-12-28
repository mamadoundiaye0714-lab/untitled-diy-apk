import { Compass, Play } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleOverlayProps {
  onStart: () => void;
  onOpenAtelier: () => void;
  worldName: string;
}

export function TitleOverlay({ onStart, onOpenAtelier, worldName }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none bg-gradient-to-t from-[rgba(7,12,22,0.72)] via-transparent to-[rgba(7,12,22,0.42)]">
      {/* Top-left subtle emblem lockup */}
      <div className="flex items-start justify-between">
        <div className="max-w-lg">
          <div className="flex items-center gap-3 mb-2">
            <svg
              viewBox="0 0 44 44"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0"
              aria-hidden="true"
            >
              <circle cx="22" cy="22" r="19" fill="none" stroke="#e5b864" strokeWidth="2" />
              <circle cx="22" cy="22" r="13" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="4 3" />
              <path d="M16 12 H28 L16 32 H28 Z" fill="none" stroke="#f8f2e4" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="22" cy="22" r="2.6" fill="#e5b864" />
            </svg>
            <h1
              className="font-display text-3xl sm:text-5xl font-bold tracking-[0.06em] text-[#f8f3e8]"
              style={{ textShadow: '0 4px 18px rgba(0,0,0,0.72)' }}
            >
              Chrono Odyssée
            </h1>
          </div>
          <p
            className="text-sm sm:text-base text-[#dbe4f0] font-medium pl-13 sm:pl-14"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
          >
            {worldName} · De la Préhistoire aux exoplanètes
          </p>
        </div>
      </div>

      {/* Bottom centered CTA cluster + single flat control hint line */}
      <div className="flex flex-col items-center gap-5 pointer-events-auto pb-2">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-lg bg-[#e0ae52] hover:bg-[#edbf68] text-[#11151d] font-display font-bold text-base tracking-[0.06em] shadow-[0_12px_32px_rgba(0,0,0,0.5)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f8f3e8]"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            Jouer
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAtelier();
            }}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-[#e0ae52]/45 bg-[rgba(15,20,30,0.92)] hover:border-[#e0ae52]/85 text-[#f0e9da] text-sm font-semibold transition-colors"
          >
            <Compass className="w-4 h-4 text-[#e0ae52]" aria-hidden="true" />
            Atelier 3D
          </button>

          <PWAInstallButton />
        </div>

        <p
          className="text-xs text-[#cbd5e1] text-center tracking-wide"
          style={{ textShadow: '0 2px 6px rgba(0,0,0,0.85)' }}
        >
          ZQSD / WASD Déplacer · Shift Courir · Espace Sauter · Clic / F Combattre · Clic droit / G Lancer · V Paysage · E Interagir · J Atlas
        </p>
      </div>
    </div>
  );
}
