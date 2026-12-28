import * as THREE from 'three';
import type { CharacterRig } from '../three/characterBuilder';
import type { CharacterSpec } from '../three/types';
import type { WorldId } from './worldData';

export type OutfitGearKind =
  | 'urban'
  | 'primal'
  | 'antiquity'
  | 'medieval'
  | 'futuristic'
  | 'desert'
  | 'arctic'
  | 'sylvan';

export type ThrowableStyle = 'spear' | 'boomerang' | 'baton' | 'blade' | 'orb';

export const MAX_WEAPON_LEVEL = 5;

export interface EraOutfitSpec {
  worldId: WorldId;
  name: string;
  weaponName: string;
  throwableName: string;
  throwStyle: ThrowableStyle;
  throwColor: number;
  eraLabel: string;
  description: string;
  gearKind: OutfitGearKind;
  palette: {
    primary: number;
    secondary: number;
    cloth: number;
    metal: number;
    accent: number;
    leather: number;
  };
  showCape: boolean;
}

export const ERA_OUTFITS: Record<WorldId, EraOutfitSpec> = {
  present: {
    worldId: 'present',
    name: 'Veste Urbaine 2026',
    weaponName: 'Matraque Électrique',
    throwableName: 'Bâton Arc-Voltaïque',
    throwStyle: 'baton',
    throwColor: 0x38bdf8,
    eraLabel: 'Présent',
    description: 'Veste technique anthracite, écharpe citadine et sac à bandoulière moderne.',
    gearKind: 'urban',
    palette: {
      primary: 0x263242,
      secondary: 0x1e2530,
      cloth: 0x3b82f6,
      metal: 0x94a3b8,
      accent: 0x38bdf8,
      leather: 0x2d2420,
    },
    showCape: false,
  },
  prehistoire: {
    worldId: 'prehistoire',
    name: 'Tunique de Chasseur Primal',
    weaponName: 'Lance d’Obsidienne',
    throwableName: 'Javelot d’Obsidienne',
    throwStyle: 'spear',
    throwColor: 0xf97316,
    eraLabel: 'Préhistoire',
    description: 'Peaux tannées, col de fourrure épais, os sculptés et bandoulière tribale.',
    gearKind: 'primal',
    palette: {
      primary: 0x6e472b,
      secondary: 0x3b2619,
      cloth: 0x8c5a32,
      metal: 0xd6c7b2,
      accent: 0xf97316,
      leather: 0x422616,
    },
    showCape: true,
  },
  antiquite: {
    worldId: 'antiquite',
    name: 'Armure d’Héliopolis',
    weaponName: 'Lance Solaire',
    throwableName: 'Javelot Solaire',
    throwStyle: 'spear',
    throwColor: 0xfacc15,
    eraLabel: 'Antiquité',
    description: 'Tunique d’ivoire, bronze martelé, couronne de laurier et disque solaire.',
    gearKind: 'antiquity',
    palette: {
      primary: 0xded6c5,
      secondary: 0x8c6d42,
      cloth: 0x14536a,
      metal: 0xd9a84e,
      accent: 0xfacc15,
      leather: 0x5c3c24,
    },
    showCape: true,
  },
  moyenage: {
    worldId: 'moyenage',
    name: 'Armure du Chevalier',
    weaponName: 'Épée Longue Royale',
    throwableName: 'Dague de Jet Royale',
    throwStyle: 'blade',
    throwColor: 0xe5be73,
    eraLabel: 'Moyen Âge',
    description: 'Cuirasse d’acier, tabard cramoisi, épaulières gravées et heaume à crête.',
    gearKind: 'medieval',
    palette: {
      primary: 0x475569,
      secondary: 0x1f2937,
      cloth: 0x8f1d2c,
      metal: 0xcbd5e1,
      accent: 0xe5be73,
      leather: 0x3a2419,
    },
    showCape: true,
  },
  futur: {
    worldId: 'futur',
    name: 'Exo-Combinaison Ionique',
    weaponName: 'Sabre à Plasma Ionique',
    throwableName: 'Disque Plasma Boomerang',
    throwStyle: 'boomerang',
    throwColor: 0x22d3ee,
    eraLabel: 'Futur 2190',
    description: 'Alliage blanc titane, visière holographique, rail dorsal néon et propulseurs.',
    gearKind: 'futuristic',
    palette: {
      primary: 0xdbeafe,
      secondary: 0x0f172a,
      cloth: 0x0ea5e9,
      metal: 0x38bdf8,
      accent: 0x22d3ee,
      leather: 0x1e293b,
    },
    showCape: false,
  },
  aurelia: {
    worldId: 'aurelia',
    name: 'Manteau du Nomade Solaire',
    weaponName: 'Khopesh Solaire',
    throwableName: 'Khopesh Boomerang',
    throwStyle: 'boomerang',
    throwColor: 0xfb923c,
    eraLabel: 'Aurelia-IV',
    description: 'Draperies ocre résistantes au sable, cuivres martelés et cellules solaires.',
    gearKind: 'desert',
    palette: {
      primary: 0xb45d36,
      secondary: 0x4a2a1d,
      cloth: 0xd97706,
      metal: 0xd9a05b,
      accent: 0xfde047,
      leather: 0x5e3422,
    },
    showCape: true,
  },
  cryos: {
    worldId: 'cryos',
    name: 'Parka Boréale',
    weaponName: 'Lance de Givre Boréal',
    throwableName: 'Javelot de Givre',
    throwStyle: 'spear',
    throwColor: 0x67e8f9,
    eraLabel: 'Cryos-9',
    description: 'Combinaison thermique polaire, col givré blanc, visière cyan et pack chauffant.',
    gearKind: 'arctic',
    palette: {
      primary: 0xe2eef7,
      secondary: 0x1e3a5f,
      cloth: 0x0ea5e9,
      metal: 0xbae6fd,
      accent: 0x67e8f9,
      leather: 0x28374a,
    },
    showCape: true,
  },
  sylvaria: {
    worldId: 'sylvaria',
    name: 'Parure de la Sylve',
    weaponName: 'Bâton du Mycelium',
    throwableName: 'Orbe de Spores',
    throwStyle: 'orb',
    throwColor: 0x4ade80,
    eraLabel: 'Sylvaria-Prime',
    description: 'Tunique émeraude vivante, feuilles luminescentes et lanterne de spores.',
    gearKind: 'sylvan',
    palette: {
      primary: 0x1d4d3e,
      secondary: 0x142b24,
      cloth: 0x10b981,
      metal: 0x6ee7b7,
      accent: 0x4ade80,
      leather: 0x3b2c20,
    },
    showCape: true,
  },
};

