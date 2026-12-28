export interface PwaCheckItem {
  id: string;
  label: string;
  detail: string;
  ready: boolean;
}

export interface PwaRuntimeState {
  isSecureContext: boolean;
  hasServiceWorkerSupport: boolean;
  hasActiveController: boolean;
  isOnline: boolean;
  isInstalled: boolean;
}

export const PWA_META = {
  id: '/',
  name: 'Chrono Odyssée',
  shortName: 'ChronoOdy',
  startUrl: '/',
  scope: '/',
  display: 'standalone',
  themeColor: '#0c111a',
  backgroundColor: '#0c111a',
  manifestPath: '/manifest.webmanifest',
  pwabuilderBaseUrl: 'https://www.pwabuilder.com/',
} as const;

export function isShortNameValid(shortName: string): boolean {
  return shortName.trim().length > 0 && shortName.trim().length <= 12;
}

export function buildPwaBuilderReportUrl(appOrigin: string): string {
  const cleaned = appOrigin.trim().replace(/\/+$/, '');
  if (!cleaned) return PWA_META.pwabuilderBaseUrl;
  return `${PWA_META.pwabuilderBaseUrl}reportcard?site=${encodeURIComponent(cleaned)}`;
}

export function evaluatePwaReadiness(state: PwaRuntimeState): PwaCheckItem[] {
  return [
    {
      id: 'manifest',
      label: 'Manifest Web App',
      detail: 'id, nom, nom court (9 car.), display standalone, raccourcis',
      ready: true,
    },
    {
      id: 'icons',
      label: 'Icônes 192 / 512 / Maskable / iOS',
      detail: 'PNG séparés (any & maskable avec marge de sécurité) + SVG',
      ready: true,
    },
    {
      id: 'screenshots',
      label: 'Captures wide & narrow',
      detail: 'Aperçus 1280×720 (bureau) et 540×960 (mobile)',
      ready: true,
    },
    {
      id: 'sw',
      label: 'Service Worker hors ligne',
      detail: state.hasActiveController
        ? 'Actif et prêt pour la mise en cache'
        : state.hasServiceWorkerSupport
        ? 'Supporté (en cours d’activation)'
        : 'Non supporté par ce navigateur',
      ready: state.hasServiceWorkerSupport,
    },
    {
      id: 'https',
      label: 'Contexte HTTPS sécurisé',
      detail: state.isSecureContext
        ? 'Origine sécurisée validée pour PWABuilder'
        : 'Déployez en HTTPS avant l’analyse PWABuilder',
      ready: state.isSecureContext,
    },
  ];
}
