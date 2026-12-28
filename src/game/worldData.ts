import type { CharacterId } from '../three/types';

export type WorldKind = 'era' | 'planet';

export type WorldId =
  | 'present'
  | 'prehistoire'
  | 'antiquite'
  | 'moyenage'
  | 'futur'
  | 'aurelia'
  | 'cryos'
  | 'sylvaria';

export type QualityTier = 'basse' | 'moyenne' | 'haute';

export type TechId =
  | 'silex'
  | 'astrolabe'
  | 'horlogerie'
  | 'optique'
  | 'ionique'
  | 'hypertemporel'
  | 'stellaire';

export interface WorldSpec {
  id: WorldId;
  kind: WorldKind;
  name: string;
  eraYear: string;
  tagline: string;
  description: string;
  heroPreset: CharacterId;
  unlockCost: number;
  defaultTimeOfDay: number; // 0..24
  accentHex: string;
  fogColorDay: number;
  fogColorNight: number;
  waterColor: number;
  hasWater: boolean;
  waterLevel: number;
  groundBaseColor: number;
  secondaryGroundColor: number;
  landmarkName: string;
  enemyArchetypes: Array<'chaser' | 'orbiter' | 'ranged'>;
  npcLabel: string;
  quest: {
    id: string;
    title: string;
    objective: string;
    targetCount: number;
    rewardEnergy: number;
    rewardXp: number;
    kind: 'collect' | 'defeat' | 'scan';
  };
  spawnPos: [number, number];
  portalPos: [number, number];
  features: string[];
}