export const ALL_ERA_OUTFITS: EraOutfitSpec[] = Object.values(ERA_OUTFITS);

export function getOutfitForWorld(worldId: WorldId): EraOutfitSpec {
  return ERA_OUTFITS[worldId] ?? ERA_OUTFITS.present;
}

const WEAPON_UPGRADE_COSTS = [40, 75, 120, 180];
const WEAPON_MELEE_BONUS = [0, 8, 18, 30, 45];

export function clampWeaponLevel(level: number | undefined): number {
  if (!Number.isFinite(level)) return 1;
  return Math.max(1, Math.min(MAX_WEAPON_LEVEL, Math.round(level as number)));
}

export function getWeaponUpgradeCost(currentLevel: number): number | null {
  const lvl = clampWeaponLevel(currentLevel);
  if (lvl >= MAX_WEAPON_LEVEL) return null;
  return WEAPON_UPGRADE_COSTS[lvl - 1];
}

export function computeWeaponStats(baseMeleeDamage: number, level: number) {
  const lvl = clampWeaponLevel(level);
  const meleeBonus = WEAPON_MELEE_BONUS[lvl - 1];
  const meleeDamage = baseMeleeDamage + meleeBonus;
  const throwDamage = Math.max(12, Math.round(meleeDamage * 0.92));
  const reachBonus = (lvl - 1) * 0.25;
  const glowIntensity = 0.65 + (lvl - 1) * 0.55;
  return {
    level: lvl,
    meleeBonus,
    meleeDamage,
    throwDamage,
    reachBonus,
    glowIntensity,
    isMax: lvl >= MAX_WEAPON_LEVEL,
    nextCost: getWeaponUpgradeCost(lvl),
  };
}

/**
 * Produces a character spec with the era outfit palette cleanly applied
 * while preserving the sculpted hero's face, skin, eyes, hair, and proportions.
 */
export function applyOutfitToCharacterSpec(
  baseSpec: CharacterSpec,
  outfit: EraOutfitSpec
): CharacterSpec {
  return {
    ...baseSpec,
    palette: {
      ...baseSpec.palette,
      primary: outfit.palette.primary,
      secondary: outfit.palette.secondary,
      cloth: outfit.palette.cloth,
      metal: outfit.palette.metal,
      accent: outfit.palette.accent,
      leather: outfit.palette.leather,
    },
  };
}

