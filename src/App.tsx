import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Layers, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AtelierViewport } from './components/AtelierViewport';
import { CodexDrawer, type CodexTab } from './components/CodexDrawer';
import { ControlDock } from './components/ControlDock';
import { GameHud } from './components/GameHud';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { ChronoGameEngine, type GameModeState, type HudSnapshot } from './game/engine3d';
import { clampWeaponLevel, getOutfitForWorld, getWeaponUpgradeCost } from './game/eraOutfits';
import { clearSave, loadSave, writeSave, type SaveData } from './game/saveStore';
import type { BossSpec, TreasureSpec } from './game/treasuresAndBosses';
import {
  TECHNOLOGIES,
  WORLD_MAP,
  canUnlockTech,
  type QualityTier,
  type TechId,
  type WorldId,
} from './game/worldData';
import type { StoryChoice } from './story/storyData';
import type { SceneState } from './three/sceneController';
import {
  CHARACTER_MAP,
  type CameraPreset,
  type CharacterId,
  type FinishMode,
  type LightingMode,
  type PoseMode,
  type SculptStyle,
} from './three/types';

export default function App() {
  const initialSave = useMemo(() => loadSave(), []);
  const [save, setSave] = useState<SaveData>(initialSave);
  const [viewMode, setViewMode] = useState<'game' | 'atelier'>('game');
  const [gameState, setGameState] = useState<GameModeState>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexTab, setCodexTab] = useState<CodexTab>('eras');
  const [contextLost, setContextLost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Throttled HUD readout pushed from engine
  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    timeOfDay: initialSave.timeOfDay,
    timeLabel: 'Jour',
    fps: 60,
    questCollected: 0,
    questTarget: WORLD_MAP[initialSave.currentWorldId].quest.targetCount,
    treasuresOpened: 0,
    treasuresTotal: 3,
    activeBoss: null,
    bossDefeatedHere: false,
    nearPrompt: null,
    playerX: 0,
    playerZ: 12,
    enemiesAlive: 3,
    customGlbName: null,
    cameraViewMode: 'standard',
    weaponName: getOutfitForWorld(initialSave.currentWorldId).weaponName,
    throwableName: getOutfitForWorld(initialSave.currentWorldId).throwableName,
    weaponLevel: clampWeaponLevel(initialSave.weaponLevels[initialSave.currentWorldId]),
    throwCooldownPct: 0,
  });

  // Atelier mode local controls
  const [atCharId, setAtCharId] = useState<CharacterId>(initialSave.heroId);
  const [atFinish, setAtFinish] = useState<FinishMode>('peint');
  const [atPose, setAtPose] = useState<PoseMode>('idle');
  const [atLighting, setAtLighting] = useState<LightingMode>('atelier');
  const [atStyle, setAtStyle] = useState<SculptStyle>('sculpte');
  const [atCam, setAtCam] = useState<CameraPreset>('hero');
  const [atAutoRot, setAtAutoRot] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const gameMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ChronoGameEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const persistSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      writeSave(next);
      return next;
    });
  }, []);

  // Mount Three.js 3D game engine once while in game mode
  useEffect(() => {
    if (viewMode !== 'game') return;
    const mount = gameMountRef.current;
    if (!mount) return;

    const current = saveRef.current;
    const engine = new ChronoGameEngine(
      mount,
      {
        worldId: current.currentWorldId,
        heroId: current.heroId,
        quality: current.quality,
        timeOfDay: current.timeOfDay,
        autoCycleTime: current.autoCycleTime,
        muted: current.muted,
        unlockedTechs: current.unlockedTechs,
        openedTreasures: current.openedTreasures,
        defeatedBosses: current.defeatedBosses,
        weaponLevels: current.weaponLevels,
      },
      {
        onHudTick: (snap) => setHud(snap),
        onGainEnergy: (amount, xp) => {
          persistSave((prev) => ({
            ...prev,
            energy: prev.energy + amount,
            xp: prev.xp + xp,
          }));
        },
        onEnemyDefeated: () => {
          persistSave((prev) => ({ ...prev, defeatedCount: prev.defeatedCount + 1 }));
        },
        onOpenTreasure: (t: TreasureSpec) => {
          persistSave((prev) => {
            if (prev.openedTreasures.includes(t.id)) return prev;
            showToast(`Trésor découvert : ${t.name} (+${t.rewardEnergy} énergie, +${t.rewardXp} XP)`);
            return {
              ...prev,
              openedTreasures: [...prev.openedTreasures, t.id],
              energy: prev.energy + t.rewardEnergy,
              xp: prev.xp + t.rewardXp,
            };
          });
        },
        onBossDefeated: (b: BossSpec) => {
          persistSave((prev) => {
            const firstKill = !prev.defeatedBosses.includes(b.id);
            const bonusE = firstKill ? b.rewardEnergy : Math.round(b.rewardEnergy * 0.4);
            const bonusXp = firstKill ? b.rewardXp : Math.round(b.rewardXp * 0.4);
            showToast(`Boss vaincu : ${b.name} ! (+${bonusE} énergie, +${bonusXp} XP)`);
            return {
              ...prev,
              defeatedBosses: firstKill ? [...prev.defeatedBosses, b.id] : prev.defeatedBosses,
              energy: prev.energy + bonusE,
              xp: prev.xp + bonusXp,
            };
          });
        },
        onQuestProgress: (worldId, delta) => {
          const w = WORLD_MAP[worldId];
          persistSave((prev) => {
            if (prev.completedQuests.includes(w.quest.id)) return prev;
            const nextCount = (prev.questProgress[w.quest.id] ?? 0) + delta;
            const done = nextCount >= w.quest.targetCount;
            if (done) {
              showToast(`Quête terminée : ${w.quest.title} (+${w.quest.rewardEnergy} énergie)`);
            }
            return {
              ...prev,
              questProgress: { ...prev.questProgress, [w.quest.id]: nextCount },
              completedQuests: done ? [...prev.completedQuests, w.quest.id] : prev.completedQuests,
              energy: done ? prev.energy + w.quest.rewardEnergy : prev.energy,
              xp: done ? prev.xp + w.quest.rewardXp : prev.xp,
            };
          });
        },
        onOpenPortal: () => {
          setCodexTab('eras');
          setCodexOpen(true);
          engineRef.current?.setGameState('paused');
          setGameState('paused');
        },
        onDefeat: () => {
          setGameState('gameover');
        },
        onContextLost: () => setContextLost(true),
      }
    );
    engineRef.current = engine;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.setGameState('playing');
      setGameState('playing');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [viewMode, persistSave, showToast]);

  const handleStart = useCallback(() => {
    setCodexOpen(false);
    setGameState('playing');
    engineRef.current?.setGameState('playing');
  }, []);

  const handleOpenCodex = useCallback((tab: CodexTab = 'eras') => {
    setCodexTab(tab);
    setCodexOpen(true);
    engineRef.current?.setGameState('paused');
    setGameState('paused');
  }, []);

  const handleCloseCodex = useCallback(() => {
    setCodexOpen(false);
    engineRef.current?.setGameState('playing');
    setGameState('playing');
  }, []);

  const handleTogglePause = useCallback(() => {
    if (codexOpen) {
      handleCloseCodex();
      return;
    }
    if (gameState === 'playing') {
      setGameState('paused');
      engineRef.current?.setGameState('paused');
    } else if (gameState === 'paused') {
      setGameState('playing');
      engineRef.current?.setGameState('playing');
    }
  }, [codexOpen, gameState, handleCloseCodex]);

  const handleTravelWorld = useCallback(
    (worldId: WorldId) => {
      const target = WORLD_MAP[worldId];
      const already = saveRef.current.unlockedWorlds.includes(worldId);
      if (!already && saveRef.current.energy < target.unlockCost) return;

      persistSave((prev) => ({
        ...prev,
        currentWorldId: worldId,
        unlockedWorlds: already ? prev.unlockedWorlds : [...prev.unlockedWorlds, worldId],
        energy: already ? prev.energy : prev.energy - target.unlockCost,
        timeOfDay: target.defaultTimeOfDay,
      }));
      engineRef.current?.setWorld(worldId);
      setCodexOpen(false);
      setGameState('playing');
      engineRef.current?.setGameState('playing');
      const outfit = getOutfitForWorld(worldId);
      showToast(`Destination : ${target.name} · Tenue : ${outfit.name} · Arme : ${outfit.weaponName}`);
    },
    [persistSave, showToast]
  );

  const handleChallengeBoss = useCallback(
    (worldId: WorldId, isSupreme: boolean) => {
      if (!isSupreme && saveRef.current.currentWorldId !== worldId) {
        if (!saveRef.current.unlockedWorlds.includes(worldId)) return;
        persistSave((prev) => ({
          ...prev,
          currentWorldId: worldId,
          timeOfDay: WORLD_MAP[worldId].defaultTimeOfDay,
        }));
        engineRef.current?.setWorld(worldId);
      }
      engineRef.current?.summonBoss(isSupreme);
      setCodexOpen(false);
      setGameState('playing');
      engineRef.current?.setGameState('playing');
      showToast(isSupreme ? 'Boss Suprême invoqué : Chrono-Oméga !' : 'Combat de boss engagé !');
    },
    [persistSave, showToast]
  );

  const handleUpgradeWeapon = useCallback(
    (worldId: WorldId) => {
      const curLevel = clampWeaponLevel(saveRef.current.weaponLevels[worldId]);
      const cost = getWeaponUpgradeCost(curLevel);
      if (cost === null || saveRef.current.energy < cost) return;
      const nextLevel = curLevel + 1;
      const outfit = getOutfitForWorld(worldId);

      persistSave((prev) => {
        const nextLevels = { ...prev.weaponLevels, [worldId]: nextLevel };
        engineRef.current?.setWeaponLevels(nextLevels);
        return {
          ...prev,
          energy: prev.energy - cost,
          weaponLevels: nextLevels,
        };
      });
      showToast(`${outfit.weaponName} améliorée au Niv. ${nextLevel} !`);
    },
    [persistSave, showToast]
  );

  const handleToggleViewMode = useCallback(() => {
    const mode = engineRef.current?.toggleCameraViewMode();
    if (mode) {
      showToast(mode === 'paysage' ? 'Vue Paysage panoramique activée' : 'Vue standard activée');
    }
  }, [showToast]);

  const handleUnlockTech = useCallback(
    (techId: TechId) => {
      const tech = TECHNOLOGIES.find((t) => t.id === techId);
      if (!tech) return;
      const check = canUnlockTech(tech, saveRef.current.unlockedTechs, saveRef.current.energy);
      if (!check.ok) return;

      persistSave((prev) => {
        const nextTechs = [...prev.unlockedTechs, techId];
        engineRef.current?.setUnlockedTechs(nextTechs);
        return {
          ...prev,
          unlockedTechs: nextTechs,
          energy: prev.energy - tech.cost,
        };
      });
      showToast(`Technologie débloquée : ${tech.name}`);
    },
    [persistSave, showToast]
  );

  const handlePickStoryChoice = useCallback(
    (chapterId: string, chapterTitle: string, choice: StoryChoice) => {
      persistSave((prev) => {
        if (prev.storyHistory.some((h) => h.chapterId === chapterId)) return prev;
        return {
          ...prev,
          energy: prev.energy + 25,
          xp: prev.xp + 60,
          storyHistory: [
            ...prev.storyHistory,
            {
              chapterId,
              chapterTitle,
              choiceId: choice.id,
              label: choice.label,
              trait: choice.trait,
            },
          ],
        };
      });
      showToast(`Choix enregistré : ${choice.label} (+25 énergie)`);
    },
    [persistSave, showToast]
  );

  const handleChangeQuality = useCallback(
    (tier: QualityTier) => {
      persistSave((prev) => ({ ...prev, quality: tier }));
      engineRef.current?.setQuality(tier);
      showToast(`Qualité : ${tier}`);
    },
    [persistSave, showToast]
  );

  const handleChangeTimeOfDay = useCallback(
    (hour: number, autoCycle: boolean) => {
      persistSave((prev) => ({ ...prev, timeOfDay: hour, autoCycleTime: autoCycle }));
      engineRef.current?.setTimeOfDay(hour, autoCycle);
    },
    [persistSave]
  );

  const handleToggleMute = useCallback(() => {
    persistSave((prev) => {
      const next = !prev.muted;
      engineRef.current?.setMuted(next);
      return { ...prev, muted: next };
    });
  }, [persistSave]);

  const handleLoadGlb = useCallback(async (file: File) => {
    if (!engineRef.current) return;
    await engineRef.current.loadCustomHeroGlb(file);
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = clearSave();
    setSave(fresh);
    engineRef.current?.setUnlockedTechs([]);
    engineRef.current?.resetProgress();
    engineRef.current?.setWorld('present');
    engineRef.current?.setQuality(fresh.quality);
    showToast('Sauvegarde réinitialisée.');
  }, [showToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (viewMode === 'atelier') {
        if (e.key.toLowerCase() === 'h') setDockOpen((p) => !p);
        if (e.key.toLowerCase() === 'c') setAtStyle((p) => (p === 'sculpte' ? 'cubique' : 'sculpte'));
        if (e.key.toLowerCase() === 'm') handleToggleMute();
        if (e.key === '1') setAtCharId('kael');
        if (e.key === '2') setAtCharId('lyra');
        if (e.key === '3') setAtCharId('torg');
        if (e.key === '4') setAtCharId('sora');
        return;
      }

      if (gameState === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        handleTogglePause();
        return;
      }
      if (e.code === 'KeyJ') {
        if (codexOpen) handleCloseCodex();
        else handleOpenCodex('eras');
        return;
      }
      if (e.code === 'KeyM') handleToggleMute();
      if (e.code === 'KeyT' && gameState === 'playing') {
        const curH = engineRef.current ? engineRef.current.getTimeOfDay() : hud.timeOfDay;
        handleChangeTimeOfDay((curH + 4) % 24, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    gameState,
    codexOpen,
    hud.timeOfDay,
    handleStart,
    handleTogglePause,
    handleOpenCodex,
    handleCloseCodex,
    handleToggleMute,
    handleChangeTimeOfDay,
  ]);

  const activeWorld = WORLD_MAP[save.currentWorldId];
  const questDone = save.completedQuests.includes(activeWorld.quest.id);

  // Atelier 3D state memo
  const atelierChar = CHARACTER_MAP[atCharId];
  const atelierSceneState = useMemo<SceneState>(
    () => ({
      mode: 'atelier',
      characterId: atCharId,
      finish: atFinish,
      pose: atPose,
      lighting: atLighting,
      style: atStyle,
      cameraPreset: atCam,
      autoRotate: atAutoRot,
      muted: save.muted,
      accentHex: `#${atelierChar.palette.accent.toString(16).padStart(6, '0')}`,
    }),
    [atCharId, atFinish, atPose, atLighting, atStyle, atCam, atAutoRot, save.muted, atelierChar]
  );

  if (viewMode === 'atelier') {
    return (
      <main className="relative w-full h-full overflow-hidden bg-[#12151c]">
        <AtelierViewport sceneState={atelierSceneState} />

        <div className="fixed top-0 inset-x-0 z-20 flex items-start justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-5 pointer-events-none">
          <div>
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-[0.06em] text-[#f3efe6]">
              Atelier Sculpté 3D
            </h1>
            <p className="text-xs sm:text-sm text-[#e6c47e] font-medium">
              {atelierChar.name} · <span className="text-[#cbd5e1]">{atelierChar.title}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setViewMode('game')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#e0ae52] text-[#11151d] text-xs font-semibold hover:bg-[#edbf68]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Retour au Jeu 3D
            </button>
            <button
              type="button"
              onClick={() => setAtStyle((p) => (p === 'sculpte' ? 'cubique' : 'sculpte'))}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#cfa455]/35 bg-[rgba(18,22,29,0.92)] text-xs text-[#f3efe6]"
            >
              <Layers className="w-3.5 h-3.5" />
              {atStyle === 'sculpte' ? 'Sculpté' : 'Cubique'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAtAutoRot((p) => !p);
                setAtCam('hero');
              }}
              aria-label="Recentrer"
              className="w-9 h-9 rounded-lg border border-[#cfa455]/30 bg-[rgba(18,22,29,0.92)] flex items-center justify-center text-[#f3efe6]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label="Son"
              className="w-9 h-9 rounded-lg border border-[#cfa455]/30 bg-[rgba(18,22,29,0.92)] flex items-center justify-center text-[#f3efe6]"
            >
              {save.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <ControlDock
          open={dockOpen}
          onToggleOpen={() => setDockOpen((p) => !p)}
          characterId={atCharId}
          onSelectCharacter={setAtCharId}
          style={atStyle}
          onSelectStyle={setAtStyle}
          finish={atFinish}
          onSelectFinish={setAtFinish}
          pose={atPose}
          onSelectPose={setAtPose}
          lighting={atLighting}
          onSelectLighting={setAtLighting}
          cameraPreset={atCam}
          onSelectCamera={setAtCam}
        />
        <OfflineIndicator />
      </main>
    );
  }

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0c111a]">
      {/* Isolated full-bleed WebGL 3D world mount */}
      <div ref={gameMountRef} className="w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c111a] text-center p-6">
          <div className="max-w-sm space-y-2">
            <h2 className="font-display text-xl font-bold text-[#e5be73]">
              Contexte WebGL interrompu
            </h2>
            <p className="text-sm text-[#cbd5e1]">
              Rechargez la page pour relancer le moteur 3D.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen over live city camera tour */}
      {gameState === 'title' && (
        <TitleOverlay
          onStart={handleStart}
          onOpenAtelier={() => setViewMode('atelier')}
          worldName={activeWorld.name}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState === 'playing' && (
        <GameHud
          world={activeWorld}
          hud={hud}
          energy={save.energy}
          xp={save.xp}
          questDone={questDone}
          muted={save.muted}
          onOpenCodex={() => handleOpenCodex('eras')}
          onOpenWeapons={() => handleOpenCodex('weapons')}
          onToggleViewMode={handleToggleViewMode}
          onPause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onVirtualMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
          onVirtualJump={() => engineRef.current?.triggerVirtualJump()}
          onVirtualAttack={() => engineRef.current?.triggerVirtualAttack()}
          onVirtualThrow={() => engineRef.current?.triggerVirtualThrow()}
          onVirtualInteract={() => engineRef.current?.triggerVirtualInteract()}
        />
      )}

      {/* Pause & Game Over Modal */}
      {(gameState === 'paused' || gameState === 'gameover') && !codexOpen && (
        <PauseModal
          mode={gameState}
          worldName={activeWorld.name}
          energy={save.energy}
          xp={save.xp}
          unlockedCount={save.unlockedWorlds.length}
          onResume={handleTogglePause}
          onRestart={() => engineRef.current?.respawnPlayer()}
          onTitle={() => {
            setGameState('title');
            engineRef.current?.setGameState('title');
          }}
          onOpenAtelier={() => setViewMode('atelier')}
        />
      )}

      {/* Atlas & Codex Drawer (Époques, Planètes, Tech, Histoire, Fichiers GLB, Paramètres) */}
      <CodexDrawer
        open={codexOpen}
        initialTab={codexTab}
        onClose={handleCloseCodex}
        currentWorldId={save.currentWorldId}
        unlockedWorlds={save.unlockedWorlds}
        unlockedTechs={save.unlockedTechs}
        completedQuests={save.completedQuests}
        openedTreasures={save.openedTreasures}
        defeatedBosses={save.defeatedBosses}
        weaponLevels={save.weaponLevels}
        storyHistory={save.storyHistory}
        energy={save.energy}
        quality={save.quality}
        timeOfDay={hud.timeOfDay}
        autoCycleTime={save.autoCycleTime}
        customGlbName={hud.customGlbName}
        onTravelWorld={handleTravelWorld}
        onChallengeBoss={handleChallengeBoss}
        onUpgradeWeapon={handleUpgradeWeapon}
        onUnlockTech={handleUnlockTech}
        onPickStoryChoice={handlePickStoryChoice}
        onChangeQuality={handleChangeQuality}
        onChangeTimeOfDay={handleChangeTimeOfDay}
        onLoadGlbFile={handleLoadGlb}
        onClearGlb={() => engineRef.current?.clearCustomHeroGlb()}
        onResetSave={handleResetSave}
        onOpenAtelier={() => {
          setCodexOpen(false);
          setViewMode('atelier');
        }}
      />

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed left-1/2 -translate-x-1/2 z-50 max-w-[calc(100%-24px)] md:max-w-[420px] text-center leading-snug px-4 py-2 rounded-lg border border-[#e0ae52]/50 bg-[rgba(12,17,26,0.95)] text-xs font-semibold text-[#f8f3e8] shadow-xl pointer-events-none ${
            hud.activeBoss ? 'top-20 md:top-16' : 'bottom-6'
          }`}
        >
          {toast}
        </div>
      )}
      <OfflineIndicator />
    </main>
  );
}