export const WORLDS: WorldSpec[] = [
  {
    id: 'present',
    kind: 'era',
    name: 'Métropole du Présent',
    eraYear: '2026',
    tagline: 'Rues vivantes, vitrines, voitures, canal et passants',
    description:
      'Le cœur moderne de la faille temporelle. Parcourez les avenues, observez les véhicules et neutralisez les anomalies qui brouillent le réseau électrique.',
    heroPreset: 'kael',
    unlockCost: 0,
    defaultTimeOfDay: 10.5,
    accentHex: '#38bdf8',
    fogColorDay: 0xb7cce0,
    fogColorNight: 0x0b1220,
    waterColor: 0x164e63,
    hasWater: true,
    waterLevel: -0.22,
    groundBaseColor: 0x3b4048,
    secondaryGroundColor: 0x626b75,
    landmarkName: 'Tour Horloge Solaire',
    enemyArchetypes: ['chaser', 'ranged'],
    npcLabel: 'Citadin',
    quest: {
      id: 'q-present',
      title: 'Stabiliser le réseau',
      objective: 'Collecter 3 balises chrono dans l’avenue centrale',
      targetCount: 3,
      rewardEnergy: 60,
      rewardXp: 120,
      kind: 'collect',
    },
    spawnPos: [0, 12],
    portalPos: [-6.4, -14],
    features: ['Rues & trottoirs', 'Vitrines illuminées', 'Voitures animées', 'Canal réfléchissant', 'Passants'],
  },
  {
    id: 'prehistoire',
    kind: 'era',
    name: 'Vallée Préhistorique',
    eraYear: '−35 000',
    tagline: 'Jungle dense, volcan actif, rivière et grottes',
    description:
      'Une terre primitive baignée de brume chaude. Longez la rivière étincelante, approchez le volcan fumant et explorez la grotte éclairée au feu de bois.',
    heroPreset: 'torg',
    unlockCost: 0,
    defaultTimeOfDay: 8.5,
    accentHex: '#f97316',
    fogColorDay: 0xc2c9ad,
    fogColorNight: 0x18131a,
    waterColor: 0x1a5f63,
    hasWater: true,
    waterLevel: -0.35,
    groundBaseColor: 0x3e5232,
    secondaryGroundColor: 0x6b563c,
    landmarkName: 'Volcan Ignis',
    enemyArchetypes: ['chaser', 'orbiter'],
    npcLabel: 'Chasseur',
    quest: {
      id: 'q-prehistoire',
      title: 'Gardien de la grotte',
      objective: 'Récupérer 3 fragments d’obsidienne près de la rivière',
      targetCount: 3,
      rewardEnergy: 75,
      rewardXp: 140,
      kind: 'collect',
    },
    spawnPos: [0, 10],
    portalPos: [-12, -16],
    features: ['Jungle & palmiers', 'Volcan en éruption', 'Rivière vive', 'Grotte & feu de camp'],
  },
  {
    id: 'antiquite',
    kind: 'era',
    name: 'Citadelle d’Antiquité',
    eraYear: '−450',
    tagline: 'Colonnes de marbre, temple solaire et bassin sacré',
    description:
      'Un sanctuaire baigné de soleil doré où l’astrolabe mesure la course des étoiles. Protégez les bassins miroirs et les colonnades.',
    heroPreset: 'lyra',
    unlockCost: 40,
    defaultTimeOfDay: 14.5,
    accentHex: '#eab308',
    fogColorDay: 0xdccbb0,
    fogColorNight: 0x111528,
    waterColor: 0x14536a,
    hasWater: true,
    waterLevel: -0.18,
    groundBaseColor: 0xb6a382,
    secondaryGroundColor: 0x8f7e61,
    landmarkName: 'Grand Temple d’Héliopolis',
    enemyArchetypes: ['orbiter', 'ranged'],
    npcLabel: 'Érudit',
    quest: {
      id: 'q-antiquite',
      title: 'Alignement des éons',
      objective: 'Scanner 3 cadrans solaires sur l’esplanade',
      targetCount: 3,
      rewardEnergy: 90,
      rewardXp: 170,
      kind: 'scan',
    },
    spawnPos: [0, 14],
    portalPos: [0, -18],
    features: ['Temple à degrés', 'Colonnades doriques', 'Bassin réfléchissant', 'Braseros'],
  },
  {
    id: 'moyenage',
    kind: 'era',
    name: 'Bastion Médiéval',
    eraYear: '1340',
    tagline: 'Donjon de pierre, douves, marché et lanternes',
    description:
      'Entre pavés humides et échoppes à colombages, les chevaliers gardent l’horloge mécanique de la tour. Traversez le pont sur les douves.',
    heroPreset: 'kael',
    unlockCost: 60,
    defaultTimeOfDay: 16.5,
    accentHex: '#e11d48',
    fogColorDay: 0xbac4cc,
    fogColorNight: 0x0f1320,
    waterColor: 0x1c3f4d,
    hasWater: true,
    waterLevel: -0.45,
    groundBaseColor: 0x4b553b,
    secondaryGroundColor: 0x6c655c,
    landmarkName: 'Donjon du Sablier',
    enemyArchetypes: ['chaser', 'orbiter'],
    npcLabel: 'Villageois',
    quest: {
      id: 'q-moyenage',
      title: 'Les sceaux du donjon',
      objective: 'Vaincre 3 sentinelles de la faille',
      targetCount: 3,
      rewardEnergy: 105,
      rewardXp: 195,
      kind: 'defeat',
    },
    spawnPos: [0, 16],
    portalPos: [0, -18],
    features: ['Donjon fortifié', 'Douves réfléchissantes', 'Échoppes de marché', 'Bannières'],
  },
  {
    id: 'futur',
    kind: 'era',
    name: 'Néo-Horizon 2190',
    eraYear: '2190',
    tagline: 'Tours de verre, néons doux et véhicules volants',
    description:
      'Une métropole verticale étincelante d’acier et de verre. Des navettes tracent le ciel tandis que les noyaux ioniques alimentent la passerelle spatiale.',
    heroPreset: 'sora',
    unlockCost: 80,
    defaultTimeOfDay: 20.5,
    accentHex: '#22d3ee',
    fogColorDay: 0xaec9de,
    fogColorNight: 0x080f24,
    waterColor: 0x0f2d47,
    hasWater: true,
    waterLevel: -0.2,
    groundBaseColor: 0x1e293b,
    secondaryGroundColor: 0x334155,
    landmarkName: 'Flèche Quantique',
    enemyArchetypes: ['orbiter', 'ranged'],
    npcLabel: 'Pilote',
    quest: {
      id: 'q-futur',
      title: 'Ascension orbitale',
      objective: 'Activer 3 relais ioniques vers les planètes',
      targetCount: 3,
      rewardEnergy: 130,
      rewardXp: 240,
      kind: 'scan',
    },
    spawnPos: [0, 14],
    portalPos: [0, -18],
    features: ['Tours de verre', 'Néons & bloom', 'Véhicules volants', 'Miroir d’eau urbain'],
  },
  {
    id: 'aurelia',
    kind: 'planet',
    name: 'Aurelia-IV',
    eraYear: 'Planète · Secteur Sol',
    tagline: 'Dunes rouges, mesas antiques, monolithes et oasis',
    description:
      'Un monde désertique baigné par deux soleils cuivrés. D’anciens monolithes flottent au-dessus d’une oasis aux reflets d’or.',
    heroPreset: 'sora',
    unlockCost: 110,
    defaultTimeOfDay: 17.5,
    accentHex: '#fb923c',
    fogColorDay: 0xd99b72,
    fogColorNight: 0x261214,
    waterColor: 0x155e75,
    hasWater: true,
    waterLevel: -0.32,
    groundBaseColor: 0xb45d36,
    secondaryGroundColor: 0x8a3d24,
    landmarkName: 'Monolithe Solaire',
    enemyArchetypes: ['chaser', 'ranged'],
    npcLabel: 'Explorateur',
    quest: {
      id: 'q-aurelia',
      title: 'Échos d’Aurelia',
      objective: 'Collecter 3 cristaux de plasma solaire',
      targetCount: 3,
      rewardEnergy: 150,
      rewardXp: 280,
      kind: 'collect',
    },
    spawnPos: [0, 12],
    portalPos: [0, -16],
    features: ['Mesas & dunes', 'Monolithes flottants', 'Oasis miroir', 'Soleils jumeaux'],
  },
  {
    id: 'cryos',
    kind: 'planet',
    name: 'Cryos-9',
    eraYear: 'Lune glaciaire',
    tagline: 'Flèches de cristal, aurores boréales et lac gelé',
    description:
      'Une lune de glace balayée d’aurores cyan et émeraude. Des dômes scientifiques veillent sur un lac miroir d’eau profonde.',
    heroPreset: 'lyra',
    unlockCost: 140,
    defaultTimeOfDay: 22.0,
    accentHex: '#67e8f9',
    fogColorDay: 0xc2dceb,
    fogColorNight: 0x07192b,
    waterColor: 0x0c4a6e,
    hasWater: true,
    waterLevel: -0.25,
    groundBaseColor: 0xb8d4e6,
    secondaryGroundColor: 0x7ba5c2,
    landmarkName: 'Flèche Boréale',
    enemyArchetypes: ['orbiter', 'ranged'],
    npcLabel: 'Exobiologiste',
    quest: {
      id: 'q-cryos',
      title: 'Cœur de Cryos',
      objective: 'Vaincre 3 drones cryogéniques',
      targetCount: 3,
      rewardEnergy: 175,
      rewardXp: 320,
      kind: 'defeat',
    },
    spawnPos: [0, 12],
    portalPos: [0, -16],
    features: ['Flèches de glace', 'Dômes de recherche', 'Aurores dynamiques', 'Lac miroir'],
  },
  {
    id: 'sylvaria',
    kind: 'planet',
    name: 'Sylvaria-Prime',
    eraYear: 'Exoplanète vivante',
    tagline: 'Champignons géants, bassins bioluminescents et spores',
    description:
      'Un monde sauvage où la flore luit doucement au crépuscule. Les spores flottent autour de bassins émeraude abritant une énergie stellaire pure.',
    heroPreset: 'sora',
    unlockCost: 170,
    defaultTimeOfDay: 19.2,
    accentHex: '#4ade80',
    fogColorDay: 0x82b89a,
    fogColorNight: 0x061b18,
    waterColor: 0x0d5c4c,
    hasWater: true,
    waterLevel: -0.28,
    groundBaseColor: 0x1d4034,
    secondaryGroundColor: 0x2d6048,
    landmarkName: 'Grand Mycelium',
    enemyArchetypes: ['chaser', 'orbiter', 'ranged'],
    npcLabel: 'Botaniste',
    quest: {
      id: 'q-sylvaria',
      title: 'Symbiose stellaire',
      objective: 'Scanner 3 nœuds bioluminescents',
      targetCount: 3,
      rewardEnergy: 220,
      rewardXp: 400,
      kind: 'scan',
    },
    spawnPos: [0, 12],
    portalPos: [0, -16],
    features: ['Canopée bioluminescente', 'Spores lumineuses', 'Bassins émeraude', 'Bio-tours'],
  },
];

