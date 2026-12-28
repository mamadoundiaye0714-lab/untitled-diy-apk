import { groundHeightAt } from './physics';
import type { TechId, WorldId } from './worldData';

export type TreasureRarity = 'rare' | 'epique' | 'relique';

export interface TreasureSpec {
  id: string;
  worldId: WorldId;
  name: string;
  hint: string;
  rarity: TreasureRarity;
  rewardEnergy: number;
  rewardXp: number;
  techBonusId?: TechId;
  x: number;
  z: number;
}

export type BossArchetype =
  | 'mech_walker'
  | 'magma_golem'
  | 'solar_sphinx'
  | 'knight_lord'
  | 'quantum_seraph'
  | 'dune_leviathan'
  | 'frost_dragon'
  | 'spore_guardian'
  | 'supreme_omega';

export interface BossSpec {
  id: string;
  worldId: WorldId | 'supreme';
  archetype: BossArchetype;
  name: string;
  title: string;
  maxHp: number;
  rewardEnergy: number;
  rewardXp: number;
  primaryColor: number;
  accentColor: number;
  scale: number;
  linkedTechId?: TechId;
  spawnPos: [number, number];
  moveSpeed: number;
  slamDamage: number;
  projDamage: number;
}

export interface BossRuntimeState {
  id: string;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  yaw: number;
  aiState: 'idle' | 'chase' | 'windup_slam' | 'slam' | 'volley' | 'recover' | 'ko';
  timer: number;
  hitFlash: number;
  koTimer: number;
  defeated: boolean;
  isSupreme: boolean;
}

