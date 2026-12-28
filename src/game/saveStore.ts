import type { RecordedChoice } from '../story/storyData';
import type { CharacterId } from '../three/types';
import type { QualityTier, TechId, WorldId } from './worldData';

export const SAVE_STORAGE_KEY = 'chrono_odyssee_3d_save_v2';

export interface SaveData {
  version: 2;
  currentWorldId: WorldId;
  unlockedWorlds: WorldId[];
  unlockedTechs: TechId[];
  questProgress: Record<string, number>;
  completedQuests: string[];
  openedTreasures: string[];
  defeatedBosses: string[];
  weaponLevels: Partial<Record<WorldId, number>>;
  storyHistory: RecordedChoice[];
  energy: number;
  xp: number;
  defeatedCount: number;
  heroId: CharacterId;
  quality: QualityTier;
  timeOfDay: number; // 0..24
  autoCycleTime: boolean;
  muted: boolean;
  savedAtIso: string;
}

export function createDefaultSave(): SaveData {
  return {
    version: 2,
    currentWorldId: 'present',
    unlockedWorlds: ['present', 'prehistoire'],
    unlockedTechs: [],
    questProgress: {},
    completedQuests: [],
    openedTreasures: [],
    defeatedBosses: [],
    weaponLevels: {},
    storyHistory: [],
    energy: 30,
    xp: 0,
    defeatedCount: 0,
    heroId: 'kael',
    quality: 'moyenne',
    timeOfDay: 10.5,
    autoCycleTime: true,
    muted: false,
    savedAtIso: new Date().toISOString(),
  };
}

export function normalizeSaveData(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<SaveData>;

  const validWorlds: WorldId[] = [
    'present',
    'prehistoire',
    'antiquite',
    'moyenage',
    'futur',
    'aurelia',
    'cryos',
    'sylvaria',
  ];
  const validTechs: TechId[] = [
    'silex',
    'astrolabe',
    'horlogerie',
    'optique',
    'ionique',
    'hypertemporel',
    'stellaire',
  ];
  const validQuality: QualityTier[] = ['basse', 'moyenne', 'haute'];
  const validHero: CharacterId[] = ['kael', 'lyra', 'torg', 'sora'];

  const currentWorldId = validWorlds.includes(r.currentWorldId as WorldId)
    ? (r.currentWorldId as WorldId)
    : 'present';

  const unlockedSet = new Set<WorldId>(['present', 'prehistoire']);
  if (Array.isArray(r.unlockedWorlds)) {
    for (const w of r.unlockedWorlds) {
      if (validWorlds.includes(w)) unlockedSet.add(w);
    }
  }
  unlockedSet.add(currentWorldId);

  const unlockedTechs = Array.isArray(r.unlockedTechs)
    ? Array.from(new Set(r.unlockedTechs.filter((t): t is TechId => validTechs.includes(t))))
    : [];

  const energy = Number.isFinite(r.energy) ? Math.max(0, Math.round(r.energy!)) : base.energy;
  const xp = Number.isFinite(r.xp) ? Math.max(0, Math.round(r.xp!)) : 0;
  const defeatedCount = Number.isFinite(r.defeatedCount)
    ? Math.max(0, Math.round(r.defeatedCount!))
    : 0;

  const questProgress: Record<string, number> = {};
  if (r.questProgress && typeof r.questProgress === 'object') {
    for (const [k, v] of Object.entries(r.questProgress)) {
      if (Number.isFinite(v)) questProgress[k] = Math.max(0, Math.round(v));
    }
  }

  const completedQuests = Array.isArray(r.completedQuests)
    ? Array.from(new Set(r.completedQuests.filter((q): q is string => typeof q === 'string')))
    : [];

  const openedTreasures = Array.isArray(r.openedTreasures)
    ? Array.from(new Set(r.openedTreasures.filter((t): t is string => typeof t === 'string')))
    : [];

  const defeatedBosses = Array.isArray(r.defeatedBosses)
    ? Array.from(new Set(r.defeatedBosses.filter((b): b is string => typeof b === 'string')))
    : [];

  const weaponLevels: Partial<Record<WorldId, number>> = {};
  if (r.weaponLevels && typeof r.weaponLevels === 'object') {
    for (const [k, v] of Object.entries(r.weaponLevels)) {
      if (validWorlds.includes(k as WorldId) && Number.isFinite(v)) {
        weaponLevels[k as WorldId] = Math.max(1, Math.min(5, Math.round(v as number)));
      }
    }
  }

  const storyHistory = Array.isArray(r.storyHistory) ? r.storyHistory : [];
  const quality = validQuality.includes(r.quality as QualityTier)
    ? (r.quality as QualityTier)
    : base.quality;
  const heroId = validHero.includes(r.heroId as CharacterId) ? (r.heroId as CharacterId) : 'kael';
  const timeOfDay = Number.isFinite(r.timeOfDay)
    ? ((r.timeOfDay! % 24) + 24) % 24
    : base.timeOfDay;

  return {
    version: 2,
    currentWorldId,
    unlockedWorlds: Array.from(unlockedSet),
    unlockedTechs,
    questProgress,
    completedQuests,
    openedTreasures,
    defeatedBosses,
    weaponLevels,
    storyHistory,
    energy,
    xp,
    defeatedCount,
    heroId,
    quality,
    timeOfDay,
    autoCycleTime: typeof r.autoCycleTime === 'boolean' ? r.autoCycleTime : true,
    muted: typeof r.muted === 'boolean' ? r.muted : false,
    savedAtIso: typeof r.savedAtIso === 'string' ? r.savedAtIso : new Date().toISOString(),
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return normalizeSaveData(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function writeSave(data: SaveData): void {
  try {
    const next: SaveData = { ...data, savedAtIso: new Date().toISOString() };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearSave(): SaveData {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultSave();
}
