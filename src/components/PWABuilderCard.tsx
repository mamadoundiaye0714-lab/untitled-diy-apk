import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Package, Smartphone } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  PWA_META,
  buildPwaBuilderReportUrl,
  evaluatePwaReadiness,
} from '../utils/pwaConfig';
import { PWAInstallButton } from './PWAInstallButton';

export function PWABuilderCard() {
  const { isInstalled } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [hasController, setHasController] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState<'origin' | 'report' | null>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      setHasController(Boolean(navigator.serviceWorker.controller));
      const onController = () => setHasController(true);
      navigator.serviceWorker.addEventListener('controllerchange', onController);
      return () => navigator.serviceWorker.removeEventListener('controllerchange', onController);
    }
    return undefined;
  }, []);

  const appOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const reportUrl = useMemo(
    () => buildPwaBuilderReportUrl(appOrigin),
    [appOrigin]
  );

  const checks = useMemo(
    () =>
      evaluatePwaReadiness({
        isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
        hasServiceWorkerSupport:
          typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
        hasActiveController: hasController,
        isOnline,
        isInstalled,
      }),
    [hasController, isOnline, isInstalled]
  );

  const handleCopy = async (text: string, target: 'origin' | 'report') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 2200);
    } catch {
      // Clipboard may be restricted inside some preview iframes
    }
  };

  return (
    <div className="rounded-xl border border-[#38bdf8]/35 bg-[#101c2c] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#7dd3fc]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-white">
              Application installable &amp; PWABuilder
            </h3>
          </div>
          <p className="text-xs text-[#cbd5e1]">
            Prête pour l’installation mobile et l’empaquetage Android APK / Windows / iOS via{' '}
            <span className="font-semibold text-[#7dd3fc]">pwabuilder.com</span>.
          </p>
        </div>
        {isInstalled && (
          <span className="inline-flex items-center gap-1 rounded-md border border-[#4ade80]/45 bg-[#102420] px-2.5 py-1 text-[11px] font-semibold text-[#4ade80]">
            <Smartphone className="w-3 h-3" aria-hidden="true" />
            Installée
          </span>
        )}
      </div>

      <ul className="space-y-1.5">
        {checks.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-2 rounded-lg bg-white/5 px-2.5 py-2 text-xs"
          >
            <Check
              className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                item.ready ? 'text-[#4ade80]' : 'text-[#fbbf24]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="font-semibold text-white">{item.label}</div>
              <div className="text-[11px] text-[#94a3b8]">{item.detail}</div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <PWAInstallButton variant="compact" />
        <button
          type="button"
          onClick={() => {
            void handleCopy(appOrigin || PWA_META.manifestPath, 'origin');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#152236] hover:border-[#38bdf8]/70 px-3 py-2 text-xs font-semibold text-white"
        >
          {copiedTarget === 'origin' ? (
            <Check className="w-3.5 h-3.5 text-[#4ade80]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#7dd3fc]" />
          )}
          {copiedTarget === 'origin' ? 'URL copiée' : 'Copier l’URL'}
        </button>
        <button
          type="button"
          onClick={() => {
            void handleCopy(reportUrl, 'report');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0ae52]/45 bg-[#1b2232] hover:border-[#e0ae52]/85 px-3 py-2 text-xs font-semibold text-[#f5d896]"
        >
          {copiedTarget === 'report' ? (
            <Check className="w-3.5 h-3.5 text-[#4ade80]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#e5be73]" />
          )}
          {copiedTarget === 'report' ? 'Lien PWABuilder copié' : 'Copier lien PWABuilder'}
        </button>
      </div>
    </div>
  );
}
