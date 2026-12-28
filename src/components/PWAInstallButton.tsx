import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact';
  className?: string;
}

export function PWAInstallButton({ variant = 'default', className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const sizeClass =
    variant === 'compact'
      ? 'px-3 py-2 text-xs'
      : 'px-5 py-3.5 text-sm';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#38bdf8]/55 bg-[#0f2438] hover:border-[#7dd3fc] text-[#e6f4ff] font-semibold transition-colors ${sizeClass} ${className}`}
      >
        <Download className="w-4 h-4 text-[#7dd3fc]" aria-hidden="true" />
        Installer l’app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#38bdf8]/55 bg-[#0f2438] hover:border-[#7dd3fc] text-[#e6f4ff] font-semibold transition-colors ${sizeClass} ${className}`}
        >
          <Smartphone className="w-4 h-4 text-[#7dd3fc]" aria-hidden="true" />
          Installer sur iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Installer sur iPhone ou iPad"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(5,9,18,0.82)] p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-[#e0ae52]/45 bg-[#0e1420] p-5 text-left shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#f8f3e8]">
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="p-1 rounded text-[#94a3b8] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs text-[#cbd5e1] leading-relaxed list-decimal pl-4">
                <li>
                  Touchez le bouton <strong className="text-white">Partager</strong> dans la barre Safari.
                </li>
                <li>
                  Faites défiler puis choisissez{' '}
                  <strong className="text-white">Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Validez avec <strong className="text-white">Ajouter</strong> pour lancer le jeu en plein écran.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-[#e0ae52] py-2 text-xs font-bold text-[#11151d] hover:bg-[#edbf68]"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
