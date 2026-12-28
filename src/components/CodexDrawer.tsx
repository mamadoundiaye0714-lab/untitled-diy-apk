import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Compass,
  Cpu,
  Crown,
  FileBox,
  Gem,
  Globe2,
  Lock,
  Rocket,
  RotateCcw,
  Send,
  Settings2,
  Skull,
  Sparkles,
  Swords,
  Upload,
  X,
} from 'lucide-react';
import { EXPECTED_GLB_ASSETS } from '../game/assetManifest';
import { PWABuilderCard } from './PWABuilderCard';
import {
  MAX_WEAPON_LEVEL,
  clampWeaponLevel,
  computeWeaponStats,
  getOutfitForWorld,
  type ThrowableStyle,
} from '../game/eraOutfits';
import {
  TECH_SUPREME_BOSS,
  computeBossSummary,
  computeTreasureSummary,
  getBossForWorld,
  getTreasuresForWorld,
} from '../game/treasuresAndBosses';
import {
  TECHNOLOGIES,
  WORLDS,
  canUnlockTech,
  computePlayerStats,
  formatHour,
  type QualityTier,
  type TechId,
  type WorldId,
} from '../game/worldData';
import { STORY_CHAPTERS, type RecordedChoice, type StoryChoice } from '../story/storyData';

export type CodexTab = 'eras' | 'planets' | 'bosses' | 'weapons' | 'tech' | 'story' | 'assets' | 'settings';

const THROW_STYLE_LABELS: Record<ThrowableStyle, string> = {
  spear: 'Arc balistique',
  boomerang: 'Boomerang retour',
  baton: 'Arc électrique',
  blade: 'Lame tournoyante',
  orb: 'Orbe flottant',
};

interface CodexDrawerProps {
  open: boolean;
  initialTab?: CodexTab;
  onClose: () => void;
  currentWorldId: WorldId;
  unlockedWorlds: WorldId[];
  unlockedTechs: TechId[];
  completedQuests: string[];
  openedTreasures: string[];
  defeatedBosses: string[];
  weaponLevels: Partial<Record<WorldId, number>>;
  storyHistory: RecordedChoice[];
  energy: number;
  quality: QualityTier;
  timeOfDay: number;
  autoCycleTime: boolean;
  customGlbName: string | null;
  onTravelWorld: (worldId: WorldId) => void;
  onChallengeBoss: (worldId: WorldId, isSupreme: boolean) => void;
  onUpgradeWeapon: (worldId: WorldId) => void;
  onUnlockTech: (techId: TechId) => void;
  onPickStoryChoice: (chapterId: string, chapterTitle: string, choice: StoryChoice) => void;
  onChangeQuality: (tier: QualityTier) => void;
  onChangeTimeOfDay: (hour: number, autoCycle: boolean) => void;
  onLoadGlbFile: (file: File) => Promise<void>;
  onClearGlb: () => void;
  onResetSave: () => void;
  onOpenAtelier: () => void;
}