export const WORLD_TREASURES: TreasureSpec[] = [
  // PRÉSENT
  {
    id: 'tr-present-1',
    worldId: 'present',
    name: 'Coffre du Canal',
    hint: 'Près du pont et de l’eau à l’est de l’avenue',
    rarity: 'rare',
    rewardEnergy: 35,
    rewardXp: 70,
    x: 11.2,
    z: 6.5,
  },
  {
    id: 'tr-present-2',
    worldId: 'present',
    name: 'Valise de l’Horloger',
    hint: 'Cachée derrière les arbres à gauche de la tour',
    rarity: 'epique',
    rewardEnergy: 50,
    rewardXp: 95,
    techBonusId: 'optique',
    x: -10.0,
    z: -21.5,
  },
  {
    id: 'tr-present-3',
    worldId: 'present',
    name: 'Caisse Optique Prototypée',
    hint: 'Près des vitrines sud-ouest de la métropole',
    rarity: 'relique',
    rewardEnergy: 65,
    rewardXp: 120,
    x: -9.8,
    z: 19.5,
  },

  // PRÉHISTOIRE
  {
    id: 'tr-prehistoire-1',
    worldId: 'prehistoire',
    name: 'Coffre de la Grotte',
    hint: 'À côté du feu de camp à l’ouest',
    rarity: 'rare',
    rewardEnergy: 40,
    rewardXp: 75,
    x: -12.0,
    z: 6.0,
  },
  {
    id: 'tr-prehistoire-2',
    worldId: 'prehistoire',
    name: 'Relique du Silex Ardant',
    hint: 'Au pied des pentes du volcan vers le nord-est',
    rarity: 'relique',
    rewardEnergy: 60,
    rewardXp: 110,
    techBonusId: 'silex',
    x: 12.5,
    z: -16.5,
  },
  {
    id: 'tr-prehistoire-3',
    worldId: 'prehistoire',
    name: 'Trésor des Berges Sauvages',
    hint: 'Le long de la rivière à l’est',
    rarity: 'epique',
    rewardEnergy: 50,
    rewardXp: 90,
    x: 15.0,
    z: 8.5,
  },

  // ANTIQUITÉ
  {
    id: 'tr-antiquite-1',
    worldId: 'antiquite',
    name: 'Urne d’Or Dorique',
    hint: 'Sous la colonnade ouest de l’esplanade',
    rarity: 'rare',
    rewardEnergy: 45,
    rewardXp: 85,
    x: -12.5,
    z: 4.5,
  },
  {
    id: 'tr-antiquite-2',
    worldId: 'antiquite',
    name: 'Coffret de l’Astrolabe',
    hint: 'Près des marches du Grand Temple',
    rarity: 'relique',
    rewardEnergy: 70,
    rewardXp: 130,
    techBonusId: 'astrolabe',
    x: 11.5,
    z: -12.0,
  },
  {
    id: 'tr-antiquite-3',
    worldId: 'antiquite',
    name: 'Trésor du Bassin Sacré',
    hint: 'Au bord de l’eau miroir au sud-est',
    rarity: 'epique',
    rewardEnergy: 55,
    rewardXp: 105,
    x: 13.5,
    z: 10.5,
  },

  // MOYEN ÂGE
  {
    id: 'tr-moyenage-1',
    worldId: 'moyenage',
    name: 'Coffre des Douves',
    hint: 'Le long du rempart ouest au-dessus de l’eau',
    rarity: 'rare',
    rewardEnergy: 50,
    rewardXp: 95,
    x: -11.5,
    z: 9.0,
  },
  {
    id: 'tr-moyenage-2',
    worldId: 'moyenage',
    name: 'Écrin des Engrenages',
    hint: 'Près de la tour de l’horloge au nord-est',
    rarity: 'relique',
    rewardEnergy: 75,
    rewardXp: 140,
    techBonusId: 'horlogerie',
    x: 12.0,
    z: -11.5,
  },
  {
    id: 'tr-moyenage-3',
    worldId: 'moyenage',
    name: 'Bourse Royale du Marché',
    hint: 'Derrière les étals à l’est de la place',
    rarity: 'epique',
    rewardEnergy: 60,
    rewardXp: 115,
    x: 11.0,
    z: 8.0,
  },

  // FUTUR
  {
    id: 'tr-futur-1',
    worldId: 'futur',
    name: 'Capsule Ionique Alpha',
    hint: 'Entre les tours néon à l’ouest de l’esplanade',
    rarity: 'rare',
    rewardEnergy: 60,
    rewardXp: 115,
    x: -11.8,
    z: 5.5,
  },
  {
    id: 'tr-futur-2',
    worldId: 'futur',
    name: 'Module de Propulsion',
    hint: 'Sous la Flèche Quantique côté est',
    rarity: 'relique',
    rewardEnergy: 90,
    rewardXp: 170,
    techBonusId: 'ionique',
    x: 11.5,
    z: -13.0,
  },
  {
    id: 'tr-futur-3',
    worldId: 'futur',
    name: 'Coffre du Miroir Urbain',
    hint: 'Près du bassin réfléchissant au sud',
    rarity: 'epique',
    rewardEnergy: 75,
    rewardXp: 135,
    x: 12.8,
    z: 9.5,
  },

  // AURELIA-IV
  {
    id: 'tr-aurelia-1',
    worldId: 'aurelia',
    name: 'Cache des Dunes Cuivrées',
    hint: 'À l’ouest parmi les formations rocheuses rouges',
    rarity: 'rare',
    rewardEnergy: 70,
    rewardXp: 130,
    x: -12.5,
    z: 6.5,
  },
  {
    id: 'tr-aurelia-2',
    worldId: 'aurelia',
    name: 'Relique Hyper-Temporelle',
    hint: 'Près de l’ombre du Monolithe Solaire',
    rarity: 'relique',
    rewardEnergy: 105,
    rewardXp: 195,
    techBonusId: 'hypertemporel',
    x: 12.5,
    z: -12.5,
  },
  {
    id: 'tr-aurelia-3',
    worldId: 'aurelia',
    name: 'Coffre de l’Oasis d’Or',
    hint: 'Au bord du bassin sous les deux soleils',
    rarity: 'epique',
    rewardEnergy: 85,
    rewardXp: 155,
    x: 10.5,
    z: 9.5,
  },

  // CRYOS-9
  {
    id: 'tr-cryos-1',
    worldId: 'cryos',
    name: 'Malle Boréale Gelée',
    hint: 'Entre les flèches de cristal à l’ouest',
    rarity: 'rare',
    rewardEnergy: 80,
    rewardXp: 150,
    x: -13.0,
    z: 5.0,
  },
  {
    id: 'tr-cryos-2',
    worldId: 'cryos',
    name: 'Boîtier Cryo-Scientifique',
    hint: 'À côté du dôme de recherche est',
    rarity: 'epique',
    rewardEnergy: 95,
    rewardXp: 175,
    x: 13.0,
    z: -10.5,
  },
  {
    id: 'tr-cryos-3',
    worldId: 'cryos',
    name: 'Écrin des Aurores',
    hint: 'Près de la berge sud-est du lac gelé',
    rarity: 'relique',
    rewardEnergy: 115,
    rewardXp: 210,
    x: 11.5,
    z: 10.5,
  },

  // SYLVARIA-PRIME
  {
    id: 'tr-sylvaria-1',
    worldId: 'sylvaria',
    name: 'Coffre des Spores d’Émeraude',
    hint: 'Sous les champignons géants à l’ouest',
    rarity: 'rare',
    rewardEnergy: 90,
    rewardXp: 170,
    x: -12.0,
    z: 6.0,
  },
  {
    id: 'tr-sylvaria-2',
    worldId: 'sylvaria',
    name: 'Graine de Synthèse Stellaire',
    hint: 'Proche du Grand Mycelium au nord-est',
    rarity: 'relique',
    rewardEnergy: 135,
    rewardXp: 250,
    techBonusId: 'stellaire',
    x: 12.0,
    z: -11.5,
  },
  {
    id: 'tr-sylvaria-3',
    worldId: 'sylvaria',
    name: 'Relique Bioluminescente',
    hint: 'Près des bassins émeraude au sud-est',
    rarity: 'epique',
    rewardEnergy: 110,
    rewardXp: 205,
    x: 13.5,
    z: 8.5,
  },
];

