import { useEffect, useRef, useState } from 'react';
import { ChronoAtelierController, type SceneState } from '../three/sceneController';

interface AtelierViewportProps {
  sceneState: SceneState;
}

export function AtelierViewport({ sceneState }: AtelierViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ChronoAtelierController | null>(null);
  const initialStateRef = useRef(sceneState);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = new ChronoAtelierController(el, initialStateRef.current, () => {
      setContextLost(true);
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.updateState(sceneState);
  }, [sceneState]);

  return (
    <div className="fixed inset-0 w-full h-full">
      <div
        ref={mountRef}
        data-testid="atelier-canvas-mount"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      {contextLost && (
        <div className="fixed inset-0 flex items-center justify-center bg-[#12151c]/95 p-6 text-center z-50">
          <div className="max-w-sm border border-[#cfa455]/30 bg-[#1c2028] p-6 rounded-xl">
            <h2 className="font-display text-lg text-[#ece8df] mb-2">Contexte 3D interrompu</h2>
            <p className="text-sm text-[#a6abb5] mb-4">
              Le rendu graphique s’est arrêté. Rechargez la vue pour restaurer l’atelier sculpté.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#cfa455] text-[#14171d] rounded-lg hover:bg-[#dcb56c] transition-colors"
            >
              Recharger
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