export const WORLD_MAP: Record<WorldId, WorldSpec> = WORLDS.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WorldId, WorldSpec>
);

export interface TechSpec {
  id: TechId;
  name: string;
  eraId: WorldId;
  eraLabel: string;
  cost: number;
  effectLabel: string;
  description: string;
  requires?: TechId;
}

export const TECHNOLOGIES: TechSpec[] = [
  {
    id: 'silex',
    name: 'Feu & Silex taillé',
    eraId: 'prehistoire',
    eraLabel: 'Préhistoire',
    cost: 25,
    effectLabel: '+25% dégâts de mêlée',
    description: 'La maîtrise de la pierre et du feu renforce la lame du Voyageur.',
  },
  {
    id: 'astrolabe',
    name: 'Bronze & Astrolabe',
    eraId: 'antiquite',
    eraLabel: 'Antiquité',
    cost: 45,
    effectLabel: '+25 PV maximum',
    description: 'Les alliages antiques et la géométrie céleste renforcent votre égide.',
    requires: 'silex',
  },
  {
    id: 'horlogerie',
    name: 'Horlogerie mécanique',
    eraId: 'moyenage',
    eraLabel: 'Moyen Âge',
    cost: 65,
    effectLabel: '+18% vitesse de course',
    description: 'Des rouages de précision démultiplient votre agilité et vos esquives.',
    requires: 'astrolabe',
  },
  {
    id: 'optique',
    name: 'Électronique & Optique',
    eraId: 'present',
    eraLabel: 'Présent',
    cost: 80,
    effectLabel: 'Régénération + portée scan',
    description: 'Le réseau moderne restaure lentement l’énergie entre deux combats.',
    requires: 'horlogerie',
  },
  {
    id: 'ionique',
    name: 'Propulsion ionique',
    eraId: 'futur',
    eraLabel: 'Futur',
    cost: 110,
    effectLabel: 'Double saut actif',
    description: 'Des propulseurs légers permettent un second saut en plein vol.',
    requires: 'optique',
  },
  {
    id: 'hypertemporel',
    name: 'Saut hyper-temporel',
    eraId: 'aurelia',
    eraLabel: 'Aurelia-IV',
    cost: 140,
    effectLabel: '+35% énergie gagnée',
    description: 'Canalise les portails planétaires pour amplifier chaque relique.',
    requires: 'ionique',
  },
  {
    id: 'stellaire',
    name: 'Synthèse stellaire',
    eraId: 'sylvaria',
    eraLabel: 'Sylvaria-Prime',
    cost: 190,
    effectLabel: 'Chronolame transcendée',
    description: 'Fusionne l’énergie des huit mondes pour des attaques dévastatrices.',
    requires: 'hypertemporel',
  },
];