export const WORLD_BOSSES: BossSpec[] = [
  {
    id: 'boss-present',
    worldId: 'present',
    archetype: 'mech_walker',
    name: 'Sentinelle Volt-01',
    title: 'Mécha du Réseau Urbain',
    maxHp: 220,
    rewardEnergy: 90,
    rewardXp: 220,
    primaryColor: 0x38bdf8,
    accentColor: 0xf59e0b,
    scale: 1.0,
    linkedTechId: 'optique',
    spawnPos: [0, -18.5],
    moveSpeed: 3.1,
    slamDamage: 18,
    projDamage: 11,
  },
  {
    id: 'boss-prehistoire',
    worldId: 'prehistoire',
    archetype: 'magma_golem',
    name: 'Titan d’Obsidienne',
    title: 'Golem du Volcan Ignis',
    maxHp: 260,
    rewardEnergy: 110,
    rewardXp: 260,
    primaryColor: 0xf97316,
    accentColor: 0xef4444,
    scale: 1.12,
    linkedTechId: 'silex',
    spawnPos: [3, -15.5],
    moveSpeed: 2.9,
    slamDamage: 20,
    projDamage: 12,
  },
  {
    id: 'boss-antiquite',
    worldId: 'antiquite',
    archetype: 'solar_sphinx',
    name: 'Colosse d’Héliopolis',
    title: 'Gardien Ailé du Temple Solaire',
    maxHp: 300,
    rewardEnergy: 130,
    rewardXp: 310,
    primaryColor: 0xeab308,
    accentColor: 0xfff3b0,
    scale: 1.15,
    linkedTechId: 'astrolabe',
    spawnPos: [0, -10.5],
    moveSpeed: 3.0,
    slamDamage: 20,
    projDamage: 13,
  },
  {
    id: 'boss-moyenage',
    worldId: 'moyenage',
    archetype: 'knight_lord',
    name: 'Chevalier du Sablier',
    title: 'Seigneur Cuirassé du Donjon',
    maxHp: 340,
    rewardEnergy: 150,
    rewardXp: 350,
    primaryColor: 0xe11d48,
    accentColor: 0xd9a84e,
    scale: 1.18,
    linkedTechId: 'horlogerie',
    spawnPos: [0, -10.5],
    moveSpeed: 3.5,
    slamDamage: 22,
    projDamage: 13,
  },
  {
    id: 'boss-futur',
    worldId: 'futur',
    archetype: 'quantum_seraph',
    name: 'Archonte Quantique',
    title: 'Séraphin Cyber de Néo-Horizon',
    maxHp: 390,
    rewardEnergy: 185,
    rewardXp: 420,
    primaryColor: 0x22d3ee,
    accentColor: 0xa855f7,
    scale: 1.2,
    linkedTechId: 'ionique',
    spawnPos: [0, -10.5],
    moveSpeed: 3.7,
    slamDamage: 24,
    projDamage: 14,
  },
  {
    id: 'boss-aurelia',
    worldId: 'aurelia',
    archetype: 'dune_leviathan',
    name: 'Souverain des Dunes',
    title: 'Monolithe Solaire d’Aurelia-IV',
    maxHp: 440,
    rewardEnergy: 210,
    rewardXp: 470,
    primaryColor: 0xfb923c,
    accentColor: 0xfde047,
    scale: 1.22,
    linkedTechId: 'hypertemporel',
    spawnPos: [0, -9.5],
    moveSpeed: 3.6,
    slamDamage: 25,
    projDamage: 15,
  },
  {
    id: 'boss-cryos',
    worldId: 'cryos',
    archetype: 'frost_dragon',
    name: 'Léviathan Boréal',
    title: 'Dragon de Cristal de Cryos-9',
    maxHp: 490,
    rewardEnergy: 240,
    rewardXp: 530,
    primaryColor: 0x67e8f9,
    accentColor: 0x34d399,
    scale: 1.26,
    spawnPos: [0, -9.5],
    moveSpeed: 3.5,
    slamDamage: 26,
    projDamage: 15,
  },
  {
    id: 'boss-sylvaria',
    worldId: 'sylvaria',
    archetype: 'spore_guardian',
    name: 'Cœur du Mycelium',
    title: 'Titan Fongique de Sylvaria',
    maxHp: 560,
    rewardEnergy: 290,
    rewardXp: 650,
    primaryColor: 0x4ade80,
    accentColor: 0x818cf8,
    scale: 1.3,
    linkedTechId: 'stellaire',
    spawnPos: [0, -9.5],
    moveSpeed: 3.6,
    slamDamage: 28,
    projDamage: 16,
  },
];

