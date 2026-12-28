import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#f59e0b]/60 bg-[rgba(24,18,8,0.94)] px-3 py-1.5 text-xs font-semibold text-[#fde68a] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#fbbf24]" aria-hidden="true" />
      Mode hors ligne — Cache actif
    </div>
  );
}