export interface SkyLightingState {
  sunElevationDeg: number; // -30..80
  sunAzimuthDeg: number;
  dayFactor: number; // 0 = full night, 1 = full day
  twilightFactor: number; // peaks around sunrise/sunset
  sunColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  keyIntensity: number;
  hemiIntensity: number;
  fogColor: number;
  exposure: number;
  lampGlow: number; // 0..1
  timeLabel: string;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: number, hexB: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const ar = (hexA >> 16) & 255;
  const ag = (hexA >> 8) & 255;
  const ab = hexA & 255;
  const br = (hexB >> 16) & 255;
  const bg = (hexB >> 8) & 255;
  const bb = hexB & 255;
  const r = Math.round(ar + (br - ar) * c);
  const g = Math.round(ag + (bg - ag) * c);
  const b = Math.round(ab + (bb - ab) * c);
  return (r << 16) | (g << 8) | b;
}

export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Computes physically coherent sun elevation, warm/cool lighting contrast,
 * horizon fog matching, and lamp glow from time-of-day (0..24h).
 */
export function computeSkyState(hour: number, world: WorldSpec): SkyLightingState {
  const h = ((hour % 24) + 24) % 24;
  // Sun peaks at 12:30, sets ~19:00, rises ~06:00
  const sunRad = ((h - 6) / 24) * Math.PI * 2;
  const sinEl = Math.sin(sunRad);
  const sunElevationDeg = sinEl * 68;
  const sunAzimuthDeg = 120 + (h / 24) * 180;

  const dayFactor = Math.max(0, Math.min(1, (sinEl + 0.14) / 0.52));
  const twilightFactor = Math.max(0, 1 - Math.abs(sinEl) / 0.28) * (sinEl > -0.25 ? 1 : 0);

  const daySun = 0xfff1d6;
  const sunsetSun = 0xff8a4c;
  const moonLight = 0x9ec5ff;
  const sunColor =
    dayFactor < 0.25
      ? lerpHex(moonLight, sunsetSun, dayFactor / 0.25)
      : lerpHex(sunsetSun, daySun, Math.min(1, (dayFactor - 0.2) / 0.65));

  const hemiSkyColor = lerpHex(0x1f3154, 0x8fb5de, dayFactor);
  const hemiGroundColor = lerpHex(0x12151f, world.groundBaseColor, dayFactor * 0.75 + 0.15);

  const keyIntensity = lerpNum(0.52, 2.75, dayFactor) + twilightFactor * 0.45;
  const hemiIntensity = lerpNum(0.24, 0.78, dayFactor);

  const sunsetFog = world.id === 'aurelia' ? 0xd98456 : 0xb87366;
  let fogColor = lerpHex(world.fogColorNight, world.fogColorDay, dayFactor);
  if (twilightFactor > 0.05) {
    fogColor = lerpHex(fogColor, sunsetFog, twilightFactor * 0.55);
  }

  const exposure = lerpNum(1.06, 1.02, dayFactor);
  const lampGlow = Math.max(0, Math.min(1, 1 - dayFactor * 1.25 + 0.15));

  const timeLabel =
    h >= 5.5 && h < 8.5
      ? 'Aube'
      : h >= 8.5 && h < 17
      ? 'Jour'
      : h >= 17 && h < 20.5
      ? 'Crépuscule'
      : 'Nuit';

  return {
    sunElevationDeg,
    sunAzimuthDeg,
    dayFactor,
    twilightFactor,
    sunColor,
    hemiSkyColor,
    hemiGroundColor,
    keyIntensity,
    hemiIntensity,
    fogColor,
    exposure,
    lampGlow,
    timeLabel,
  };
}