export const TECH_SUPREME_BOSS: BossSpec = {
  id: 'boss-supreme-omega',
  worldId: 'supreme',
  archetype: 'supreme_omega',
  name: 'Chrono-Oméga',
  title: 'Boss Suprême des Technologies',
  maxHp: 780,
  rewardEnergy: 450,
  rewardXp: 1200,
  primaryColor: 0xfbbf24,
  accentColor: 0x38bdf8,
  scale: 1.42,
  spawnPos: [0, -10.5],
  moveSpeed: 4.1,
  slamDamage: 30,
  projDamage: 17,
};

export function getTreasuresForWorld(worldId: WorldId): TreasureSpec[] {
  return WORLD_TREASURES.filter((t) => t.worldId === worldId);
}

export function getBossForWorld(worldId: WorldId): BossSpec {
  return WORLD_BOSSES.find((b) => b.worldId === worldId) ?? WORLD_BOSSES[0];
}

export function computeBossPhase(hp: number, maxHp: number): 1 | 2 {
  return hp <= maxHp * 0.5 ? 2 : 1;
}

export function computeTreasureSummary(openedIds: string[]): {
  found: number;
  total: number;
  ratio: number;
} {
  const valid = new Set(WORLD_TREASURES.map((t) => t.id));
  const found = openedIds.filter((id) => valid.has(id)).length;
  const total = WORLD_TREASURES.length;
  return { found, total, ratio: total > 0 ? found / total : 0 };
}

