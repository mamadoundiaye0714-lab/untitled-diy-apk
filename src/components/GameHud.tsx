import { useRef } from 'react';
import { Gem, Globe2, Mountain, Pause, Send, Shield, Skull, Sparkles, Sun, Swords, Volume2, VolumeX } from 'lucide-react';
import { formatHour, type WorldSpec } from '../game/worldData';
import type { HudSnapshot } from '../game/engine3d';

interface GameHudProps {
  world: WorldSpec;
  hud: HudSnapshot;
  energy: number;
  xp: number;
  questDone: boolean;
  muted: boolean;
  onOpenCodex: () => void;
  onOpenWeapons: () => void;
  onToggleViewMode: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onVirtualMove: (x: number, y: number) => void;
  onVirtualJump: () => void;
  onVirtualAttack: () => void;
  onVirtualThrow: () => void;
  onVirtualInteract: () => void;
}

export function GameHud({
  world,
  hud,
  energy,
  xp,
  questDone,
  muted,
  onOpenCodex,
  onOpenWeapons,
  onToggleViewMode,
  onPause,
  onToggleMute,
  onVirtualMove,
  onVirtualJump,
  onVirtualAttack,
  onVirtualThrow,
  onVirtualInteract,
}: GameHudProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const joyRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyActive = useRef(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    // Forward is negative screen Y
    onVirtualMove(dx / maxR, -dy / maxR);
  };

  const resetStick = () => {
    joyActive.current = false;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onVirtualMove(0, 0);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top-Left: Compact Player Status & Active Quest */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-5 flex flex-col gap-2 max-w-[230px] sm:max-w-[280px]">
        <div className="rounded-lg border border-[#e0ae52]/30 bg-[rgba(12,17,26,0.9)] px-3 py-2 shadow-lg">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#f3ede0]">
              <Shield className="w-3.5 h-3.5 text-[#ef4444]" aria-hidden="true" />
              PV
            </span>
            <span className="tabular-nums font-semibold text-[#f8f3e8]">
              {hud.hp}/{hud.maxHp}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#e14949] transition-all duration-150"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2.5 text-xs text-[#d6dce6] whitespace-nowrap">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
              <span className="tabular-nums font-semibold text-[#7dd3fc]">{Math.round(energy)}</span>
              <span className="text-[#94a3b8] hidden sm:inline">énergie</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#fbbf24] font-medium" title="Trésors trouvés dans ce monde">
              <Gem className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">{hud.treasuresOpened}/{hud.treasuresTotal}</span>
            </span>
            <span className="tabular-nums text-[#e5be73] font-medium">{Math.round(xp)} XP</span>
          </div>
        </div>

        {/* Active Quest Objective */}
        <div className="hidden sm:block rounded-lg border border-white/12 bg-[rgba(12,17,26,0.88)] px-3 py-2">
          <div className="text-[11px] font-semibold text-[#e5be73] tracking-wide">
            {world.quest.title}
          </div>
          <div className="mt-0.5 text-[11px] text-[#cbd5e1] leading-snug">
            {questDone
              ? 'Objectif accompli ! Ouvrez le portail temporel [E].'
              : `${world.quest.objective} (${Math.min(hud.questCollected, hud.questTarget)}/${hud.questTarget})`}
          </div>
        </div>
      </div>

      {/* Top-Right: Era, Time of Day & Utility Controls */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-5 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
        <div className="hidden md:flex items-center gap-2 h-9 px-3 rounded-lg border border-white/15 bg-[rgba(12,17,26,0.9)] text-xs text-[#e2e8f0]">
          <span className="font-semibold text-[#e5be73]">{world.name}</span>
          <span className="text-white/25">|</span>
          <span className="inline-flex items-center gap-1 tabular-nums text-[#cbd5e1]">
            <Sun className="w-3.5 h-3.5 text-[#fbbf24]" aria-hidden="true" />
            {formatHour(hud.timeOfDay)} · {hud.timeLabel}
          </span>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleViewMode();
          }}
          aria-pressed={hud.cameraViewMode === 'paysage'}
          aria-label={hud.cameraViewMode === 'paysage' ? 'Revenir à la vue standard' : 'Activer la vue paysage'}
          title="Vue Paysage panoramique [V]"
          className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold transition-colors ${
            hud.cameraViewMode === 'paysage'
              ? 'border-[#e0ae52] bg-[#e0ae52] text-[#11151d]'
              : 'border-white/15 bg-[rgba(12,17,26,0.92)] text-[#f3ede0] hover:border-[#e0ae52]/80'
          }`}
        >
          <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{hud.cameraViewMode === 'paysage' ? 'Paysage' : 'Paysage'}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenCodex();
          }}
          aria-label="Ouvrir l’Atlas, époques, planètes et technologies"
          title="Atlas, Époques, Planètes & Tech [J]"
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#e0ae52]/45 bg-[rgba(12,17,26,0.92)] hover:border-[#e0ae52]/90 text-xs font-semibold text-[#f3ede0] transition-colors"
        >
          <Globe2 className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
          <span className="hidden sm:inline">Atlas & Tech</span>
          <span className="sm:hidden">Atlas</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Activer le son' : 'Couper le son'}
          title="Son [M]"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 bg-[rgba(12,17,26,0.92)] text-[#e2e8f0] hover:border-[#e0ae52]/65 transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          aria-label="Pause"
          title="Pause [P / Échap]"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 bg-[rgba(12,17,26,0.92)] text-[#e2e8f0] hover:border-[#e0ae52]/65 transition-colors"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* Active Final Boss Health Bar (bottom-center on large desktop; bottom-right on medium landscape; top-center on narrow mobile) */}
      {hud.activeBoss && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 md:top-auto md:bottom-3 md:left-auto md:right-3 md:translate-x-0 lg:bottom-6 lg:left-1/2 lg:right-auto lg:-translate-x-1/2 w-[calc(100%-24px)] max-w-[340px] lg:max-w-[440px] pointer-events-none">
          <div
            className={`rounded-lg border px-3.5 py-2 shadow-2xl ${
              hud.activeBoss.isSupreme
                ? 'border-[#fbbf24]/75 bg-[rgba(22,16,8,0.94)]'
                : hud.activeBoss.phase === 2
                ? 'border-[#ef4444]/75 bg-[rgba(28,10,14,0.94)]'
                : 'border-[#e0ae52]/50 bg-[rgba(12,17,26,0.92)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Skull
                  className={`w-3.5 h-3.5 shrink-0 ${
                    hud.activeBoss.isSupreme
                      ? 'text-[#fbbf24]'
                      : hud.activeBoss.phase === 2
                      ? 'text-[#f87171]'
                      : 'text-[#e5be73]'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-bold text-[#f8f3e8] truncate">{hud.activeBoss.name}</span>
                {hud.activeBoss.phase === 2 && (
                  <span className="text-[10px] font-bold uppercase text-[#fca5a5] shrink-0">
                    · Phase II
                  </span>
                )}
              </div>
              <span className="tabular-nums font-semibold text-[#e2e8f0] shrink-0">
                {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
              </span>
            </div>
            <div className="mt-1 text-[10px] text-[#94a3b8] truncate">{hud.activeBoss.title}</div>
            <div className="mt-1.5 h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  hud.activeBoss.isSupreme
                    ? 'bg-[#fbbf24]'
                    : hud.activeBoss.phase === 2
                    ? 'bg-[#ef4444]'
                    : 'bg-[#f97316]'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Contextual Interact Prompt near Portal or Treasure Chest */}
      {hud.nearPrompt && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto ${
            hud.activeBoss ? 'md:bottom-24' : 'sm:bottom-10'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (hud.nearPrompt?.includes('trésor')) onVirtualInteract();
              else onOpenCodex();
            }}
            className="px-4 py-2 rounded-lg border border-[#38bdf8]/60 bg-[rgba(12,20,34,0.95)] text-xs sm:text-sm font-semibold text-[#e0f2fe] shadow-xl hover:bg-[#162742] transition-colors"
          >
            {hud.nearPrompt}
          </button>
        </div>
      )}

      {/* Bottom-Left Desktop / Landscape Tablet Equipped Weapon & Throw Quick Bar */}
      <div className="hidden md:flex fixed bottom-3 left-3 lg:bottom-5 lg:left-5 flex-col gap-1.5 pointer-events-auto">
        <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[rgba(12,17,26,0.9)] px-2.5 py-1.5 lg:px-3 lg:py-2 shadow-lg">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenWeapons();
            }}
            className="text-left group"
            title="Ouvrir l’Arsenal pour améliorer l’arme"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f8f3e8] group-hover:text-[#e5be73] transition-colors">
              <Swords className="w-3.5 h-3.5 text-[#e5be73]" aria-hidden="true" />
              <span>{hud.weaponName}</span>
              <span className="text-[10px] font-bold text-[#7dd3fc]">Niv. {hud.weaponLevel}</span>
            </div>
            <div className="text-[10px] text-[#94a3b8]">
              Lançable : {hud.throwableName}
            </div>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onVirtualThrow();
            }}
            title="Lancer l’objet [G / Clic droit]"
            className="relative overflow-hidden inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[#38bdf8]/55 bg-[#0f253d] hover:bg-[#173657] text-[11px] font-semibold text-[#e0f2fe] transition-colors"
          >
            {hud.throwCooldownPct > 0.01 && (
              <span
                className="absolute inset-0 bg-[#38bdf8]/25 origin-left pointer-events-none"
                style={{ transform: `scaleX(${hud.throwCooldownPct})` }}
              />
            )}
            <Send className="w-3 h-3 relative" aria-hidden="true" />
            <span className="relative">Lancer [G]</span>
          </button>
        </div>
      </div>

      {/* Compact Touch Controls (shown on narrow / touch viewports only) */}
      <div className="md:hidden fixed bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-4 flex items-end justify-between pointer-events-none">
        <div
          ref={joyRef}
          className="pointer-events-auto w-22 h-22 sm:w-24 sm:h-24 rounded-full border border-white/25 bg-[rgba(12,17,26,0.65)] flex items-center justify-center touch-none"
          onPointerDown={(e) => {
            joyActive.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyActive.current) updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
        >
          <div
            ref={knobRef}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#e0ae52]/85 border border-white/40 pointer-events-none"
          />
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onPointerDown={onVirtualInteract}
            aria-label="Interagir"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-[#38bdf8]/50 bg-[rgba(12,20,34,0.85)] text-xs font-bold text-[#7dd3fc]"
          >
            E
          </button>
          <button
            type="button"
            onPointerDown={onVirtualThrow}
            aria-label="Lancer l’arme"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#38bdf8]/65 bg-[#0e3a5f] text-white flex items-center justify-center shadow-lg"
          >
            <Send className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={onVirtualJump}
            aria-label="Sauter"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-white/30 bg-[rgba(12,17,26,0.88)] text-[11px] font-bold text-white"
          >
            Saut
          </button>
          <button
            type="button"
            onPointerDown={onVirtualAttack}
            aria-label="Attaquer"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-[#e0ae52]/70 bg-[#b45309] text-white flex items-center justify-center shadow-lg"
          >
            <Swords className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
