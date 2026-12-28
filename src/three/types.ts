export type CharacterId = 'kael' | 'lyra' | 'torg' | 'sora';
export type FinishMode = 'peint' | 'argile' | 'bronze';
export type PoseMode = 'idle' | 'walk' | 'action';
export type LightingMode = 'atelier' | 'crepuscule' | 'lune';
export type SculptStyle = 'sculpte' | 'cubique';
export type CameraPreset = 'hero' | 'buste' | 'profil' | 'dos';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  title: string;
  era: string;
  heightMeters: number;
  silhouetteNote: string;
  palette: {
    skin: number;
    hair: number;
    primary: number;
    secondary: number;
    cloth: number;
    metal: number;
    accent: number;
    eye: number;
    leather: number;
  };
  proportions: {
    totalHeight: number;
    shoulderWidth: number;
    chestDepth: number;
    waistWidth: number;
    hipWidth: number;
    headRadius: number;
    limbScale: number;
    legLength: number;
    torsoHeight: number;
    armLength: number;
  };
}

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'kael',
    name: 'Kael',
    title: 'Voyageur du Temps',
    era: 'Ère Solaire',
    heightMeters: 1.84,
    silhouetteNote: 'Épaules athlétiques, visage sculpté, cape fluide et chronolame.',
    palette: {
      skin: 0xd09b74,
      hair: 0x2d1e17,
      primary: 0x1e354e,
      secondary: 0x162230,
      cloth: 0x731f24,
      metal: 0xc89a4b,
      accent: 0x52cbe8,
      eye: 0x357b99,
      leather: 0x3b261b,
    },
    proportions: {
      totalHeight: 1.84,
      shoulderWidth: 0.245,
      chestDepth: 0.145,
      waistWidth: 0.14,
      hipWidth: 0.165,
      headRadius: 0.112,
      limbScale: 1.04,
      legLength: 0.88,
      torsoHeight: 0.56,
      armLength: 0.61,
    },
  },
  {
    id: 'lyra',
    name: 'Lyra',
    title: 'Gardienne des Éons',
    era: 'Ère Astrale',
    heightMeters: 1.75,
    silhouetteNote: 'Taille élancée, drapé plissé, tresse courbe et astrolabe orbital.',
    palette: {
      skin: 0xdfb28f,
      hair: 0xc99f54,
      primary: 0xd8d1c5,
      secondary: 0x1e334a,
      cloth: 0x1f595e,
      metal: 0xd2a758,
      accent: 0xf4c978,
      eye: 0x3b8072,
      leather: 0x4b3426,
    },
    proportions: {
      totalHeight: 1.75,
      shoulderWidth: 0.195,
      chestDepth: 0.128,
      waistWidth: 0.112,
      hipWidth: 0.168,
      headRadius: 0.108,
      limbScale: 0.9,
      legLength: 0.86,
      torsoHeight: 0.51,
      armLength: 0.58,
    },
  },
  {
    id: 'torg',
    name: 'Torg',
    title: 'Colosse de Bronze',
    era: 'Ère des Forges',
    heightMeters: 2.02,
    silhouetteNote: 'Torse puissant, barbe tressée, épaulières bombées et hallebarde.',
    palette: {
      skin: 0xbe8964,
      hair: 0x3b261a,
      primary: 0x45332a,
      secondary: 0x261f1d,
      cloth: 0x6b3e1f,
      metal: 0xb68140,
      accent: 0xe6843c,
      eye: 0x704a26,
      leather: 0x2e1c12,
    },
    proportions: {
      totalHeight: 2.02,
      shoulderWidth: 0.315,
      chestDepth: 0.195,
      waistWidth: 0.208,
      hipWidth: 0.205,
      headRadius: 0.124,
      limbScale: 1.28,
      legLength: 0.9,
      torsoHeight: 0.65,
      armLength: 0.72,
    },
  },
  {
    id: 'sora',
    name: 'Sora',
    title: 'Éclaireuse d’Aube',
    era: 'Ère des Vents',
    heightMeters: 1.72,
    silhouetteNote: 'Capuche sculptée, écharpe au vent, jambières fines et arc recourbé.',
    palette: {
      skin: 0xc8906a,
      hair: 0x1b1615,
      primary: 0x2d4231,
      secondary: 0x1f2820,
      cloth: 0x99602b,
      metal: 0xbca068,
      accent: 0x76cc91,
      eye: 0x5c823e,
      leather: 0x3a2618,
    },
    proportions: {
      totalHeight: 1.72,
      shoulderWidth: 0.205,
      chestDepth: 0.128,
      waistWidth: 0.122,
      hipWidth: 0.158,
      headRadius: 0.106,
      limbScale: 0.92,
      legLength: 0.84,
      torsoHeight: 0.5,
      armLength: 0.57,
    },
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterSpec> = {
  kael: CHARACTERS[0],
  lyra: CHARACTERS[1],
  torg: CHARACTERS[2],
  sora: CHARACTERS[3],
};

export const FINISH_LABELS: Record<FinishMode, string> = {
  peint: 'Peint',
  argile: 'Argile',
  bronze: 'Bronze',
};

export const POSE_LABELS: Record<PoseMode, string> = {
  idle: 'Repos',
  walk: 'Marche',
  action: 'Action',
};

export const LIGHTING_LABELS: Record<LightingMode, string> = {
  atelier: 'Atelier',
  crepuscule: 'Crépuscule',
  lune: 'Lune',
};

export const CAMERA_LABELS: Record<CameraPreset, string> = {
  hero: 'Ensemble',
  buste: 'Buste',
  profil: 'Profil',
  dos: 'Dos',
};

export interface LightingConfig {
  bg: number;
  fog: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  rimPos: [number, number, number];
  fillColor: number;
  fillIntensity: number;
  exposure: number;
}

export const LIGHTING_PRESETS: Record<LightingMode, LightingConfig> = {
  atelier: {
    bg: 0x10131a,
    fog: 0x10131a,
    fogDensity: 0.082,
    keyColor: 0xffe4bc,
    keyIntensity: 2.9,
    keyPos: [3.8, 3.6, 2.4],
    hemiSky: 0x7692ba,
    hemiGround: 0x261d17,
    hemiIntensity: 0.42,
    rimColor: 0x99c8ff,
    rimIntensity: 2.45,
    rimPos: [-3.2, 2.9, -2.8],
    fillColor: 0x7d92b0,
    fillIntensity: 0.34,
    exposure: 1.0,
  },
  crepuscule: {
    bg: 0x181016,
    fog: 0x181016,
    fogDensity: 0.084,
    keyColor: 0xff9b54,
    keyIntensity: 3.1,
    keyPos: [4.4, 2.2, 2.2],
    hemiSky: 0x62507d,
    hemiGround: 0x2c1912,
    hemiIntensity: 0.38,
    rimColor: 0x669ef0,
    rimIntensity: 2.3,
    rimPos: [-3.2, 3.0, -2.8],
    fillColor: 0x6b526a,
    fillIntensity: 0.28,
    exposure: 1.02,
  },
  lune: {
    bg: 0x0b101b,
    fog: 0x0b101b,
    fogDensity: 0.086,
    keyColor: 0xbad6ff,
    keyIntensity: 2.35,
    keyPos: [-3.4, 4.2, 2.4],
    hemiSky: 0x3b5880,
    hemiGround: 0x11151d,
    hemiIntensity: 0.36,
    rimColor: 0xffbe73,
    rimIntensity: 2.6,
    rimPos: [3.4, 2.2, -2.6],
    fillColor: 0x4b658a,
    fillIntensity: 0.26,
    exposure: 1.04,
  },
};
