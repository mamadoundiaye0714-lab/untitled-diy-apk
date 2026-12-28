import { Compass, Play, RotateCcw } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface PauseModalProps {
  mode: 'paused' | 'gameover';
  worldName: string;
  energy: number;
  xp: number;
  unlockedCount: number;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenAtelier: () => void;
}

export function PauseModal({
  mode,
  worldName,
  energy,
  xp,
  unlockedCount,
  onResume,
  onRestart,
  onTitle,
  onOpenAtelier,
}: PauseModalProps) {
  const isPause = mode === 'paused';
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPause ? 'Pause' : 'Fin de séquence'}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[rgba(5,9,18,0.72)]"
    >
      <div className="w-full max-w-md rounded-xl border border-[#e0ae52]/40 bg-[#0e1420] p-6 text-center shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-[#f8f3e8]">
          {isPause ? 'Pause' : 'Signal rompu'}
        </h2>
        <p className="mt-1 text-xs text-[#94a3b8]">{worldName}</p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-[#161f30] border border-white/10 p-2.5">
            <div className="text-lg font-bold text-[#7dd3fc] tabular-nums">
              {Math.round(energy)}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Énergie</div>
          </div>
          <div className="rounded-lg bg-[#161f30] border border-white/10 p-2.5">
            <div className="text-lg font-bold text-[#e5be73] tabular-nums">{Math.round(xp)}</div>
            <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">XP</div>
          </div>
          <div className="rounded-lg bg-[#161f30] border border-white/10 p-2.5">
            <div className="text-lg font-bold text-[#4ade80] tabular-nums">{unlockedCount}</div>
            <div className="text-[10px] uppercase tracking-wider text-[#94a3b8]">Mondes</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#e0ae52] text-[#11151d] font-semibold text-sm hover:bg-[#edbf68]"
            >
              <Play className="w-4 h-4 fill-current" />
              Reprendre
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#e0ae52] text-[#11151d] font-semibold text-sm hover:bg-[#edbf68]"
            >
              <RotateCcw className="w-4 h-4" />
              Réapparaître
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenAtelier}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-white/15 bg-[#151e2e] text-xs font-medium text-[#e2e8f0] hover:border-[#e0ae52]/60"
            >
              <Compass className="w-3.5 h-3.5 text-[#e0ae52]" />
              Atelier 3D
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="py-2 rounded-lg border border-white/15 bg-[#151e2e] text-xs font-medium text-[#e2e8f0] hover:border-[#e0ae52]/60"
            >
              Menu principal
            </button>
          </div>
          <PWAInstallButton variant="compact" className="w-full" />
        </div>
      </div>
    </div>
  );
}