export function computePlayerStats(unlockedTechs: TechId[]) {
  const has = (id: TechId) => unlockedTechs.includes(id);
  return {
    maxHp: has('astrolabe') ? 125 : 100,
    attackDamage: has('silex') ? (has('stellaire') ? 55 : 32) : 25,
    sprintMult: has('horlogerie') ? 1.18 : 1.0,
    regenPerSec: has('optique') ? 2.5 : 0,
    maxJumps: has('ionique') ? 2 : 1,
    energyGainMult: has('hypertemporel') ? 1.35 : 1.0,
    hasStellarAura: has('stellaire'),
  };
}

export function canUnlockTech(
  tech: TechSpec,
  unlockedTechs: TechId[],
  energy: number
): { ok: boolean; reason?: string } {
  if (unlockedTechs.includes(tech.id)) {
    return { ok: false, reason: 'Déjà débloquée' };
  }
  if (tech.requires && !unlockedTechs.includes(tech.requires)) {
    const req = TECHNOLOGIES.find((t) => t.id === tech.requires);
    return { ok: false, reason: `Requiert : ${req?.name ?? tech.requires}` };
  }
  if (energy < tech.cost) {
    return { ok: false, reason: `Manque ${tech.cost - energy} énergie` };
  }
  return { ok: true };
}