/**
 * Attaches sculpted era-specific 3D accessories (fur mantle, solar crest, medieval helm,
 * jetpack & cyber visor, desert pack, arctic parka rim, urban backpack, bioluminescent leaves)
 * directly to the hero's articulated rig joints so they animate naturally with every action.
 */
export function attachEraOutfitGear(
  rig: CharacterRig,
  outfit: EraOutfitSpec,
  weaponLevel = 1
): () => void {
  const lvl = clampWeaponLevel(weaponLevel);
  const disposables: Array<{ dispose: () => void }> = [];
  const attached: Array<{ parent: THREE.Object3D; child: THREE.Object3D }> = [];

  const reg = <T extends THREE.Object3D>(parent: THREE.Object3D, child: T): T => {
    parent.add(child);
    attached.push({ parent, child });
    return child;
  };
  const mat = (opts: THREE.MeshStandardMaterialParameters | THREE.MeshPhysicalMaterialParameters, phys = false) => {
    const m = phys ? new THREE.MeshPhysicalMaterial(opts) : new THREE.MeshStandardMaterial(opts);
    disposables.push(m);
    return m;
  };
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    disposables.push(geo);
    const ms = new THREE.Mesh(geo, m);
    ms.castShadow = true;
    return ms;
  };

  // Toggle base cape according to era silhouette
  if (rig.cape) {
    rig.cape.visible = outfit.showCape;
  }

  // Hide the base weapon so the era-appropriate weapon sits cleanly in rightHand
  const hiddenWeapons: THREE.Object3D[] = [];
  for (const child of rig.rightHand.children) {
    if (child.name === 'defaultWeapon') {
      child.visible = false;
      hiddenWeapons.push(child);
    }
  }

  const primaryMat = mat({ color: outfit.palette.primary, roughness: 0.65, metalness: 0.15 });
  const clothMat = mat({ color: outfit.palette.cloth, roughness: 0.8 });
  const metalMat = mat({ color: outfit.palette.metal, metalness: 0.88, roughness: 0.24 }, true);
  const accentMat = mat({
    color: outfit.palette.accent,
    emissive: new THREE.Color(outfit.palette.accent),
    emissiveIntensity: outfit.gearKind === 'futuristic' || outfit.gearKind === 'sylvan' ? 1.7 : 0.7,
    roughness: 0.18,
  });

  if (outfit.gearKind === 'urban') {
    // Sleek commuter backpack + blue trim strap + headphones band
    const pack = mesh(new THREE.BoxGeometry(0.28, 0.34, 0.13), primaryMat);
    pack.position.set(0, 0.26, -0.17);
    const stripe = mesh(new THREE.BoxGeometry(0.24, 0.04, 0.02), accentMat);
    stripe.position.set(0, 0.34, -0.24);
    const hood = mesh(new THREE.TorusGeometry(0.145, 0.042, 8, 20), clothMat);
    hood.rotation.x = Math.PI / 2;
    hood.position.set(0, 0.49, -0.02);
    reg(rig.spine, pack);
    reg(rig.spine, stripe);
    reg(rig.spine, hood);
  } else if (outfit.gearKind === 'primal') {
    // Thick fur shoulder mantle + bone necklace + tribal fur cuffs
    const furMat = mat({ color: 0xb08b64, roughness: 0.96 });
    const boneMat = mat({ color: 0xe7dec8, roughness: 0.55 });
    const collar = mesh(new THREE.TorusGeometry(0.21, 0.068, 10, 18), furMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.47, -0.02);
    collar.scale.set(1.15, 0.9, 1.0);
    reg(rig.spine, collar);

    // Bone/fang trophies dangling on front chest
    for (let i = -2; i <= 2; i++) {
      const fang = mesh(new THREE.ConeGeometry(0.018, 0.075, 6), boneMat);
      fang.rotation.x = Math.PI;
      fang.position.set(i * 0.042, 0.41 - Math.abs(i) * 0.012, 0.145);
      reg(rig.spine, fang);
    }
    const strap = mesh(new THREE.BoxGeometry(0.06, 0.48, 0.31), mat({ color: 0x3b2214, roughness: 0.88 }));
    strap.position.set(0, 0.25, 0);
    strap.rotation.z = 0.55;
    reg(rig.spine, strap);
  } else if (outfit.gearKind === 'antiquity') {
    // Golden solar laurel crown + floating dorsal sun disc
    const laurel = mesh(new THREE.TorusGeometry(0.125, 0.018, 8, 24), metalMat);
    laurel.rotation.x = Math.PI / 2 - 0.18;
    laurel.position.set(0, 0.085, 0.0);
    reg(rig.head, laurel);

    const disc = mesh(new THREE.TorusGeometry(0.26, 0.024, 10, 28), metalMat);
    disc.position.set(0, 0.36, -0.18);
    const core = mesh(new THREE.OctahedronGeometry(0.09, 0), accentMat);
    core.position.set(0, 0.36, -0.18);
    reg(rig.spine, disc);
    reg(rig.spine, core);
  } else if (outfit.gearKind === 'medieval') {
    // Iron crested knight helm brow + crimson plume + broad steel shoulder plates
    const brow = mesh(new THREE.CylinderGeometry(0.132, 0.138, 0.08, 16, 1, true), metalMat);
    brow.position.set(0, 0.065, 0);
    const crest = mesh(new THREE.BoxGeometry(0.036, 0.14, 0.22), clothMat);
    crest.position.set(0, 0.165, -0.02);
    reg(rig.head, brow);
    reg(rig.head, crest);

    const plateGeo = new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    disposables.push(plateGeo);
    const lp = new THREE.Mesh(plateGeo, metalMat);
    lp.position.set(-0.02, 0.02, 0);
    lp.rotation.z = 0.45;
    const rp = new THREE.Mesh(plateGeo, metalMat);
    rp.position.set(0.02, 0.02, 0);
    rp.rotation.z = -0.45;
    reg(rig.leftShoulder, lp);
    reg(rig.rightShoulder, rp);
  } else if (outfit.gearKind === 'futuristic') {
    // Holographic cyber visor + twin ion jetpack thrusters + dorsal energy spine
    const visor = mesh(new THREE.BoxGeometry(0.22, 0.055, 0.11), accentMat);
    visor.position.set(0, 0.02, 0.095);
    reg(rig.head, visor);

    const rail = mesh(new THREE.BoxGeometry(0.09, 0.38, 0.1), primaryMat);
    rail.position.set(0, 0.27, -0.17);
    reg(rig.spine, rail);

    for (const sx of [-0.14, 0.14]) {
      const pod = mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.32, 12), mat({ color: 0x1e293b, metalness: 0.8, roughness: 0.28 }));
      pod.position.set(sx, 0.28, -0.18);
      pod.rotation.x = 0.14;
      const nozzle = mesh(new THREE.CircleGeometry(0.052, 12), accentMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(sx, 0.115, -0.2);
      reg(rig.spine, pod);
      reg(rig.spine, nozzle);
    }
  } else if (outfit.gearKind === 'desert') {
    // Solar nomad wrap + twin copper sun canisters on back
    const wrap = mesh(new THREE.TorusGeometry(0.132, 0.036, 8, 20), clothMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.07, 0);
    reg(rig.head, wrap);

    const scarf = mesh(new THREE.TorusGeometry(0.165, 0.048, 8, 18), clothMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.47, 0);
    reg(rig.spine, scarf);

    for (const sx of [-0.1, 0.1]) {
      const can = mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.34, 10), metalMat);
      can.position.set(sx, 0.26, -0.16);
      const glow = mesh(new THREE.CylinderGeometry(0.051, 0.051, 0.06, 10), accentMat);
      glow.position.set(sx, 0.32, -0.16);
      reg(rig.spine, can);
      reg(rig.spine, glow);
    }
  } else if (outfit.gearKind === 'arctic') {
    // Frosted polar fur rim + heated cyan thermal pack + snow goggles
    const frostMat = mat({ color: 0xf1f5f9, roughness: 0.94 });
    const rim = mesh(new THREE.TorusGeometry(0.18, 0.056, 10, 20), frostMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.49, -0.02);
    reg(rig.spine, rim);

    const goggle = mesh(new THREE.BoxGeometry(0.21, 0.05, 0.1), accentMat);
    goggle.position.set(0, 0.025, 0.095);
    reg(rig.head, goggle);

    const pack = mesh(new THREE.BoxGeometry(0.26, 0.3, 0.13), primaryMat);
    pack.position.set(0, 0.27, -0.17);
    const bar = mesh(new THREE.BoxGeometry(0.06, 0.2, 0.03), accentMat);
    bar.position.set(0, 0.27, -0.24);
    reg(rig.spine, pack);
    reg(rig.spine, bar);
  } else if (outfit.gearKind === 'sylvan') {
    // Glowing emerald spore lantern + leaf crown + shoulder leaf crests
    const crown = mesh(new THREE.TorusGeometry(0.128, 0.016, 8, 22), accentMat);
    crown.rotation.x = Math.PI / 2 - 0.12;
    crown.position.set(0, 0.085, 0);
    reg(rig.head, crown);

    const lantern = mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
    lantern.position.set(0, 0.32, -0.2);
    const cage = mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 14), mat({ color: 0x3f6212, roughness: 0.85 }));
    cage.position.set(0, 0.32, -0.2);
    reg(rig.spine, lantern);
    reg(rig.spine, cage);

    for (const sx of [-1, 1]) {
      const leaf = mesh(new THREE.ConeGeometry(0.075, 0.2, 6), clothMat);
      leaf.position.set(sx * 0.26, 0.45, -0.02);
      leaf.rotation.z = sx * -0.85;
      reg(rig.spine, leaf);
    }
  }

  // Era-specific sculpted weapon mounted straight into rig.rightHand grip
  const weapon = new THREE.Group();
  weapon.position.set(0, -0.05, 0.04);
  weapon.rotation.x = Math.PI * 0.36;

  if (outfit.gearKind === 'urban') {
    // Tactical Electric Shock Baton
    const grip = mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 10), mat({ color: 0x111827, roughness: 0.78 }));
    const shaft = mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.62, 12), mat({ color: 0x1f2937, metalness: 0.72, roughness: 0.32 }));
    shaft.position.y = 0.4;
    const tip = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12), accentMat);
    tip.position.y = 0.72;
    const ring1 = mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 14), accentMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 0.56;
    weapon.add(grip, shaft, tip, ring1);
  } else if (outfit.gearKind === 'primal') {
    // Obsidian & Flint Spear
    const wood = mat({ color: 0x5c3b1e, roughness: 0.92 });
    const shaft = mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.48, 8), wood);
    shaft.position.y = 0.38;
    const wrap = mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.12, 8), clothMat);
    wrap.position.y = 1.08;
    const obsidian = mat({ color: 0x1c1917, metalness: 0.35, roughness: 0.18 });
    const tip = mesh(new THREE.ConeGeometry(0.075, 0.34, 5), obsidian);
    tip.scale.set(0.55, 1, 1.25);
    tip.position.y = 1.26;
    const ember = mesh(new THREE.OctahedronGeometry(0.045, 0), accentMat);
    ember.position.y = 1.08;
    weapon.add(shaft, wrap, tip, ember);
  } else if (outfit.gearKind === 'antiquity') {
    // Solar Bronze Spear with radiant disc crossguard
    const shaft = mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.42, 10), metalMat);
    shaft.position.y = 0.38;
    const disc = mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 18), metalMat);
    disc.position.y = 1.04;
    const sunCore = mesh(new THREE.OctahedronGeometry(0.045, 0), accentMat);
    sunCore.position.y = 1.04;
    const head = mesh(new THREE.ConeGeometry(0.055, 0.34, 4), metalMat);
    head.position.y = 1.26;
    weapon.add(shaft, disc, sunCore, head);
  } else if (outfit.gearKind === 'medieval') {
    // Royal Steel Greatsword with gilded crossguard
    const hilt = mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.28, 10), mat({ color: 0x3b2618, roughness: 0.78 }));
    const pommel = mesh(new THREE.SphereGeometry(0.04, 10, 8), metalMat);
    pommel.position.y = -0.15;
    const guard = mesh(new THREE.BoxGeometry(0.32, 0.045, 0.06), metalMat);
    guard.position.y = 0.14;
    const blade = mesh(new THREE.BoxGeometry(0.088, 1.05, 0.018), mat({ color: 0xdbeafe, metalness: 0.92, roughness: 0.16 }));
    blade.position.y = 0.68;
    const point = mesh(new THREE.ConeGeometry(0.062, 0.2, 4), mat({ color: 0xdbeafe, metalness: 0.92, roughness: 0.16 }));
    point.scale.set(1, 1, 0.25);
    point.rotation.y = Math.PI / 4;
    point.position.y = 1.3;
    weapon.add(hilt, pommel, guard, blade, point);
  } else if (outfit.gearKind === 'futuristic') {
    // Ion Plasma Lightsaber / Energy Blade
    const hilt = mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.3, 12), mat({ color: 0x1e293b, metalness: 0.85, roughness: 0.2 }));
    const emitter = mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.08, 12), metalMat);
    emitter.position.y = 0.17;
    const plasmaMat = mat({
      color: 0xffffff,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 2.6,
      roughness: 0.08,
    });
    const beam = mesh(new THREE.CylinderGeometry(0.02, 0.028, 1.08, 10), plasmaMat);
    beam.position.y = 0.74;
    const tip = mesh(new THREE.SphereGeometry(0.024, 10, 8), plasmaMat);
    tip.position.y = 1.28;
    weapon.add(hilt, emitter, beam, tip);
  } else if (outfit.gearKind === 'desert') {
    // Curved Solar Khopesh Scimitar
    const hilt = mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.26, 10), mat({ color: 0x451a03, roughness: 0.8 }));
    const neck = mesh(new THREE.BoxGeometry(0.048, 0.36, 0.02), metalMat);
    neck.position.y = 0.3;
    const curve = mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 16, Math.PI * 0.82), metalMat);
    curve.position.set(0.16, 0.64, 0);
    curve.rotation.z = Math.PI * 0.68;
    const edge = mesh(new THREE.TorusGeometry(0.268, 0.012, 6, 16, Math.PI * 0.75), accentMat);
    edge.position.set(0.16, 0.64, 0);
    edge.rotation.z = Math.PI * 0.72;
    weapon.add(hilt, neck, curve, edge);
  } else if (outfit.gearKind === 'arctic') {
    // Crystalline Frost Spear
    const shaft = mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.38, 10), mat({ color: 0x1e3a5f, metalness: 0.65, roughness: 0.28 }));
    shaft.position.y = 0.35;
    const crystalMat = mat({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.4,
      metalness: 0.25,
      roughness: 0.1,
    });
    const spear = mesh(new THREE.ConeGeometry(0.075, 0.42, 6), crystalMat);
    spear.position.y = 1.24;
    const shardL = mesh(new THREE.ConeGeometry(0.032, 0.22, 5), crystalMat);
    shardL.position.set(-0.07, 1.05, 0);
    shardL.rotation.z = 0.65;
    const shardR = mesh(new THREE.ConeGeometry(0.032, 0.22, 5), crystalMat);
    shardR.position.set(0.07, 1.05, 0);
    shardR.rotation.z = -0.65;
    weapon.add(shaft, spear, shardL, shardR);
  } else {
    // Sylvan Bioluminescent Mycelium Staff
    const bark = mat({ color: 0x3b2c20, roughness: 0.94 });
    const shaft = mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.46, 8), bark);
    shaft.position.y = 0.38;
    const cap = mesh(new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), clothMat);
    cap.position.y = 1.12;
    const crystal = mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
    crystal.position.y = 1.04;
    const ring = mesh(new THREE.TorusGeometry(0.135, 0.012, 6, 16), accentMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.04;
    weapon.add(shaft, cap, crystal, ring);
  }

  // Visual weapon upgrade rings & aura scaling (Niv. 2 -> 5)
  if (lvl >= 2) {
    const upgradeColor = lvl >= 5 ? 0xfbbf24 : lvl >= 4 ? 0xa855f7 : outfit.throwColor;
    const upMat = mat({
      color: upgradeColor,
      emissive: new THREE.Color(upgradeColor),
      emissiveIntensity: 1.2 + (lvl - 2) * 0.55,
      roughness: 0.14,
      metalness: 0.6,
    });
    const ringCount = Math.min(3, lvl - 1);
    for (let r = 0; r < ringCount; r++) {
      const band = mesh(new THREE.TorusGeometry(0.068 + r * 0.012, 0.012, 8, 18), upMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.56 + r * 0.24;
      weapon.add(band);
    }
    if (lvl >= 4) {
      const halo = mesh(new THREE.TorusGeometry(0.14, 0.011, 8, 22), upMat);
      halo.position.y = 1.04;
      halo.rotation.y = Math.PI / 4;
      weapon.add(halo);
    }
    weapon.scale.setScalar(1 + (lvl - 1) * 0.045);
  }

  reg(rig.rightHand, weapon);

  return () => {
    for (const hw of hiddenWeapons) {
      hw.visible = true;
    }
    for (const { parent, child } of attached) {
      parent.remove(child);
    }
    for (const d of disposables) {
      d.dispose();
    }
  };
}
