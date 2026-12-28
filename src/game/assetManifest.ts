/**
 * Manifeste des modèles GLB et textures PBR libres de droits attendus.
 * Aucun fichier n'est chargé automatiquement afin d'éviter toute erreur 404.
 * En attendant vos fichiers, le moteur génère des modèles et textures procédurales.
 * Vous pouvez aussi charger un fichier .glb local depuis l'onglet « Fichiers GLB ».
 */

export interface AssetEntry {
  slot: string;
  filename: string;
  category: 'personnage' | 'vehicule' | 'nature' | 'architecture' | 'texture';
  eraScope: string;
  suggestedSource: string;
  description: string;
}

export const EXPECTED_GLB_ASSETS: AssetEntry[] = [
  // Personnages
  {
    slot: 'hero',
    filename: '/assets/models/hero_chrono.glb',
    category: 'personnage',
    eraScope: 'Toutes époques',
    suggestedSource: 'Mixamo / Ready Player Me / Sketchfab CC0',
    description: 'Héros articulé avec animations Idle, Walk, Run, Jump et Attack.',
  },
  {
    slot: 'npc_present',
    filename: '/assets/models/npc_citizen.glb',
    category: 'personnage',
    eraScope: 'Présent',
    suggestedSource: 'Quaternius / Mixamo CC0',
    description: 'Passants urbains variés (manteau, sac à dos, tenues de ville).',
  },
  {
    slot: 'npc_prehistoire',
    filename: '/assets/models/npc_hunter.glb',
    category: 'personnage',
    eraScope: 'Préhistoire',
    suggestedSource: 'Sketchfab CC-BY / Quaternius',
    description: 'Chasseur et gardien vêtus de peaux tressées.',
  },
  {
    slot: 'npc_futur',
    filename: '/assets/models/npc_cyber.glb',
    category: 'personnage',
    eraScope: 'Futur & Planètes',
    suggestedSource: 'Quaternius Sci-Fi Kit CC0',
    description: 'Pilote et exobiologiste en combinaison pressurisée.',
  },
  // Véhicules
  {
    slot: 'car_present',
    filename: '/assets/models/car_sedan.glb',
    category: 'vehicule',
    eraScope: 'Présent',
    suggestedSource: 'Kenney Car Kit / Poly Pizza CC0',
    description: 'Berline moderne avec roues séparées et phares émissifs.',
  },
  {
    slot: 'hover_future',
    filename: '/assets/models/shuttle_hover.glb',
    category: 'vehicule',
    eraScope: 'Futur & Planètes',
    suggestedSource: 'Quaternius Space Pack CC0',
    description: 'Navette volante à propulseurs cyan pour les couloirs aériens.',
  },
  // Nature & Environnement
  {
    slot: 'tree_jungle',
    filename: '/assets/models/tree_palm_jungle.glb',
    category: 'nature',
    eraScope: 'Préhistoire',
    suggestedSource: 'Polyhaven / Quaternius Nature CC0',
    description: 'Palmiers et fougères géantes tropicaux.',
  },
  {
    slot: 'rock_volcano',
    filename: '/assets/models/volcano_basalt.glb',
    category: 'nature',
    eraScope: 'Préhistoire',
    suggestedSource: 'Polyhaven Rocks CC0',
    description: 'Rochers de basalte et parois de grotte volcanique.',
  },
  {
    slot: 'flora_alien',
    filename: '/assets/models/flora_biolum.glb',
    category: 'nature',
    eraScope: 'Sylvaria-Prime',
    suggestedSource: 'Sketchfab CC0',
    description: 'Champignons géants bioluminescents.',
  },
  // Architecture
  {
    slot: 'building_present',
    filename: '/assets/models/building_city_block.glb',
    category: 'architecture',
    eraScope: 'Présent',
    suggestedSource: 'Kenney City Kit Commercial CC0',
    description: 'Immeubles de centre-ville avec vitrines et terrasses.',
  },
  {
    slot: 'tower_future',
    filename: '/assets/models/tower_glass_neon.glb',
    category: 'architecture',
    eraScope: 'Futur',
    suggestedSource: 'Quaternius Sci-Fi Buildings CC0',
    description: 'Gratte-ciel de verre et façades à néons.',
  },
  {
    slot: 'temple_antiquity',
    filename: '/assets/models/temple_marble.glb',
    category: 'architecture',
    eraScope: 'Antiquité',
    suggestedSource: 'Sketchfab CC0 Classical Ruins',
    description: 'Colonnes doriques et fronton en marbre patiné.',
  },
  {
    slot: 'keep_medieval',
    filename: '/assets/models/castle_keep.glb',
    category: 'architecture',
    eraScope: 'Moyen Âge',
    suggestedSource: 'Kenney Castle Kit CC0',
    description: 'Donjon de pierre et pont-levis sur les douves.',
  },
  // Textures PBR
  {
    slot: 'tex_asphalt',
    filename: '/assets/textures/asphalt_albedo_normal_rough.jpg',
    category: 'texture',
    eraScope: 'Présent',
    suggestedSource: 'AmbientCG / Polyhaven CC0 (1K)',
    description: 'Jeu PBR route asphaltée (albedo sRGB, normal, roughness).',
  },
  {
    slot: 'tex_cobble',
    filename: '/assets/textures/stone_cobble_pbr.jpg',
    category: 'texture',
    eraScope: 'Antiquité & Moyen Âge',
    suggestedSource: 'AmbientCG / Polyhaven CC0 (1K)',
    description: 'Pavés anciens et pierre taillée pour les places et remparts.',
  },
  {
    slot: 'tex_water',
    filename: '/assets/textures/water_normal.png',
    category: 'texture',
    eraScope: 'Toutes époques',
    suggestedSource: 'Three.js examples / Polyhaven CC0',
    description: 'Normal map tileable pour les vagues et reflets de l’eau.',
  },
  {
    slot: 'tex_sky_hdri',
    filename: '/assets/textures/sky_day_1k.hdr',
    category: 'texture',
    eraScope: 'Optionnel',
    suggestedSource: 'Polyhaven HDRI CC0 (1K)',
    description: 'Carte d’environnement HDR pour reflets réalistes (remplacée par RoomEnvironment).',
  },
];
