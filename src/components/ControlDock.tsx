import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  CAMERA_LABELS,
  CHARACTERS,
  FINISH_LABELS,
  LIGHTING_LABELS,
  POSE_LABELS,
  type CameraPreset,
  type CharacterId,
  type FinishMode,
  type LightingMode,
  type PoseMode,
  type SculptStyle,
} from '../three/types';

type DockTab = 'personnages' | 'apparence' | 'scene';

interface ControlDockProps {
  open: boolean;
  onToggleOpen: () => void;
  characterId: CharacterId;
  onSelectCharacter: (id: CharacterId) => void;
  style: SculptStyle;
  onSelectStyle: (style: SculptStyle) => void;
  finish: FinishMode;
  onSelectFinish: (finish: FinishMode) => void;
  pose: PoseMode;
  onSelectPose: (pose: PoseMode) => void;
  lighting: LightingMode;
  onSelectLighting: (lighting: LightingMode) => void;
  cameraPreset: CameraPreset;
  onSelectCamera: (preset: CameraPreset) => void;
}

const FINISH_LIST: FinishMode[] = ['peint', 'argile', 'bronze'];
const POSE_LIST: PoseMode[] = ['idle', 'walk', 'action'];
const LIGHTING_LIST: LightingMode[] = ['atelier', 'crepuscule', 'lune'];
const CAMERA_LIST: CameraPreset[] = ['hero', 'buste', 'profil', 'dos'];

export function ControlDock({
  open,
  onToggleOpen,
  characterId,
  onSelectCharacter,
  style,
  onSelectStyle,
  finish,
  onSelectFinish,
  pose,
  onSelectPose,
  lighting,
  onSelectLighting,
  cameraPreset,
  onSelectCamera,
}: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('personnages');

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(920px,94vw)] pointer-events-none">
      {/* Collapse / Expand toggle */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        aria-label={open ? 'Masquer les commandes' : 'Afficher les commandes'}
        className="pointer-events-auto -mb-px inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-[#cfa455]/25 bg-[rgba(18,22,29,0.94)] text-xs font-medium text-[#d8d2c7] hover:text-[#f5f1e8] hover:border-[#cfa455]/55 transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#cfa455]"
      >
        {open ? (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            Masquer
          </>
        ) : (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            Commandes
          </>
        )}
      </button>

      {/* Main single bottom dock — solid rgba surface (no backdrop-filter over WebGL) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border border-[#cfa455]/25 bg-[rgba(18,22,29,0.94)] shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition-all duration-200 overflow-hidden ${
          open
            ? 'opacity-100 translate-y-0 max-h-48 p-3'
            : 'opacity-0 translate-y-6 max-h-0 p-0 border-transparent pointer-events-none'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          {/* Segmented dock tabs */}
          <div
            role="tablist"
            aria-label="Catégories de l’atelier"
            className="flex items-center gap-1 p-0.5 rounded-lg bg-[#101319] shrink-0"
          >
            {(
              [
                ['personnages', 'Personnages'],
                ['apparence', 'Matière'],
                ['scene', 'Scène'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#cfa455] ${
                  tab === key
                    ? 'bg-[#cfa455] text-[#14171d]'
                    : 'text-[#a6abb5] hover:text-[#ece8df]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Active tab controls */}
          <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-0.5 sm:pb-0">
            {tab === 'personnages' && (
              <>
                {CHARACTERS.map((char) => {
                  const active = char.id === characterId;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => onSelectCharacter(char.id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#cfa455] ${
                        active
                          ? 'bg-[#2a313e] border-[#cfa455] text-[#f5f1e8]'
                          : 'bg-[#141820] border-white/10 text-[#b4bac4] hover:border-white/25 hover:text-[#f0ece3]'
                      }`}
                    >
                      {char.name}
                    </button>
                  );
                })}
                <span className="h-4 w-px bg-white/10 mx-1 shrink-0" aria-hidden="true" />
                {POSE_LIST.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSelectPose(p)}
                    aria-pressed={pose === p}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#cfa455] ${
                      pose === p
                        ? 'bg-[#cfa455]/20 text-[#f0cb7e] border border-[#cfa455]/50'
                        : 'text-[#9ea4ae] hover:text-[#ece8df] border border-transparent'
                    }`}
                  >
                    {POSE_LABELS[p]}
                  </button>
                ))}
              </>
            )}

            {tab === 'apparence' && (
              <>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#101319] shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectStyle('sculpte')}
                    aria-pressed={style === 'sculpte'}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      style === 'sculpte'
                        ? 'bg-[#cfa455] text-[#14171d]'
                        : 'text-[#a6abb5] hover:text-[#ece8df]'
                    }`}
                  >
                    Sculpté
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectStyle('cubique')}
                    aria-pressed={style === 'cubique'}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      style === 'cubique'
                        ? 'bg-[#2e3542] text-[#f5f1e8]'
                        : 'text-[#a6abb5] hover:text-[#ece8df]'
                    }`}
                  >
                    Cubique
                  </button>
                </div>
                <span className="h-4 w-px bg-white/10 mx-1 shrink-0" aria-hidden="true" />
                {FINISH_LIST.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onSelectFinish(f)}
                    aria-pressed={finish === f}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      finish === f
                        ? 'bg-[#2a313e] border-[#cfa455] text-[#f5f1e8]'
                        : 'bg-[#141820] border-white/10 text-[#b4bac4] hover:border-white/25 hover:text-[#f0ece3]'
                    }`}
                  >
                    {FINISH_LABELS[f]}
                  </button>
                ))}
              </>
            )}

            {tab === 'scene' && (
              <>
                {LIGHTING_LIST.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onSelectLighting(l)}
                    aria-pressed={lighting === l}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
                      lighting === l
                        ? 'bg-[#2a313e] border-[#cfa455] text-[#f5f1e8]'
                        : 'bg-[#141820] border-white/10 text-[#b4bac4] hover:border-white/25 hover:text-[#f0ece3]'
                    }`}
                  >
                    {LIGHTING_LABELS[l]}
                  </button>
                ))}
                <span className="h-4 w-px bg-white/10 mx-1 shrink-0" aria-hidden="true" />
                {CAMERA_LIST.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onSelectCamera(c)}
                    aria-pressed={cameraPreset === c}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      cameraPreset === c
                        ? 'bg-[#cfa455]/20 text-[#f0cb7e] border border-[#cfa455]/50'
                        : 'text-[#9ea4ae] hover:text-[#ece8df] border border-transparent'
                    }`}
                  >
                    {CAMERA_LABELS[c]}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