export function computeBossSummary(defeatedIds: string[]): {
  worldDefeated: number;
  worldTotal: number;
  supremeDefeated: boolean;
} {
  const valid = new Set(WORLD_BOSSES.map((b) => b.id));
  const worldDefeated = defeatedIds.filter((id) => valid.has(id)).length;
  return {
    worldDefeated,
    worldTotal: WORLD_BOSSES.length,
    supremeDefeated: defeatedIds.includes(TECH_SUPREME_BOSS.id),
  };
}

export interface BossStepResult {
  slamHitDamage: number;
  projectileDirs: Array<[number, number]>;
}

/**
 * Pure 2-phase boss AI state machine:
 * chase -> windup_slam (ground telegraph) -> slam (AoE ring) -> volley (radial burst) -> recover
 */
export function stepBossAI(
  b: BossRuntimeState,
  spec: BossSpec,
  playerX: number,
  playerZ: number,
  worldId: WorldId,
  dt: number
): BossStepResult {
  const res: BossStepResult = { slamHitDamage: 0, projectileDirs: [] };
  if (b.defeated || b.aiState === 'ko') {
    b.koTimer += dt;
    return res;
  }

  if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
  b.phase = computeBossPhase(b.hp, b.maxHp);

  const dx = playerX - b.x;
  const dz = playerZ - b.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const nx = dx / dist;
  const nz = dz / dist;
  const aggroRange = b.isSupreme ? 36 : 24;
  const speedMult = b.phase === 2 ? 1.28 : 1.0;

  if (b.aiState === 'idle') {
    if (dist < aggroRange) {
      b.aiState = 'chase';
      b.timer = 0.8;
    }
    return res;
  }

  b.yaw = Math.atan2(dx, dz);
  b.timer -= dt;

  if (b.aiState === 'chase') {
    const targetDist = 4.6;
    if (dist > targetDist) {
      b.x += nx * spec.moveSpeed * speedMult * dt;
      b.z += nz * spec.moveSpeed * speedMult * dt;
    }
    if (dist < 6.4 && b.timer <= 0) {
      b.aiState = 'windup_slam';
      b.timer = b.phase === 2 ? 0.68 : 0.92;
    } else if (dist >= 6.4 && b.timer <= 0) {
      b.aiState = 'volley';
      b.timer = 0.55;
      const count = b.phase === 2 ? 5 : 3;
      const baseAng = Math.atan2(dz, dx);
      const spread = b.phase === 2 ? 0.34 : 0.38;
      for (let i = 0; i < count; i++) {
        const a = baseAng + (i - (count - 1) / 2) * spread;
        res.projectileDirs.push([Math.cos(a), Math.sin(a)]);
      }
    }
  } else if (b.aiState === 'windup_slam') {
    if (b.timer <= 0) {
      b.aiState = 'slam';
      b.timer = 0.25;
      if (dist < 6.2) {
        res.slamHitDamage = b.phase === 2 ? Math.round(spec.slamDamage * 1.2) : spec.slamDamage;
      }
    }
  } else if (b.aiState === 'slam') {
    if (b.timer <= 0) {
      b.aiState = 'recover';
      b.timer = b.phase === 2 ? 0.55 : 0.85;
    }
  } else if (b.aiState === 'volley') {
    if (b.timer <= 0) {
      b.aiState = 'recover';
      b.timer = b.phase === 2 ? 0.65 : 1.0;
    }
  } else if (b.aiState === 'recover') {
    if (b.timer <= 0) {
      b.aiState = dist > aggroRange * 1.2 ? 'idle' : 'chase';
      b.timer = b.phase === 2 ? 1.1 : 1.6;
    }
  }

  // Keep boss within arena bounds & grounded
  b.x = Math.max(-44, Math.min(44, b.x));
  b.z = Math.max(-44, Math.min(44, b.z));
  b.y = groundHeightAt(worldId, b.x, b.z);
  return res;
}