export function CodexDrawer({
  open,
  initialTab = 'eras',
  onClose,
  currentWorldId,
  unlockedWorlds,
  unlockedTechs,
  completedQuests,
  openedTreasures,
  defeatedBosses,
  weaponLevels,
  storyHistory,
  energy,
  quality,
  timeOfDay,
  autoCycleTime,
  customGlbName,
  onTravelWorld,
  onChallengeBoss,
  onUpgradeWeapon,
  onUnlockTech,
  onPickStoryChoice,
  onChangeQuality,
  onChangeTimeOfDay,
  onLoadGlbFile,
  onClearGlb,
  onResetSave,
  onOpenAtelier,
}: CodexDrawerProps) {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [glbStatus, setGlbStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const eras = WORLDS.filter((w) => w.kind === 'era');
  const planets = WORLDS.filter((w) => w.kind === 'planet');
  const treasureSummary = computeTreasureSummary(openedTreasures);
  const bossSummary = computeBossSummary(defeatedBosses);

  const tabs: Array<{ id: CodexTab; label: string; icon: typeof Globe2 }> = [
    { id: 'eras', label: 'Époques', icon: Clock },
    { id: 'planets', label: 'Planètes', icon: Rocket },
    { id: 'weapons', label: 'Armes & Forge', icon: Swords },
    { id: 'bosses', label: 'Trésors & Boss', icon: Crown },
    { id: 'tech', label: 'Technologies', icon: Cpu },
    { id: 'story', label: 'Histoire & Quêtes', icon: BookOpen },
    { id: 'assets', label: 'Fichiers GLB', icon: FileBox },
    { id: 'settings', label: 'Paramètres', icon: Settings2 },
  ];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGlbStatus('Chargement du modèle GLB...');
    try {
      await onLoadGlbFile(file);
      setGlbStatus(`Modèle actif : ${file.name}`);
    } catch {
      setGlbStatus('Impossible de lire ce fichier GLB.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atlas Temporel et Codex"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[rgba(5,9,18,0.72)]"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl border border-[#e0ae52]/35 bg-[#0e1420] text-[#f1ece1] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Globe2 className="w-5 h-5 text-[#38bdf8] shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-bold truncate">
              Atlas Temporel
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7dd3fc] tabular-nums ml-2">
              <Sparkles className="w-3.5 h-3.5" />
              {Math.round(energy)} énergie
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAtelier}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e0ae52]/35 text-xs font-medium text-[#e5be73] hover:bg-[#e0ae52]/10"
            >
              <Compass className="w-3.5 h-3.5" />
              Atelier 3D
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’Atlas"
              className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-[#cbd5e1] hover:text-white hover:border-[#e0ae52]/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-3 sm:px-5 py-2 border-b border-white/10 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#e0ae52] text-[#11151d] font-semibold'
                    : 'text-[#cbd5e1] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {(tab === 'eras' || tab === 'planets') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(tab === 'eras' ? eras : planets).map((w) => {
                const isUnlocked = unlockedWorlds.includes(w.id);
                const isCurrent = currentWorldId === w.id;
                const canAfford = energy >= w.unlockCost;
                const qDone = completedQuests.includes(w.quest.id);
                return (
                  <div
                    key={w.id}
                    className={`rounded-xl border p-4 flex flex-col gap-2.5 ${
                      isCurrent
                        ? 'border-[#e0ae52]/70 bg-[#172030]'
                        : 'border-white/12 bg-[#121927]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[#e5be73]">
                          {w.eraYear}
                        </div>
                        <h3 className="font-display text-base font-bold text-white">
                          {w.name}
                        </h3>
                      </div>
                      {qDone && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#4ade80] font-semibold">
                          <Check className="w-3.5 h-3.5" /> Quête finie
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">{w.description}</p>
                    <div className="text-[11px] font-medium text-[#7dd3fc]">
                      Tenue : {getOutfitForWorld(w.id).name} · Arme : {getOutfitForWorld(w.id).weaponName}
                    </div>
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[#94a3b8]">
                      {w.features.map((f) => (
                        <span key={f}>· {f}</span>
                      ))}
                    </div>
                    <div className="pt-2 mt-auto flex items-center justify-between gap-2 border-t border-white/10">
                      <span className="text-[11px] text-[#94a3b8]">
                        Repère : {w.landmarkName}
                      </span>
                      <button
                        type="button"
                        disabled={!isUnlocked && !canAfford}
                        onClick={() => onTravelWorld(w.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          isCurrent
                            ? 'bg-white/10 text-white'
                            : isUnlocked
                            ? 'bg-[#38bdf8] text-[#082032] hover:bg-[#7dd3fc]'
                            : canAfford
                            ? 'bg-[#e0ae52] text-[#11151d] hover:bg-[#edbf68]'
                            : 'bg-white/5 text-[#64748b] cursor-not-allowed'
                        }`}
                      >
                        {!isUnlocked && <Lock className="w-3 h-3" />}
                        {isCurrent
                          ? 'Sur place'
                          : isUnlocked
                          ? 'Voyager'
                          : `Découvrir (${w.unlockCost})`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bosses' && (
            <div className="space-y-4">
              {/* Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#fbbf24]/35 bg-[#171d2c] p-3.5 flex items-center gap-3">
                  <Gem className="w-5 h-5 text-[#fbbf24] shrink-0" />
                  <div>
                    <div className="text-[11px] text-[#94a3b8]">Trésors découverts</div>
                    <div className="text-base font-bold text-white tabular-nums">
                      {treasureSummary.found} / {treasureSummary.total}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#f97316]/35 bg-[#1b1620] p-3.5 flex items-center gap-3">
                  <Skull className="w-5 h-5 text-[#f97316] shrink-0" />
                  <div>
                    <div className="text-[11px] text-[#94a3b8]">Boss vaincus</div>
                    <div className="text-base font-bold text-white tabular-nums">
                      {bossSummary.worldDefeated} / {bossSummary.worldTotal}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#38bdf8]/35 bg-[#101e30] p-3.5 flex items-center gap-3">
                  <Cpu className="w-5 h-5 text-[#38bdf8] shrink-0" />
                  <div>
                    <div className="text-[11px] text-[#94a3b8]">Maîtrises technologiques</div>
                    <div className="text-base font-bold text-white tabular-nums">
                      {unlockedTechs.length} / {TECHNOLOGIES.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Supreme Tech Final Boss Card */}
              <div className="rounded-xl border border-[#fbbf24]/60 bg-[#1a1820] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#fbbf24]">
                    <Crown className="w-3.5 h-3.5" />
                    Boss Suprême des Technologies · {TECH_SUPREME_BOSS.maxHp} PV
                  </div>
                  <h3 className="font-display text-lg font-bold text-white mt-0.5">
                    {TECH_SUPREME_BOSS.name} — {TECH_SUPREME_BOSS.title}
                  </h3>
                  <p className="text-xs text-[#cbd5e1] mt-1">
                    Récompense : +{TECH_SUPREME_BOSS.rewardEnergy} énergie & +{TECH_SUPREME_BOSS.rewardXp} XP.
                    {bossSummary.supremeDefeated ? ' Déjà vaincu — revanche disponible !' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChallengeBoss(currentWorldId, true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#fbbf24] text-[#11151d] text-xs font-bold hover:bg-[#fcd34d] shrink-0"
                >
                  <Skull className="w-3.5 h-3.5" />
                  Invoquer ici
                </button>
              </div>

              {/* Per-World Treasures & Boss List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WORLDS.map((w) => {
                  const boss = getBossForWorld(w.id);
                  const trList = getTreasuresForWorld(w.id);
                  const foundHere = trList.filter((t) => openedTreasures.includes(t.id)).length;
                  const bossDown = defeatedBosses.includes(boss.id);
                  const unlocked = unlockedWorlds.includes(w.id);
                  return (
                    <div
                      key={w.id}
                      className="rounded-xl border border-white/12 bg-[#121927] p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold text-[#e5be73]">
                            {w.kind === 'planet' ? 'Planète' : 'Époque'} · {w.eraYear}
                          </div>
                          <h3 className="font-display text-base font-bold text-white">{w.name}</h3>
                        </div>
                        <span className="text-xs font-semibold text-[#fbbf24] inline-flex items-center gap-1 tabular-nums">
                          <Gem className="w-3.5 h-3.5" />
                          {foundHere}/{trList.length}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {trList.map((tr) => {
                          const got = openedTreasures.includes(tr.id);
                          return (
                            <div
                              key={tr.id}
                              className="flex items-start justify-between gap-2 text-xs rounded-md bg-white/5 px-2.5 py-1.5"
                            >
                              <div className="min-w-0">
                                <span className={`font-semibold ${got ? 'text-[#4ade80]' : 'text-[#f1ece1]'}`}>
                                  {tr.name}
                                </span>
                                <span className="block text-[11px] text-[#94a3b8] truncate">
                                  {got ? 'Trouvé' : tr.hint}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold uppercase text-[#fbbf24] shrink-0">
                                {got ? 'OK' : `+${tr.rewardEnergy}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-2.5 mt-auto border-t border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-white">
                            <Skull className={`w-3.5 h-3.5 ${bossDown ? 'text-[#4ade80]' : 'text-[#f97316]'}`} />
                            <span className="truncate">{boss.name}</span>
                          </div>
                          <div className="text-[11px] text-[#94a3b8]">
                            {boss.maxHp} PV · +{boss.rewardEnergy} énergie
                            {bossDown ? ' · Vaincu' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onChallengeBoss(w.id, false)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                            unlocked
                              ? 'bg-[#e14949] text-white hover:bg-[#ef5353]'
                              : 'bg-white/5 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          {!unlocked ? 'Monde verrouillé' : bossDown ? 'Revanche' : 'Affronter'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'weapons' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#e0ae52]/35 bg-[#121c2c] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbd5e1]">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-[#e5be73]" />
                  <span>
                    Forge temporelle : améliorez vos 8 armes jusqu’au <strong className="text-white">Niv. {MAX_WEAPON_LEVEL}</strong> (dégâts, portée & aura visuelle).
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[#7dd3fc] font-medium">
                  <Send className="w-3.5 h-3.5" />
                  Lancer en jeu : <strong className="text-white">[G]</strong> / Clic droit
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WORLDS.map((w) => {
                  const outfit = getOutfitForWorld(w.id);
                  const baseDmg = computePlayerStats(unlockedTechs).attackDamage;
                  const level = clampWeaponLevel(weaponLevels[w.id]);
                  const wStats = computeWeaponStats(baseDmg, level);
                  const isCurrent = currentWorldId === w.id;
                  const canAfford = wStats.nextCost !== null && energy >= wStats.nextCost;
                  return (
                    <div
                      key={w.id}
                      className={`rounded-xl border p-4 flex flex-col gap-3 ${
                        isCurrent
                          ? 'border-[#e0ae52]/70 bg-[#172234]'
                          : 'border-white/12 bg-[#121927]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold text-[#e5be73]">
                            {outfit.eraLabel}{isCurrent ? ' · Équipée' : ''}
                          </div>
                          <h3 className="font-display text-base font-bold text-white">
                            {outfit.weaponName}
                          </h3>
                        </div>
                        <span className="text-xs font-bold text-[#7dd3fc] tabular-nums">
                          Niv. {level}/{MAX_WEAPON_LEVEL}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5" aria-label={`Niveau ${level} sur ${MAX_WEAPON_LEVEL}`}>
                        {Array.from({ length: MAX_WEAPON_LEVEL }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 flex-1 rounded-full ${
                              idx < level
                                ? level >= 5
                                  ? 'bg-[#fbbf24]'
                                  : 'bg-[#38bdf8]'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-white/5 px-2.5 py-2">
                          <div className="text-[10px] text-[#94a3b8]">Mêlée</div>
                          <div className="font-bold text-white tabular-nums">{wStats.meleeDamage} dég.</div>
                        </div>
                        <div className="rounded-lg bg-white/5 px-2.5 py-2">
                          <div className="text-[10px] text-[#94a3b8]">Lancer ({THROW_STYLE_LABELS[outfit.throwStyle]})</div>
                          <div className="font-bold text-[#7dd3fc] tabular-nums">{wStats.throwDamage} dég.</div>
                        </div>
                      </div>

                      <div className="text-[11px] text-[#cbd5e1] flex items-center gap-1.5">
                        <Send className="w-3 h-3 text-[#38bdf8] shrink-0" />
                        <span>Objet lançable : <strong className="text-white">{outfit.throwableName}</strong></span>
                      </div>

                      <div className="pt-2 mt-auto border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#94a3b8]">
                          Portée +{wStats.reachBonus.toFixed(2)} m
                        </span>
                        <button
                          type="button"
                          disabled={wStats.isMax || !canAfford}
                          onClick={() => onUpgradeWeapon(w.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            wStats.isMax
                              ? 'bg-[#102420] text-[#4ade80] border border-[#4ade80]/40 cursor-default'
                              : canAfford
                              ? 'bg-[#e0ae52] text-[#11151d] hover:bg-[#edbf68]'
                              : 'bg-white/5 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          {wStats.isMax ? 'Niveau Max' : `Améliorer (${wStats.nextCost})`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'tech' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TECHNOLOGIES.map((tech) => {
                const unlocked = unlockedTechs.includes(tech.id);
                const check = canUnlockTech(tech, unlockedTechs, energy);
                return (
                  <div
                    key={tech.id}
                    className={`rounded-xl border p-4 flex flex-col gap-2 ${
                      unlocked
                        ? 'border-[#4ade80]/50 bg-[#102420]'
                        : 'border-white/12 bg-[#121927]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-[#e5be73] font-semibold">
                          {tech.eraLabel} · {tech.effectLabel}
                        </div>
                        <h3 className="font-display text-sm sm:text-base font-bold text-white">
                          {tech.name}
                        </h3>
                      </div>
                      {unlocked && (
                        <Check className="w-4 h-4 text-[#4ade80] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#cbd5e1]">{tech.description}</p>
                    <div className="pt-2 mt-auto flex items-center justify-between border-t border-white/10">
                      <span className="text-[11px] text-[#94a3b8]">
                        {unlocked ? 'Technologie active' : check.reason ?? `Coût : ${tech.cost} énergie`}
                      </span>
                      {!unlocked && (
                        <button
                          type="button"
                          disabled={!check.ok}
                          onClick={() => onUnlockTech(tech.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            check.ok
                              ? 'bg-[#e0ae52] text-[#11151d] hover:bg-[#edbf68]'
                              : 'bg-white/5 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          Débloquer ({tech.cost})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'story' && (
            <div className="space-y-4">
              {STORY_CHAPTERS.map((ch) => {
                const chosen = storyHistory.find((h) => h.chapterId === ch.id);
                return (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-white/12 bg-[#121927] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#e5be73] font-semibold">
                        Chapitre {ch.index} · {ch.eraLabel}
                      </span>
                      {chosen && (
                        <span className="text-[#4ade80] font-medium">
                          Choix : {chosen.label}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold">{ch.title}</h3>
                    <p className="text-xs text-[#cbd5e1] leading-relaxed">{ch.paragraphs[0]}</p>
                    {!chosen && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {ch.choices.map((choice) => (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => onPickStoryChoice(ch.id, ch.title, choice)}
                            className="text-left px-3 py-2 rounded-lg border border-[#e0ae52]/30 bg-[#182235] hover:border-[#e0ae52]/80 text-xs font-medium text-white"
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'assets' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#38bdf8]/35 bg-[#112033] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-sm text-white">
                    Tester un modèle GLB local pour le héros
                  </h3>
                  <p className="text-xs text-[#cbd5e1] mt-0.5">
                    Les remplaçants procéduraux s’affichent tant que vous n’avez pas fourni vos fichiers.
                    {customGlbName ? ` Modèle actif : ${customGlbName}.` : ''}
                  </p>
                  {glbStatus && (
                    <p className="text-xs text-[#7dd3fc] mt-1 font-medium">{glbStatus}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#38bdf8] text-[#082032] text-xs font-semibold hover:bg-[#7dd3fc]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Charger .GLB
                  </button>
                  {customGlbName && (
                    <button
                      type="button"
                      onClick={onClearGlb}
                      className="px-3 py-2 rounded-lg border border-white/20 text-xs text-white hover:bg-white/10"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#161f30] text-[#e5be73]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Fichier attendu</th>
                      <th className="px-3 py-2 font-semibold">Époque</th>
                      <th className="px-3 py-2 font-semibold">Source suggérée</th>
                      <th className="px-3 py-2 font-semibold">Rôle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-[#cbd5e1]">
                    {EXPECTED_GLB_ASSETS.map((a) => (
                      <tr key={a.filename} className="bg-[#101725]">
                        <td className="px-3 py-2 font-mono text-[11px] text-[#7dd3fc]">
                          {a.filename}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">{a.eraScope}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-[#94a3b8]">
                          {a.suggestedSource}
                        </td>
                        <td className="px-3 py-2">{a.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-5 max-w-xl">
              <div>
                <h3 className="text-sm font-semibold text-white mb-2">Qualité graphique</h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['basse', 'moyenne', 'haute'] as QualityTier[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeQuality(q)}
                      className={`py-2.5 rounded-lg border text-xs font-semibold capitalize transition-colors ${
                        quality === q
                          ? 'bg-[#e0ae52] border-[#e0ae52] text-[#11151d]'
                          : 'bg-[#131b2b] border-white/15 text-[#cbd5e1] hover:border-[#e0ae52]/60'
                      }`}
                    >
                      {q === 'basse' ? 'Basse (Rapide)' : q === 'moyenne' ? 'Moyenne (Ombres)' : 'Haute (Bloom)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="tod-slider" className="text-sm font-semibold text-white">
                    Cycle jour / nuit ({formatHour(timeOfDay)})
                  </label>
                  <button
                    type="button"
                    onClick={() => onChangeTimeOfDay(timeOfDay, !autoCycleTime)}
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                      autoCycleTime
                        ? 'border-[#38bdf8]/60 text-[#7dd3fc] bg-[#0e2a42]'
                        : 'border-white/20 text-[#94a3b8]'
                    }`}
                  >
                    {autoCycleTime ? 'Auto actif' : 'Manuel'}
                  </button>
                </div>
                <input
                  id="tod-slider"
                  type="range"
                  min={0}
                  max={23.9}
                  step={0.1}
                  value={timeOfDay}
                  onChange={(e) => onChangeTimeOfDay(Number(e.target.value), false)}
                  className="w-full accent-[#e0ae52]"
                />
                <div className="flex justify-between text-[11px] text-[#94a3b8] mt-1">
                  <span>Minuit</span>
                  <span>Aube</span>
                  <span>Midi</span>
                  <span>Crépuscule</span>
                  <span>Nuit</span>
                </div>
              </div>

              <PWABuilderCard />

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#94a3b8]">
                  Sauvegarde locale automatique dans votre navigateur.
                </p>
                <button
                  type="button"
                  onClick={onResetSave}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-400/40 text-xs font-semibold text-red-300 hover:bg-red-950/50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réinitialiser la sauvegarde
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
