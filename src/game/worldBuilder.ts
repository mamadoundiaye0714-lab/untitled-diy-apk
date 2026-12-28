import * as THREE from 'three';
import { buildCharacterRig, type CharacterRig } from '../three/characterBuilder';
import { createCharacterMaterials } from '../three/materials';
import type { ProceduralTexturePack } from '../three/textures';
import { CHARACTER_MAP, type CharacterId, type CharacterSpec } from '../three/types';
import { groundHeightAt, type CircleCollider } from './physics';
import { getTreasuresForWorld, type BossSpec, type TreasureSpec } from './treasuresAndBosses';
import type { WorldSpec } from './worldData';
import type { WorldTexturePack } from './worldTextures';

export interface MovingVehicle {
  group: THREE.Group;
  laneX: number;
  dir: 1 | -1;
  speed: number;
  range: number;
  baseY: number;
  flying: boolean;
  phase: number;
}

export interface WalkingNpc {
  group: THREE.Group;
  rig: CharacterRig;
  homeX: number;
  homeZ: number;
  axis: 'x' | 'z';
  span: number;
  speed: number;
  phase: number;
}

export interface QuestBeacon {
  id: string;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface TreasureChestVisual {
  spec: TreasureSpec;
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowCore: THREE.Mesh;
  marker: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  opened: boolean;
  openProgress: number; // 0 = closed, 1 = fully open
}

export interface BossVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  halo: THREE.Mesh;
  leftFist: THREE.Mesh;
  rightFist: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  pillar: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface BuiltWorld {
  root: THREE.Group;
  colliders: CircleCollider[];
  waterMat: THREE.MeshPhysicalMaterial | null;
  waterMesh: THREE.Mesh | null;
  lampEmissiveMats: THREE.MeshStandardMaterial[];
  buildingEmissiveMats: THREE.MeshStandardMaterial[];
  vehicles: MovingVehicle[];
  npcs: WalkingNpc[];
  beacons: QuestBeacon[];
  treasures: TreasureChestVisual[];
  portalGroup: THREE.Group;
  portalRing: THREE.Mesh;
  portalCore: THREE.Mesh;
  auroraMeshes: THREE.Mesh[];
  smokeMeshes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }>;
  disposables: Array<{ dispose: () => void }>;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildCompositeCar(
  colorHex: number,
  flying: boolean,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.65,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: flying ? 0x0f253d : 0x1a2838,
    metalness: 0.25,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.88 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(flying ? 0x38bdf8 : 0xfff3c4),
    emissiveIntensity: 2.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff3344,
    emissive: new THREE.Color(0xff2233),
    emissiveIntensity: 1.9,
  });
  disposables.push(bodyMat, glassMat, wheelMat, headMat, tailMat);

  if (flying) {
    const hullGeo = new THREE.BoxGeometry(1.7, 0.56, 4.1);
    const canopyGeo = new THREE.BoxGeometry(1.38, 0.42, 2.1);
    const podGeo = new THREE.CylinderGeometry(0.24, 0.34, 1.3, 12);
    const thrusterGeo = new THREE.CircleGeometry(0.22, 12);
    disposables.push(hullGeo, canopyGeo, podGeo, thrusterGeo);

    const hull = new THREE.Mesh(hullGeo, bodyMat);
    hull.position.y = 0.36;
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.position.set(0, 0.72, -0.15);
    g.add(hull, canopy);

    for (const sx of [-0.96, 0.96]) {
      const pod = new THREE.Mesh(podGeo, wheelMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, 0.34, 0.65);
      const glow = new THREE.Mesh(thrusterGeo, headMat);
      glow.position.set(sx, 0.34, 1.32);
      g.add(pod, glow);
    }
    const stripGeo = new THREE.BoxGeometry(1.25, 0.08, 0.08);
    disposables.push(stripGeo);
    const front = new THREE.Mesh(stripGeo, headMat);
    front.position.set(0, 0.38, -2.06);
    const back = new THREE.Mesh(stripGeo, tailMat);
    back.position.set(0, 0.38, 2.06);
    g.add(front, back);
    return g;
  }

  // Modern sedan: chassis + sloped cabin + bumpers + 4 wheels + hubcaps + headlights/taillights
  const chassisGeo = new THREE.BoxGeometry(1.82, 0.48, 4.18);
  const hoodGeo = new THREE.BoxGeometry(1.74, 0.16, 1.35);
  const cabinGeo = new THREE.BoxGeometry(1.52, 0.52, 2.02);
  const roofGeo = new THREE.BoxGeometry(1.44, 0.08, 1.38);
  const bumperGeo = new THREE.BoxGeometry(1.86, 0.18, 0.22);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10);
  const lightGeo = new THREE.BoxGeometry(0.36, 0.11, 0.08);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 });
  disposables.push(chassisGeo, hoodGeo, cabinGeo, roofGeo, bumperGeo, wheelGeo, rimGeo, lightGeo, rimMat);

  const chassis = new THREE.Mesh(chassisGeo, bodyMat);
  chassis.position.y = 0.52;
  chassis.castShadow = true;
  const hood = new THREE.Mesh(hoodGeo, bodyMat);
  hood.position.set(0, 0.81, -1.32);
  hood.rotation.x = 0.08;
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.position.set(0, 1.02, 0.18);
  const roof = new THREE.Mesh(roofGeo, bodyMat);
  roof.position.set(0, 1.31, 0.2);
  const frontBump = new THREE.Mesh(bumperGeo, wheelMat);
  frontBump.position.set(0, 0.36, -2.08);
  const rearBump = new THREE.Mesh(bumperGeo, wheelMat);
  rearBump.position.set(0, 0.36, 2.08);
  g.add(chassis, hood, cabin, roof, frontBump, rearBump);

  for (const sx of [-0.92, 0.92]) {
    for (const sz of [-1.25, 1.25]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.34, sz);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.rotation.z = Math.PI / 2;
      r.position.set(sx, 0.34, sz);
      g.add(w, r);
    }
    const hl = new THREE.Mesh(lightGeo, headMat);
    hl.position.set(sx * 0.68, 0.58, -2.1);
    const tl = new THREE.Mesh(lightGeo, tailMat);
    tl.position.set(sx * 0.68, 0.62, 2.1);
    g.add(hl, tl);
  }

  return g;
}

const NPC_ARCHETYPES: CharacterId[] = ['kael', 'lyra', 'sora', 'torg'];
const NPC_SKIN_TONES = [0xdfb28f, 0xc8906a, 0xa86f4c, 0xd9ab87, 0x7a4f36, 0xecd0b6];
const NPC_HAIR_COLORS = [0x241914, 0x4a2f1d, 0x181414, 0x9c7244, 0x6b3522, 0x64748b];

interface NpcLookOptions {
  primary: number;
  secondary: number;
  cloth: number;
  metal: number;
  accent: number;
  leather: number;
  hair?: number;
  skin?: number;
  showCape?: boolean;
  scale?: number;
}

/**
 * Builds a genuinely sculpted, anatomically proportioned human NPC using the same
 * lofted torso, sculpted face (jaw, nose, eyes, brows, ears, hair), and articulated
 * limbs as the hero—never geometric boxes or cylinders.
 */
function buildSculptedHumanNpc(
  index: number,
  opts: NpcLookOptions,
  charTextures: ProceduralTexturePack,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; rig: CharacterRig } {
  const archetypeId = NPC_ARCHETYPES[index % NPC_ARCHETYPES.length];
  const base = CHARACTER_MAP[archetypeId];
  const spec: CharacterSpec = {
    ...base,
    palette: {
      ...base.palette,
      skin: opts.skin ?? NPC_SKIN_TONES[index % NPC_SKIN_TONES.length],
      hair: opts.hair ?? NPC_HAIR_COLORS[(index * 3 + 1) % NPC_HAIR_COLORS.length],
      primary: opts.primary,
      secondary: opts.secondary,
      cloth: opts.cloth,
      metal: opts.metal,
      accent: opts.accent,
      leather: opts.leather,
    },
  };

  const mats = createCharacterMaterials(spec, 'peint', charTextures);
  const rig = buildCharacterRig(spec, mats, 'sculpte');

  // Remove hero weapon & floating relic so NPCs look like natural everyday inhabitants
  for (const child of rig.rightHand.children) {
    if (child.name === 'defaultWeapon') child.visible = false;
  }
  if (rig.relic) rig.relic.visible = false;
  if (rig.cape) rig.cape.visible = opts.showCape ?? false;

  const group = new THREE.Group();
  const scale = opts.scale ?? 0.92 + ((index * 37) % 13) * 0.01;
  rig.root.scale.setScalar(scale);
  rig.applyPose('walk', index * 0.9);
  group.add(rig.root);

  disposables.push({
    dispose: () => {
      rig.dispose();
      mats.dispose();
    },
  });

  return { group, rig };
}

function buildStreetLamp(
  lampMat: THREE.MeshStandardMaterial,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.8, roughness: 0.35 });
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8);
  const armGeo = new THREE.BoxGeometry(1.1, 0.08, 0.08);
  const bulbGeo = new THREE.BoxGeometry(0.46, 0.1, 0.22);
  disposables.push(poleMat, poleGeo, armGeo, bulbGeo);

  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 2.3;
  const arm = new THREE.Mesh(armGeo, poleMat);
  arm.position.set(0.45, 4.55, 0);
  const bulb = new THREE.Mesh(bulbGeo, lampMat);
  bulb.position.set(0.85, 4.48, 0);
  g.add(pole, arm, bulb);
  return g;
}

function buildPortal(
  accentHex: string,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; ring: THREE.Mesh; core: THREE.Mesh } {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x242a34, roughness: 0.55, metalness: 0.55 });
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a854,
    metalness: 0.9,
    roughness: 0.22,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(accentHex),
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
  });
  const baseGeo = new THREE.CylinderGeometry(2.6, 3.0, 0.32, 24);
  const archGeo = new THREE.TorusGeometry(2.25, 0.2, 14, 48);
  const coreGeo = new THREE.CircleGeometry(2.02, 32);
  disposables.push(baseMat, ringMat, coreMat, baseGeo, archGeo, coreGeo);

  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.16;
  const ring = new THREE.Mesh(archGeo, ringMat);
  ring.position.y = 2.65;
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 2.65;

  // Flanking anchor pylons
  const pylonGeo = new THREE.BoxGeometry(0.45, 3.1, 0.65);
  disposables.push(pylonGeo);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pylonGeo, baseMat);
    p.position.set(s * 2.25, 1.55, 0);
    group.add(p);
  }

  group.add(base, ring, core);
  return { group, ring, core };
}

function buildQuestBeacon(
  id: string,
  accentHex: string,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, metalness: 0.7, roughness: 0.35 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });
  const pedGeo = new THREE.CylinderGeometry(0.42, 0.55, 0.3, 12);
  const coreGeo = new THREE.OctahedronGeometry(0.4, 0);
  const ringGeo = new THREE.TorusGeometry(0.68, 0.04, 8, 24);
  disposables.push(pedMat, coreMat, pedGeo, coreGeo, ringGeo);

  const ped = new THREE.Mesh(pedGeo, pedMat);
  ped.position.y = 0.15;
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 1.45;
  const ring = new THREE.Mesh(ringGeo, coreMat);
  ring.position.y = 1.45;
  ring.rotation.x = Math.PI / 2;
  group.add(ped, core, ring);
  group.name = id;
  return { group, core, ring };
}

function buildTreasureChest(
  spec: TreasureSpec,
  disposables: Array<{ dispose: () => void }>
): Omit<TreasureChestVisual, 'x' | 'y' | 'z' | 'opened' | 'openProgress'> {
  const group = new THREE.Group();
  const isRelic = spec.rarity === 'relique';
  const isEpic = spec.rarity === 'epique';
  const glowHex = isRelic ? 0x38bdf8 : isEpic ? 0xc084fc : 0xfbbf24;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isRelic ? 0x1e293b : 0x5c3419,
    roughness: isRelic ? 0.35 : 0.72,
    metalness: isRelic ? 0.7 : 0.12,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: isRelic ? 0x7dd3fc : 0xd9a84e,
    metalness: 0.9,
    roughness: 0.22,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 2.0,
    roughness: 0.12,
  });

  const baseGeo = new THREE.BoxGeometry(1.18, 0.56, 0.78);
  const bandGeo = new THREE.BoxGeometry(0.11, 0.6, 0.82);
  const lockGeo = new THREE.BoxGeometry(0.18, 0.2, 0.08);
  const lidGeo = new THREE.CylinderGeometry(0.39, 0.39, 1.18, 12, 1, false, 0, Math.PI);
  const coreGeo = new THREE.OctahedronGeometry(0.28, 0);
  const markerGeo = new THREE.OctahedronGeometry(0.18, 0);
  const pedGeo = new THREE.CylinderGeometry(0.86, 0.98, 0.12, 16);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.6, metalness: 0.55 });
  disposables.push(bodyMat, trimMat, coreMat, pedMat, baseGeo, bandGeo, lockGeo, lidGeo, coreGeo, markerGeo, pedGeo);

  const ped = new THREE.Mesh(pedGeo, pedMat);
  ped.position.y = 0.06;

  const base = new THREE.Mesh(baseGeo, bodyMat);
  base.position.y = 0.4;
  base.castShadow = true;
  base.receiveShadow = true;

  for (const bx of [-0.42, 0.42]) {
    const band = new THREE.Mesh(bandGeo, trimMat);
    band.position.set(bx, 0.4, 0);
    group.add(band);
  }
  const lock = new THREE.Mesh(lockGeo, trimMat);
  lock.position.set(0, 0.58, 0.41);

  // Hinged lid pivoting along rear top edge (arc opens upward)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.68, -0.39);
  const lid = new THREE.Mesh(lidGeo, bodyMat);
  lid.rotation.set(0, 0, Math.PI / 2);
  lid.position.set(0, 0, 0.39);
  lid.castShadow = true;
  lidPivot.add(lid);

  const lidBandGeo = new THREE.TorusGeometry(0.395, 0.045, 6, 14, Math.PI);
  disposables.push(lidBandGeo);
  for (const bx of [-0.42, 0.42]) {
    const lb = new THREE.Mesh(lidBandGeo, trimMat);
    lb.rotation.y = Math.PI / 2;
    lb.position.set(bx, 0, 0.39);
    lidPivot.add(lb);
  }

  const glowCore = new THREE.Mesh(coreGeo, coreMat);
  glowCore.position.set(0, 0.62, 0);

  const marker = new THREE.Mesh(markerGeo, coreMat);
  marker.position.set(0, 1.85, 0);

  group.add(ped, base, lock, lidPivot, glowCore, marker);
  group.name = spec.id;
  return { spec, group, lidPivot, glowCore, marker, coreMat };
}

export function buildBossVisual(spec: BossSpec): BossVisual {
  const localDisposables: Array<{ dispose: () => void }> = [];
  const group = new THREE.Group();

  const reg = <T extends THREE.BufferGeometry | THREE.Material>(item: T): T => {
    localDisposables.push(item);
    return item;
  };
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    const m = new THREE.Mesh(reg(geo), mat);
    m.castShadow = shadow;
    return m;
  };

  const darkMetal = reg(new THREE.MeshPhysicalMaterial({ color: 0x1a202c, metalness: 0.78, roughness: 0.28, clearcoat: 0.5 }));
  const stoneMat = reg(new THREE.MeshStandardMaterial({ color: 0x2d2422, roughness: 0.94, metalness: 0.08 }));
  const bronzeMat = reg(new THREE.MeshPhysicalMaterial({ color: 0xd4a359, metalness: 0.88, roughness: 0.22 }));
  const boneIceMat = reg(new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, metalness: 0.25, roughness: 0.14, clearcoat: 1.0 }));
  const barkMat = reg(new THREE.MeshStandardMaterial({ color: 0x2e211b, roughness: 0.92 }));
  const coreMat = reg(new THREE.MeshStandardMaterial({
    color: spec.primaryColor,
    emissive: new THREE.Color(spec.primaryColor),
    emissiveIntensity: 1.55,
    metalness: 0.4,
    roughness: 0.18,
  }));
  const accentMat = reg(new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    emissive: new THREE.Color(spec.accentColor),
    emissiveIntensity: 1.15,
    metalness: 0.65,
    roughness: 0.22,
  }));
  const teleMat = reg(new THREE.MeshBasicMaterial({ color: 0xff3b3b, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }));
  const pillarMat = reg(new THREE.MeshBasicMaterial({ color: spec.primaryColor, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));

  let core!: THREE.Mesh;
  let halo!: THREE.Mesh;
  let leftFist!: THREE.Mesh;
  let rightFist!: THREE.Mesh;

  if (spec.archetype === 'mech_walker') {
    // Present: Heavy industrial cyber-mech with boxy chassis, dual shoulder cannons & wide visor
    for (const sx of [-0.72, 0.72]) {
      const foot = mk(new THREE.BoxGeometry(0.65, 0.35, 1.05), darkMetal);
      foot.position.set(sx, 0.18, 0.1);
      const leg = mk(new THREE.BoxGeometry(0.45, 1.55, 0.55), darkMetal);
      leg.position.set(sx, 1.05, 0);
      group.add(foot, leg);
    }
    const hull = mk(new THREE.BoxGeometry(2.3, 1.55, 1.45), darkMetal);
    hull.position.y = 2.65;
    const visor = mk(new THREE.BoxGeometry(1.75, 0.34, 0.14), coreMat, false);
    visor.position.set(0, 3.0, 0.74);
    const hazard = mk(new THREE.BoxGeometry(2.36, 0.22, 1.5), accentMat, false);
    hazard.position.y = 2.02;
    const ant = mk(new THREE.CylinderGeometry(0.05, 0.08, 1.4, 8), darkMetal);
    ant.position.set(-0.8, 4.1, -0.2);
    group.add(hull, visor, hazard, ant);

    leftFist = mk(new THREE.CylinderGeometry(0.28, 0.34, 1.45, 10), darkMetal);
    leftFist.rotation.x = Math.PI / 2;
    leftFist.position.set(-1.55, 2.75, 0.6);
    rightFist = mk(new THREE.CylinderGeometry(0.28, 0.34, 1.45, 10), darkMetal);
    rightFist.rotation.x = Math.PI / 2;
    rightFist.position.set(1.55, 2.75, 0.6);
    core = mk(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14), coreMat, false);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 2.45, 0.75);
    halo = mk(new THREE.TorusGeometry(1.55, 0.08, 8, 28), accentMat, false);
    halo.position.set(0, 3.25, -0.78);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'magma_golem') {
    // Prehistory: Massive hunched volcanic basalt golem with magma horns & boulder fists
    for (const sx of [-0.68, 0.68]) {
      const leg = mk(new THREE.DodecahedronGeometry(0.65, 0), stoneMat);
      leg.scale.set(0.95, 1.4, 0.95);
      leg.position.set(sx, 0.85, 0);
      group.add(leg);
    }
    const body = mk(new THREE.DodecahedronGeometry(1.45, 0), stoneMat);
    body.scale.set(1.25, 1.05, 0.95);
    body.position.y = 2.6;
    const bellyLava = mk(new THREE.SphereGeometry(0.76, 12, 10), coreMat, false);
    bellyLava.position.set(0, 2.4, 0.78);
    group.add(body, bellyLava);
    for (const sx of [-1, 1]) {
      const horn = mk(new THREE.ConeGeometry(0.28, 1.45, 6), accentMat);
      horn.position.set(sx * 0.95, 4.0, -0.1);
      horn.rotation.z = sx * -0.45;
      group.add(horn);
    }
    const head = mk(new THREE.DodecahedronGeometry(0.62, 0), stoneMat);
    head.position.set(0, 3.65, 0.38);
    group.add(head);
    leftFist = mk(new THREE.DodecahedronGeometry(0.72, 0), stoneMat);
    leftFist.position.set(-2.05, 2.05, 0.7);
    rightFist = mk(new THREE.DodecahedronGeometry(0.72, 0), stoneMat);
    rightFist.position.set(2.05, 2.05, 0.7);
    core = mk(new THREE.OctahedronGeometry(0.54, 0), coreMat, false);
    core.position.set(0, 2.75, 1.15);
    halo = mk(new THREE.TorusGeometry(1.85, 0.14, 8, 16), accentMat, false);
    halo.position.set(0, 2.8, -0.95);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'solar_sphinx') {
    // Antiquity: Tall winged bronze & golden solar temple guardian with obelisk crown
    const base = mk(new THREE.CylinderGeometry(1.1, 1.5, 0.75, 8), bronzeMat);
    base.position.y = 0.38;
    const pillarBody = mk(new THREE.CylinderGeometry(0.85, 1.15, 2.6, 6), bronzeMat);
    pillarBody.position.y = 2.05;
    const crown = mk(new THREE.ConeGeometry(0.72, 1.65, 4), accentMat);
    crown.position.y = 4.25;
    group.add(base, pillarBody, crown);
    // Outstretched golden wings
    for (const sx of [-1, 1]) {
      const wing = mk(new THREE.BoxGeometry(2.1, 0.55, 0.16), bronzeMat);
      wing.position.set(sx * 1.95, 2.95, -0.2);
      wing.rotation.z = sx * 0.35;
      const feather = mk(new THREE.BoxGeometry(1.8, 0.25, 0.12), accentMat, false);
      feather.position.set(sx * 1.85, 2.45, -0.22);
      feather.rotation.z = sx * 0.22;
      group.add(wing, feather);
    }
    leftFist = mk(new THREE.OctahedronGeometry(0.42, 0), accentMat, false);
    leftFist.position.set(-1.65, 1.95, 0.65);
    rightFist = mk(new THREE.OctahedronGeometry(0.42, 0), accentMat, false);
    rightFist.position.set(1.65, 1.95, 0.65);
    core = mk(new THREE.SphereGeometry(0.62, 14, 12), coreMat, false);
    core.position.set(0, 2.85, 0.85);
    halo = mk(new THREE.TorusGeometry(2.05, 0.13, 10, 32), accentMat, false);
    halo.position.set(0, 3.35, -0.45);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'knight_lord') {
    // Medieval: Towering dark-iron dread knight with horned helm, crimson cape, greatsword & shield
    const capeMat = reg(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85, side: THREE.DoubleSide }));
    for (const sx of [-0.48, 0.48]) {
      const leg = mk(new THREE.CylinderGeometry(0.28, 0.34, 1.6, 8), darkMetal);
      leg.position.set(sx, 0.8, 0);
      group.add(leg);
    }
    const cuirass = mk(new THREE.BoxGeometry(1.75, 1.75, 1.05), darkMetal);
    cuirass.position.y = 2.45;
    const cape = mk(new THREE.PlaneGeometry(2.1, 3.4), capeMat);
    cape.position.set(0, 2.0, -0.68);
    cape.rotation.x = 0.12;
    const helm = mk(new THREE.CylinderGeometry(0.46, 0.54, 0.88, 8), darkMetal);
    helm.position.y = 3.75;
    for (const sx of [-1, 1]) {
      const horn = mk(new THREE.ConeGeometry(0.14, 0.88, 6), bronzeMat);
      horn.position.set(sx * 0.52, 4.25, 0);
      horn.rotation.z = sx * -0.6;
      const p = mk(new THREE.SphereGeometry(0.58, 12, 10), bronzeMat);
      p.position.set(sx * 1.15, 3.15, 0);
      group.add(horn, p);
    }
    // Giant broadsword in right fist, kite shield on left
    const sword = mk(new THREE.BoxGeometry(0.26, 3.2, 0.08), accentMat);
    sword.position.set(1.58, 2.65, 0.85);
    sword.rotation.x = 0.35;
    const shield = mk(new THREE.BoxGeometry(0.95, 1.85, 0.18), bronzeMat);
    shield.position.set(-1.45, 2.35, 0.72);
    group.add(cuirass, cape, helm, sword, shield);
    leftFist = mk(new THREE.DodecahedronGeometry(0.38, 0), darkMetal);
    leftFist.position.set(-1.4, 2.15, 0.65);
    rightFist = mk(new THREE.DodecahedronGeometry(0.38, 0), darkMetal);
    rightFist.position.set(1.58, 1.9, 0.65);
    core = mk(new THREE.OctahedronGeometry(0.42, 0), coreMat, false);
    core.position.set(0, 2.65, 0.6);
    halo = mk(new THREE.TorusGeometry(1.65, 0.08, 8, 24), bronzeMat, false);
    halo.position.set(0, 3.25, -0.82);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'quantum_seraph') {
    // Futur: Levitating neon cyber-seraph with 4 diagonal wing-blades & triple gyro rings
    const prism = mk(new THREE.OctahedronGeometry(1.15, 0), darkMetal);
    prism.scale.set(0.9, 1.55, 0.75);
    prism.position.y = 2.9;
    group.add(prism);
    for (const sx of [-1, 1]) {
      for (const wy of [2.5, 3.65]) {
        const blade = mk(new THREE.BoxGeometry(2.3, 0.24, 0.1), wy > 3 ? coreMat : accentMat, false);
        blade.position.set(sx * 1.9, wy, -0.35);
        blade.rotation.z = sx * (wy > 3 ? 0.52 : -0.25);
        group.add(blade);
      }
    }
    const r2 = mk(new THREE.TorusGeometry(1.45, 0.07, 8, 28), coreMat, false);
    r2.position.y = 2.9;
    r2.rotation.x = Math.PI / 2;
    group.add(r2);
    leftFist = mk(new THREE.OctahedronGeometry(0.38, 0), accentMat, false);
    leftFist.position.set(-1.6, 2.15, 0.7);
    rightFist = mk(new THREE.OctahedronGeometry(0.38, 0), accentMat, false);
    rightFist.position.set(1.6, 2.15, 0.7);
    core = mk(new THREE.OctahedronGeometry(0.62, 0), coreMat, false);
    core.position.set(0, 2.9, 0.65);
    halo = mk(new THREE.TorusGeometry(2.1, 0.09, 10, 36), accentMat, false);
    halo.position.set(0, 2.9, -0.4);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'dune_leviathan') {
    // Aurelia-IV: Floating golden desert monolith & twin sun pyramids
    const obelisk = mk(new THREE.ConeGeometry(1.15, 3.9, 4), bronzeMat);
    obelisk.position.y = 2.85;
    const baseInv = mk(new THREE.ConeGeometry(1.15, 1.35, 4), darkMetal);
    baseInv.rotation.x = Math.PI;
    baseInv.position.y = 1.05;
    group.add(obelisk, baseInv);
    for (const sx of [-1, 1]) {
      const cres = mk(new THREE.TorusGeometry(0.85, 0.14, 8, 18, Math.PI * 1.15), accentMat, false);
      cres.position.set(sx * 1.85, 2.8, 0);
      cres.rotation.z = sx > 0 ? Math.PI * 0.45 : -Math.PI * 0.45;
      group.add(cres);
    }
    leftFist = mk(new THREE.SphereGeometry(0.46, 12, 10), accentMat, false);
    leftFist.position.set(-1.9, 2.0, 0.55);
    rightFist = mk(new THREE.SphereGeometry(0.46, 12, 10), accentMat, false);
    rightFist.position.set(1.9, 2.0, 0.55);
    core = mk(new THREE.SphereGeometry(0.56, 14, 12), coreMat, false);
    core.position.set(0, 2.55, 0.85);
    halo = mk(new THREE.TorusGeometry(2.2, 0.11, 8, 32), coreMat, false);
    halo.rotation.x = Math.PI / 2 - 0.25;
    halo.position.set(0, 3.05, 0);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'frost_dragon') {
    // Cryos-9: Towering crystalline frost dragon-titan with wide jagged ice wings
    const spine = mk(new THREE.ConeGeometry(1.05, 3.6, 6), boneIceMat);
    spine.position.y = 2.1;
    const head = mk(new THREE.ConeGeometry(0.58, 1.45, 5), boneIceMat);
    head.rotation.x = Math.PI * 0.45;
    head.position.set(0, 3.75, 0.72);
    group.add(spine, head);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const shard = mk(new THREE.ConeGeometry(0.32, 2.2 - i * 0.35, 5), i % 2 === 0 ? boneIceMat : coreMat);
        shard.position.set(sx * (1.25 + i * 0.58), 3.1 - i * 0.35, -0.35);
        shard.rotation.z = sx * -(0.8 + i * 0.18);
        group.add(shard);
      }
    }
    leftFist = mk(new THREE.OctahedronGeometry(0.45, 0), coreMat, false);
    leftFist.position.set(-1.6, 1.9, 0.7);
    rightFist = mk(new THREE.OctahedronGeometry(0.45, 0), coreMat, false);
    rightFist.position.set(1.6, 1.9, 0.7);
    core = mk(new THREE.OctahedronGeometry(0.56, 0), accentMat, false);
    core.position.set(0, 2.65, 0.72);
    halo = mk(new THREE.TorusGeometry(1.95, 0.08, 6, 12), boneIceMat, false);
    halo.position.set(0, 3.1, -0.65);
    group.add(leftFist, rightFist, core, halo);
  } else if (spec.archetype === 'spore_guardian') {
    // Sylvaria-Prime: Giant bioluminescent mushroom-treant boss with glowing spotted cap
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const rootLeg = mk(new THREE.CylinderGeometry(0.28, 0.48, 1.75, 8), barkMat);
      rootLeg.position.set(Math.cos(a) * 0.72, 0.85, Math.sin(a) * 0.72);
      group.add(rootLeg);
    }
    const trunk = mk(new THREE.CylinderGeometry(0.75, 1.15, 2.65, 10), barkMat);
    trunk.position.y = 2.05;
    const cap = mk(new THREE.SphereGeometry(2.35, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), coreMat);
    cap.position.y = 3.25;
    group.add(trunk, cap);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spot = mk(new THREE.SphereGeometry(0.28, 8, 8), accentMat, false);
      spot.position.set(Math.cos(a) * 1.45, 4.15, Math.sin(a) * 1.45);
      group.add(spot);
    }
    leftFist = mk(new THREE.SphereGeometry(0.44, 10, 8), accentMat, false);
    leftFist.position.set(-1.85, 2.15, 0.55);
    rightFist = mk(new THREE.SphereGeometry(0.44, 10, 8), accentMat, false);
    rightFist.position.set(1.85, 2.15, 0.55);
    core = mk(new THREE.OctahedronGeometry(0.55, 0), accentMat, false);
    core.position.set(0, 2.25, 0.85);
    halo = mk(new THREE.TorusGeometry(2.1, 0.08, 8, 28), accentMat, false);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.8;
    group.add(leftFist, rightFist, core, halo);
  } else {
    // Supreme Tech Boss: Chrono-Oméga celestial astrolabe entity with 3 nested rings & 6 radiant blades
    const innerRing = mk(new THREE.TorusGeometry(1.5, 0.1, 10, 32), coreMat, false);
    innerRing.position.y = 3.0;
    innerRing.rotation.x = Math.PI / 3;
    const midRing = mk(new THREE.TorusGeometry(2.05, 0.09, 10, 36), accentMat, false);
    midRing.position.y = 3.0;
    midRing.rotation.y = Math.PI / 4;
    group.add(innerRing, midRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const blade = mk(new THREE.ConeGeometry(0.28, 1.85, 4), i % 2 === 0 ? bronzeMat : accentMat);
      blade.position.set(Math.cos(a) * 2.55, 3.0 + Math.sin(a) * 2.05, -0.2);
      blade.rotation.z = a - Math.PI / 2;
      group.add(blade);
    }
    leftFist = mk(new THREE.OctahedronGeometry(0.52, 0), coreMat, false);
    leftFist.position.set(-2.15, 2.35, 0.65);
    rightFist = mk(new THREE.OctahedronGeometry(0.52, 0), coreMat, false);
    rightFist.position.set(2.15, 2.35, 0.65);
    core = mk(new THREE.OctahedronGeometry(0.85, 0), coreMat, false);
    core.position.set(0, 3.0, 0);
    halo = mk(new THREE.TorusGeometry(2.55, 0.14, 12, 42), bronzeMat, false);
    halo.position.set(0, 3.0, 0);
    group.add(leftFist, rightFist, core, halo);
  }

  // Slam telegraph ring & faint aura pillar
  const telegraphRing = mk(new THREE.RingGeometry(1.1, 5.9, 32), teleMat, false);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;
  telegraphRing.visible = false;
  const pillar = mk(new THREE.CylinderGeometry(1.6, 2.5, 9.5, 16, 1, true), pillarMat, false);
  pillar.position.y = 4.75;
  group.add(telegraphRing, pillar);

  group.scale.setScalar(spec.scale);
  group.name = spec.id;

  return {
    group,
    core,
    halo,
    leftFist,
    rightFist,
    telegraphRing,
    pillar,
    coreMat,
    accentMat,
    dispose: () => {
      for (const d of localDisposables) d.dispose();
    },
  };
}

function createTerrainMesh(
  world: WorldSpec,
  textures: WorldTexturePack,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh {
  const size = 156;
  const segs = 72;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, groundHeightAt(world.id, x, z));
  }
  geo.computeVertexNormals();

  let map = textures.grassSoilColor;
  let bump: THREE.CanvasTexture | undefined;
  let roughness = 0.88;
  let color = 0xffffff;

  if (world.id === 'present') {
    map = textures.stoneCobbleColor;
    bump = textures.stoneCobbleBump;
    color = 0x7b838c;
    roughness = 0.84;
  } else if (world.id === 'futur') {
    map = textures.stoneCobbleColor;
    bump = textures.stoneCobbleBump;
    color = 0x2f3b4d;
    roughness = 0.62;
  } else if (world.id === 'antiquite') {
    map = textures.sandDuneColor;
    color = 0xd8c39b;
    roughness = 0.85;
  } else if (world.id === 'aurelia') {
    map = textures.sandDuneColor;
    color = 0xffffff;
    roughness = 0.88;
  } else if (world.id === 'cryos') {
    map = textures.snowIceColor;
    color = 0xffffff;
    roughness = 0.42;
  } else if (world.id === 'sylvaria') {
    map = textures.grassSoilColor;
    color = 0x3b8a6b;
    roughness = 0.78;
  }

  const mat = new THREE.MeshStandardMaterial({
    color,
    map,
    ...(bump ? { bumpMap: bump, bumpScale: 0.04 } : {}),
    roughness,
    metalness: world.id === 'futur' ? 0.25 : 0.02,
  });
  disposables.push(geo, mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createReflectiveWater(
  world: WorldSpec,
  textures: WorldTexturePack,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>
): { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial } {
  const geo = new THREE.PlaneGeometry(148, 148, isSoftwareGl ? 1 : 28, isSoftwareGl ? 1 : 28);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshPhysicalMaterial({
    color: world.waterColor,
    roughness: 0.08,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    bumpMap: textures.waterBump,
    bumpScale: 0.06,
    transparent: true,
    opacity: 0.84,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  disposables.push(geo, mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = world.waterLevel;
  mesh.receiveShadow = true;
  return { mesh, mat };
}

export function buildWorldEnvironment(
  world: WorldSpec,
  textures: WorldTexturePack,
  isSoftwareGl: boolean,
  charTextures: ProceduralTexturePack
): BuiltWorld {
  const root = new THREE.Group();
  const colliders: CircleCollider[] = [];
  const lampEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const buildingEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const vehicles: MovingVehicle[] = [];
  const npcs: WalkingNpc[] = [];
  const beacons: QuestBeacon[] = [];
  const treasures: TreasureChestVisual[] = [];
  const auroraMeshes: THREE.Mesh[] = [];
  const smokeMeshes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared lamp glow material updated dynamically with day/night cycle
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: new THREE.Color(world.id === 'futur' ? 0x22d3ee : 0xffcf77),
    emissiveIntensity: 0.8,
  });
  lampEmissiveMats.push(lampMat);
  disposables.push(lampMat);

  // 1. Continuous Terrain + Reflective Water Plane
  const terrain = createTerrainMesh(world, textures, disposables);
  root.add(terrain);

  let waterMesh: THREE.Mesh | null = null;
  let waterMat: THREE.MeshPhysicalMaterial | null = null;
  if (world.hasWater) {
    const w = createReflectiveWater(world, textures, isSoftwareGl, disposables);
    waterMesh = w.mesh;
    waterMat = w.mat;
    root.add(w.mesh);
  }

  // 2. Era-specific landmarks, architecture, foliage, cars & inhabitants
  const rand = seededRand(world.id.charCodeAt(0) * 97 + world.id.charCodeAt(2) * 31);

  if (world.id === 'present') {
    // Central asphalt avenue (Z axis) & cross street
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.asphaltColor,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.025,
      roughness: 0.78,
    });
    const walkMat = new THREE.MeshStandardMaterial({
      color: 0x626a75,
      bumpMap: textures.stoneCobbleBump,
      bumpScale: 0.02,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const bMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: textures.buildingGlassDay,
      emissive: new THREE.Color(0xfff1d0),
      emissiveMap: textures.buildingGlassEmissive,
      emissiveIntensity: 0.4,
      roughness: 0.36,
      metalness: 0.35,
    });
    const storeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.storefrontColor,
      emissive: new THREE.Color(0xffdfa0),
      emissiveMap: textures.storefrontColor,
      emissiveIntensity: 0.3,
      roughness: 0.42,
    });
    buildingEmissiveMats.push(bMat, storeMat);
    disposables.push(roadMat, walkMat, bMat, storeMat);

    const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 118), roadMat);
    roadZ.rotation.x = -Math.PI / 2;
    roadZ.position.y = 0.03;
    roadZ.receiveShadow = true;
    root.add(roadZ);
    disposables.push(roadZ.geometry);

    const sidewalkL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, 98), walkMat);
    sidewalkL.position.set(-8.1, 0.07, 0);
    const sidewalkR = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.14, 98), walkMat);
    sidewalkR.position.set(8.1, 0.07, 0);
    root.add(sidewalkL, sidewalkR);
    disposables.push(sidewalkL.geometry, sidewalkR.geometry);

    // Arched bridge across the canal (x = 14..23)
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.72 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.32, 8.6), bridgeMat);
    bridge.position.set(18.5, 0.08, 0);
    root.add(bridge);
    disposables.push(bridgeMat, bridge.geometry);

    // Urban city blocks with storefronts, recessed roofs, and rooftop details
    const blockCoords: Array<[number, number, number, number, number]> = [
      [-15.5, -24, 9.5, 19, 10],
      [-15.5, -8, 9.5, 14, 9.5],
      [-15.5, 8, 9.5, 16, 9.5],
      [-15.5, 24, 9.5, 21, 10],
      [-30, -18, 11, 27, 11],
      [-30, 4, 11, 31, 12],
      [-30, 22, 11, 22, 11],
      [29, -18, 10, 24, 10],
      [29, 2, 10, 18, 10],
      [29, 20, 10, 26, 10],
    ];
    for (const [bx, bz, bw, bh, bd] of blockCoords) {
      const bGroup = new THREE.Group();
      const bodyGeo = new THREE.BoxGeometry(bw, bh, bd);
      const body = new THREE.Mesh(bodyGeo, bMat);
      body.position.y = bh / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);
      disposables.push(bodyGeo);

      // Ground-floor illuminated storefront band
      const sfGeo = new THREE.BoxGeometry(bw + 0.14, 3.2, bd + 0.14);
      const sfMesh = new THREE.Mesh(sfGeo, storeMat);
      sfMesh.position.y = 1.6;
      bGroup.add(sfMesh);
      disposables.push(sfGeo);

      // Roof parapet + HVAC box
      const capGeo = new THREE.BoxGeometry(bw + 0.4, 0.55, bd + 0.4);
      const cap = new THREE.Mesh(capGeo, bridgeMat);
      cap.position.y = bh + 0.25;
      bGroup.add(cap);
      disposables.push(capGeo);

      bGroup.position.set(bx, 0, bz);
      root.add(bGroup);
      colliders.push({ x: bx, z: bz, radius: Math.max(bw, bd) * 0.52 });
    }

    // Tall iconic landmark ahead of spawn: Tour Horloge Solaire
    const towerG = new THREE.Group();
    const steelMat = new THREE.MeshPhysicalMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.22,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a84e,
      metalness: 0.9,
      roughness: 0.22,
    });
    const tBase = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.5, 10.5), steelMat);
    tBase.position.y = 2.25;
    tBase.castShadow = true;
    tBase.receiveShadow = true;
    const tBaseGlow = new THREE.Mesh(new THREE.BoxGeometry(10.72, 3.0, 10.72), storeMat);
    tBaseGlow.position.y = 1.5;
    const tShaft = new THREE.Mesh(new THREE.BoxGeometry(6.4, 31, 6.4), bMat);
    tShaft.position.y = 19.5;
    tShaft.castShadow = true;
    const tCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3.8, 7.5, 8), steelMat);
    tCrown.position.y = 38.5;
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 12, 32), goldMat);
    clockRing.position.set(0, 28, 3.35);
    const clockGlow = new THREE.Mesh(
      new THREE.CircleGeometry(2.15, 24),
      lampMat
    );
    clockGlow.position.set(0, 28, 3.32);
    towerG.add(tBase, tBaseGlow, tShaft, tCrown, clockRing, clockGlow);
    towerG.position.set(0, 0, -32);
    root.add(towerG);
    colliders.push({ x: 0, z: -32, radius: 5.5 });
    disposables.push(steelMat, goldMat, tBase.geometry, tBaseGlow.geometry, tShaft.geometry, tCrown.geometry, clockRing.geometry, clockGlow.geometry);

    // Streetlamps along both sidewalks
    for (let z = -22; z <= 22; z += 11) {
      const l1 = buildStreetLamp(lampMat, disposables);
      l1.position.set(-6.0, 0.14, z);
      const l2 = buildStreetLamp(lampMat, disposables);
      l2.position.set(6.0, 0.14, z);
      l2.rotation.y = Math.PI;
      root.add(l1, l2);
    }

    // Street trees via InstancedMesh
    const treeCount = 18;
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 2.8, 8);
    const leafGeo = new THREE.DodecahedronGeometry(1.45, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3b2b, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.85 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -9.5 : 9.5;
      const z = -26 + Math.floor(i / 2) * 6.5;
      const sc = 0.85 + rand() * 0.35;
      dummy.position.set(side, 1.4 * sc, z);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(side, 3.3 * sc, z);
      dummy.scale.set(sc * 1.05, sc * 0.9, sc * 1.05);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
    }
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    root.add(trunks, leaves);
    disposables.push(trunkGeo, leafGeo, trunkMat, leafMat);

    // Animated traffic cars on both avenue lanes
    const carColors = [0xb91c1c, 0x1d4ed8, 0xe2e8f0, 0x10b981, 0xf59e0b, 0x475569];
    for (let i = 0; i < 6; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneX = dir === 1 ? -2.6 : 2.6;
      const car = buildCompositeCar(carColors[i % carColors.length], false, disposables);
      car.rotation.y = dir === 1 ? Math.PI : 0;
      car.position.set(laneX, 0.04, -36 + i * 14);
      root.add(car);
      vehicles.push({
        group: car,
        laneX,
        dir,
        speed: 7.5 + (i % 3) * 1.8,
        range: 46,
        baseY: 0.04,
        flying: false,
        phase: i,
      });
    }

    // Sculpted human city pedestrians with varied modern outfits
    const coatColors = [0x1f2937, 0x7c2d12, 0x1e3a8a, 0x065f46, 0x6b21a8, 0x9f1239];
    const scarfColors = [0x38bdf8, 0xf59e0b, 0x94a3b8, 0x10b981, 0xe879f9, 0xfda4af];
    for (let i = 0; i < 6; i++) {
      const npc = buildSculptedHumanNpc(
        i,
        {
          primary: coatColors[i % coatColors.length],
          secondary: 0x1e293b,
          cloth: scarfColors[i % scarfColors.length],
          metal: 0x94a3b8,
          accent: scarfColors[i % scarfColors.length],
          leather: 0x2d2420,
          showCape: false,
        },
        charTextures,
        disposables
      );
      const sideX = i % 2 === 0 ? -7.2 : 7.4;
      const hz = -16 + Math.floor(i / 2) * 14;
      npc.group.position.set(sideX, 0.14, hz);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: sideX,
        homeZ: hz,
        axis: 'z',
        span: 6.5 + (i % 3) * 2.2,
        speed: 1.05 + (i % 3) * 0.18,
        phase: i * 1.4,
      });
    }
  } else if (world.id === 'prehistoire') {
    // Towering active Volcano landmark north of valley with glowing magma veins
    const volcMat = new THREE.MeshStandardMaterial({ color: 0x2d2624, roughness: 0.96 });
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: new THREE.Color(0xff4500),
      emissiveIntensity: 2.35,
    });
    const volc = new THREE.Mesh(new THREE.ConeGeometry(22, 30, 18, 1, true), volcMat);
    volc.position.set(2, 13.5, -42);
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 2.2, 16), lavaMat);
    crater.position.set(2, 28, -42);
    root.add(volc, crater);
    for (let v = 0; v < 4; v++) {
      const va = -0.6 + v * 0.42;
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.95, 19, 0.45), lavaMat);
      vein.position.set(2 + Math.sin(va) * 10.5, 18, -42 + Math.cos(va) * 11.2);
      vein.rotation.x = -0.52;
      vein.rotation.y = va;
      root.add(vein);
      disposables.push(vein.geometry);
    }
    disposables.push(volcMat, lavaMat, volc.geometry, crater.geometry);

    // Rising volcanic smoke puffs
    const smokeGeo = new THREE.DodecahedronGeometry(3.2, 1);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x52525b,
      transparent: true,
      opacity: 0.52,
      roughness: 1,
    });
    disposables.push(smokeGeo, smokeMat);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(smokeGeo, smokeMat);
      puff.position.set(2 + (i - 2.5) * 1.4, 30 + i * 4.2, -42);
      root.add(puff);
      smokeMeshes.push({ mesh: puff, baseY: 29, phase: i * 1.1, speed: 1.8 });
    }

    // Rock cave arch with flickering campfire
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92 });
    const caveG = new THREE.Group();
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.8, 2.1, 10, 16, Math.PI), rockMat);
    arch.rotation.y = Math.PI * 0.4;
    const backWall = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 10), rockMat);
    backWall.position.set(-4.5, 2.5, -1);
    backWall.scale.set(1, 0.95, 1.2);
    caveG.add(arch, backWall);
    caveG.position.set(-18, groundHeightAt(world.id, -18, 4), 4);
    root.add(caveG);
    colliders.push({ x: -21, z: 3, radius: 4.5 });

    // Campfire at cave mouth
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 8), lavaMat);
    fire.position.set(-13.5, groundHeightAt(world.id, -13.5, 4) + 0.5, 4);
    root.add(fire);
    const fireLight = new THREE.PointLight(0xff7a2e, 2.8, 16);
    fireLight.position.set(-13.5, groundHeightAt(world.id, -13.5, 4) + 1.4, 4);
    root.add(fireLight);

    // Dense instanced jungle palms/trees with color variation (sequential cursor avoids origin artifacts!)
    const jMax = 72;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 6.2, 7);
    const canopyGeo = new THREE.ConeGeometry(2.8, 2.6, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3822, roughness: 0.95 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, jMax);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, jMax);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let placed = 0;
    for (let i = 0; i < jMax * 2 && placed < jMax; i++) {
      const ang = (i / jMax) * Math.PI * 2 + rand() * 0.25;
      const rad = 13.5 + rand() * 32;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      const ty = groundHeightAt(world.id, tx, tz);
      if (ty < -0.15) continue;
      // Keep spawn area, third-person camera behind spawn, and sightline to volcano unobstructed
      if (Math.hypot(tx, tz - 12.5) < 11.0) continue;
      if (Math.abs(tx) < 5.5 && tz > -26 && tz < 14) continue;
      const sc = 0.8 + rand() * 0.62;
      dummy.position.set(tx, ty + 3.0 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(tx, ty + 6.4 * sc, tz);
      dummy.scale.set(sc * 1.18, sc * 0.95, sc * 1.18);
      dummy.updateMatrix();
      canopies.setMatrixAt(placed, dummy.matrix);
      tint.setHSL(0.28 + rand() * 0.08, 0.52, 0.26 + rand() * 0.14);
      canopies.setColorAt(placed, tint);
      placed++;
    }
    trunks.count = placed;
    canopies.count = placed;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    root.add(trunks, canopies);
    disposables.push(rockMat, arch.geometry, backWall.geometry, fire.geometry, trunkGeo, canopyGeo, trunkMat, canopyMat);

    // Sculpted prehistoric hunters & gatherers in furs and leather
    const primalTunics = [0x7c4f2b, 0x5d3d24, 0x8f5f35, 0x4b3322];
    for (let i = 0; i < 4; i++) {
      const npc = buildSculptedHumanNpc(
        i + 2,
        {
          primary: primalTunics[i % primalTunics.length],
          secondary: 0x362216,
          cloth: i % 2 === 0 ? 0xa37850 : 0x6b4226,
          metal: 0xd6c7b2,
          accent: 0xf97316,
          leather: 0x3b2214,
          showCape: true,
        },
        charTextures,
        disposables
      );
      const nx = -8 + i * 5;
      const nz = 2 - (i % 2) * 8;
      npc.group.position.set(nx, groundHeightAt(world.id, nx, nz), nz);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: nx,
        homeZ: nz,
        axis: i % 2 === 0 ? 'x' : 'z',
        span: 4.2,
        speed: 0.95 + i * 0.14,
        phase: i,
      });
    }
  } else if (world.id === 'futur') {
    // Glass skyscrapers with neon edges & glowing skybridges
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f2a44,
      emissive: new THREE.Color(0x06b6d4),
      emissiveMap: textures.neonTowerEmissive,
      emissiveIntensity: 0.95,
      metalness: 0.72,
      roughness: 0.12,
      clearcoat: 1.0,
    });
    const neonCyan = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 2.3,
    });
    buildingEmissiveMats.push(glassMat);
    lampEmissiveMats.push(neonCyan);
    disposables.push(glassMat, neonCyan);

    // Central Flèche Quantique landmark
    const spire = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 5.2, 42, 6), glassMat);
    s1.position.y = 21;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.28, 12, 48), neonCyan);
    halo.position.y = 28;
    halo.rotation.x = Math.PI * 0.35;
    spire.add(s1, halo);
    spire.position.set(0, 0, -34);
    root.add(spire);
    colliders.push({ x: 0, z: -34, radius: 5.4 });
    disposables.push(s1.geometry, halo.geometry);

    const towers: Array<[number, number, number, number]> = [
      [-18, -22, 8, 34],
      [18, -22, 8, 30],
      [-22, 2, 9, 26],
      [22, 2, 9, 28],
      [-18, 22, 8, 24],
      [18, 22, 8, 22],
      [-34, -10, 10, 44],
      [34, -10, 10, 42],
    ];
    for (const [tx, tz, tw, th] of towers) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), glassMat);
      m.position.set(tx, th / 2, tz);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.2, 0.3, tw + 0.2), neonCyan);
      strip.position.set(tx, th * 0.85, tz);
      root.add(m, strip);
      colliders.push({ x: tx, z: tz, radius: tw * 0.56 });
      disposables.push(m.geometry, strip.geometry);
    }

    // Hovering flying shuttles streaming through the sky!
    const shuttleCols = [0x0ea5e9, 0xe2e8f0, 0x8b5cf6, 0x14b8a6, 0xf43f5e, 0x38bdf8];
    for (let i = 0; i < 8; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneX = -11 + (i % 4) * 7.5;
      const altitude = 9 + (i % 3) * 5.2;
      const shuttle = buildCompositeCar(shuttleCols[i % shuttleCols.length], true, disposables);
      shuttle.rotation.y = dir === 1 ? Math.PI : 0;
      shuttle.position.set(laneX, altitude, -40 + i * 11);
      root.add(shuttle);
      vehicles.push({
        group: shuttle,
        laneX,
        dir,
        speed: 14 + (i % 4) * 3.5,
        range: 52,
        baseY: altitude,
        flying: true,
        phase: i * 0.9,
      });
    }

    // Sculpted futuristic citizens & pilots in sleek synthwear
    const cyberSuits = [0x1e293b, 0x0f172a, 0x334155, 0x164e63];
    const cyberAccents = [0x22d3ee, 0xa855f7, 0x38bdf8, 0x34d399];
    for (let i = 0; i < 4; i++) {
      const npc = buildSculptedHumanNpc(
        i + 1,
        {
          primary: cyberSuits[i % cyberSuits.length],
          secondary: 0x0f172a,
          cloth: cyberAccents[i % cyberAccents.length],
          metal: 0x94a3b8,
          accent: cyberAccents[i % cyberAccents.length],
          leather: 0x1e293b,
          hair: i % 2 === 0 ? 0x38bdf8 : 0x1b1615,
          showCape: false,
        },
        charTextures,
        disposables
      );
      const nx = -8 + i * 5.2;
      npc.group.position.set(nx, 0, 8 - (i % 2) * 14);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: nx,
        homeZ: 8 - (i % 2) * 14,
        axis: 'x',
        span: 4.2,
        speed: 1.1,
        phase: i,
      });
    }
  } else if (world.id === 'antiquite') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xeadfc8, roughness: 0.62 });
    const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xd4a24a, metalness: 0.88, roughness: 0.24 });
    // Stepped Temple landmark
    for (let tier = 0; tier < 4; tier++) {
      const w = 18 - tier * 3.6;
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, w * 0.85), marbleMat);
      step.position.set(0, 1.1 + tier * 2.2, -31);
      step.castShadow = true;
      root.add(step);
      disposables.push(step.geometry);
    }
    const sunDisc = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 10, 32), goldMat);
    sunDisc.position.set(0, 13.5, -31);
    root.add(sunDisc);
    colliders.push({ x: 0, z: -31, radius: 9 });

    // Doric colonnade flanking main plaza
    const colGeo = new THREE.CylinderGeometry(0.55, 0.65, 7.2, 14);
    for (let i = 0; i < 6; i++) {
      for (const sx of [-9.5, 9.5]) {
        const col = new THREE.Mesh(colGeo, marbleMat);
        const cz = -16 + i * 6.5;
        col.position.set(sx, 3.6, cz);
        col.castShadow = true;
        root.add(col);
        colliders.push({ x: sx, z: cz, radius: 0.72 });
      }
    }
    disposables.push(marbleMat, goldMat, sunDisc.geometry, colGeo);

    // Sculpted Antiquity scholars & citizens in draped ivory/teal/gold tunics
    const togaCloths = [0x14536a, 0x92400e, 0x1e40af, 0x7f1d1d];
    for (let i = 0; i < 4; i++) {
      const npc = buildSculptedHumanNpc(
        i,
        {
          primary: 0xece3cf,
          secondary: 0x8b6c4a,
          cloth: togaCloths[i % togaCloths.length],
          metal: 0xd4a24a,
          accent: 0xfacc15,
          leather: 0x5c3c24,
          showCape: true,
        },
        charTextures,
        disposables
      );
      npc.group.position.set(-5 + i * 3.4, 0, -4 + (i % 2) * 10);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: -5 + i * 3.4,
        homeZ: -4 + (i % 2) * 10,
        axis: 'z',
        span: 4,
        speed: 0.9,
        phase: i,
      });
    }
  } else if (world.id === 'moyenage') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8f8a82,
      map: textures.stoneCobbleColor,
      bumpMap: textures.stoneCobbleBump,
      bumpScale: 0.05,
      roughness: 0.9,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7c2d26, roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88 });
    const keep = new THREE.Mesh(new THREE.BoxGeometry(12, 18, 12), stoneMat);
    keep.position.set(0, 9, -28);
    keep.castShadow = true;
    root.add(keep);
    colliders.push({ x: 0, z: -28, radius: 7.2 });

    const turretGeo = new THREE.CylinderGeometry(2.3, 2.5, 22, 12);
    const roofGeo = new THREE.ConeGeometry(3.0, 5.5, 12);
    for (const sx of [-6, 6]) {
      for (const sz of [-34, -22]) {
        const t = new THREE.Mesh(turretGeo, stoneMat);
        t.position.set(sx, 11, sz);
        const r = new THREE.Mesh(roofGeo, roofMat);
        r.position.set(sx, 24.5, sz);
        root.add(t, r);
      }
    }
    // Bridge over moat
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.35, 11), woodMat);
    bridge.position.set(0, 0.15, 25);
    root.add(bridge);
    // Market stalls
    const stallGeo = new THREE.BoxGeometry(3.4, 2.6, 2.4);
    for (const sx of [-10, 10]) {
      for (const sz of [-8, 4]) {
        const s = new THREE.Mesh(stallGeo, woodMat);
        s.position.set(sx, 1.3, sz);
        const awn = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.0), roofMat);
        awn.position.set(sx, 2.8, sz);
        root.add(s, awn);
        colliders.push({ x: sx, z: sz, radius: 1.9 });
        disposables.push(awn.geometry);
      }
    }
    disposables.push(stoneMat, roofMat, woodMat, keep.geometry, turretGeo, roofGeo, bridge.geometry, stallGeo);

    // Sculpted medieval villagers & merchants in wool tunics and cloaks
    const medievalTunics = [0x52362a, 0x3f4e3c, 0x6b2c2c, 0x3b4459];
    const medievalCloaks = [0x7c2d26, 0x4b3b2c, 0x2f4858, 0x6b4f2d];
    for (let i = 0; i < 4; i++) {
      const npc = buildSculptedHumanNpc(
        i + 3,
        {
          primary: medievalTunics[i % medievalTunics.length],
          secondary: 0x2c221d,
          cloth: medievalCloaks[i % medievalCloaks.length],
          metal: 0x94a3b8,
          accent: 0xd9a84e,
          leather: 0x3b2618,
          showCape: i % 2 === 0,
        },
        charTextures,
        disposables
      );
      npc.group.position.set(-6 + i * 4, 0, 2);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: -6 + i * 4,
        homeZ: 2,
        axis: 'z',
        span: 5.5,
        speed: 0.95 + (i % 2) * 0.15,
        phase: i,
      });
    }
  } else if (world.id === 'aurelia') {
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0x9c4627, roughness: 0.92 });
    const monoMat = new THREE.MeshPhysicalMaterial({ color: 0x232024, metalness: 0.85, roughness: 0.2 });
    const goldGlow = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 1.8,
    });
    const monolith = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), monoMat);
    monolith.scale.set(0.65, 3.4, 0.65);
    monolith.position.set(0, 14, -30);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.3, 10, 36), goldGlow);
    ring.position.set(0, 14, -30);
    root.add(monolith, ring);
    colliders.push({ x: 0, z: -30, radius: 4 });

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const dist = 34 + (i % 2) * 8;
      const h = 11 + rand() * 14;
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(5, 8.5, h, 8), mesaMat);
      mesa.position.set(Math.cos(a) * dist, h / 2 - 1, Math.sin(a) * dist);
      root.add(mesa);
      disposables.push(mesa.geometry);
    }
    disposables.push(mesaMat, monoMat, goldGlow, monolith.geometry, ring.geometry);

    // Sculpted solar desert explorers on Aurelia-IV
    for (let i = 0; i < 3; i++) {
      const npc = buildSculptedHumanNpc(
        i + 1,
        {
          primary: i % 2 === 0 ? 0xc27848 : 0x8f4b28,
          secondary: 0x452619,
          cloth: 0xd97706,
          metal: 0xd9a05b,
          accent: 0xfde047,
          leather: 0x5c3420,
          showCape: true,
        },
        charTextures,
        disposables
      );
      const nx = -6 + i * 6;
      const nz = 4 - (i % 2) * 8;
      npc.group.position.set(nx, groundHeightAt(world.id, nx, nz), nz);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: nx,
        homeZ: nz,
        axis: i % 2 === 0 ? 'x' : 'z',
        span: 4.0,
        speed: 0.9,
        phase: i * 1.2,
      });
    }
  } else if (world.id === 'cryos') {
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 0.35,
      metalness: 0.15,
      roughness: 0.12,
      clearcoat: 1.0,
    });
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      metalness: 0.25,
      roughness: 0.15,
      clearcoat: 1.0,
    });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rad = 18 + (i % 3) * 8;
      const h = 8 + rand() * 18;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8 + rand() * 1.4, h, 6), iceMat);
      spire.position.set(Math.cos(a) * rad, h / 2 - 0.5, Math.sin(a) * rad);
      root.add(spire);
      disposables.push(spire.geometry);
    }
    // Research habitat domes
    for (const [dx, dz] of [
      [-10, -14],
      [10, -16],
    ]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
      dome.position.set(dx, 0, dz);
      root.add(dome);
      colliders.push({ x: dx, z: dz, radius: 4.5 });
      disposables.push(dome.geometry);
    }
    // Dynamic Aurora borealis curtains floating high in sky
    const aurMat = new THREE.MeshBasicMaterial({
      color: 0x38f2c2,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(78, 16, 12, 1), aurMat);
      ribbon.position.set(-10 + i * 12, 34 + i * 4, -36 - i * 6);
      ribbon.rotation.y = (i - 1) * 0.25;
      root.add(ribbon);
      auroraMeshes.push(ribbon);
      disposables.push(ribbon.geometry);
    }
    disposables.push(iceMat, domeMat, aurMat);

    // Sculpted arctic exobiologists on Cryos-9
    for (let i = 0; i < 3; i++) {
      const npc = buildSculptedHumanNpc(
        i,
        {
          primary: 0xdbeafe,
          secondary: 0x1e3a5f,
          cloth: i % 2 === 0 ? 0x0ea5e9 : 0x38bdf8,
          metal: 0xbae6fd,
          accent: 0x67e8f9,
          leather: 0x28374a,
          showCape: true,
        },
        charTextures,
        disposables
      );
      const nx = -6 + i * 6;
      const nz = 3 - (i % 2) * 7;
      npc.group.position.set(nx, groundHeightAt(world.id, nx, nz), nz);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: nx,
        homeZ: nz,
        axis: i % 2 === 0 ? 'z' : 'x',
        span: 3.8,
        speed: 0.88,
        phase: i * 1.5,
      });
    }
  } else if (world.id === 'sylvaria') {
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f6e59, roughness: 0.85 });
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: new THREE.Color(0x34d399),
      emissiveIntensity: 0.9,
      roughness: 0.28,
      clearcoat: 0.65,
    });
    const capAltMat = new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      emissive: new THREE.Color(0x818cf8),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + rand() * 0.2;
      const rad = 11 + rand() * 28;
      const mx = Math.cos(a) * rad;
      const mz = Math.sin(a) * rad;
      const my = groundHeightAt(world.id, mx, mz);
      if (my < -0.15) continue;
      const h = 4.5 + rand() * 9;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.72, h, 10), stemMat);
      stem.position.set(mx, my + h / 2, mz);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(2.4 + rand() * 2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        i % 3 === 0 ? capAltMat : capMat
      );
      cap.position.set(mx, my + h, mz);
      root.add(stem, cap);
      disposables.push(stem.geometry, cap.geometry);
    }
    disposables.push(stemMat, capMat, capAltMat);

    // Sculpted sylvan botanists on Sylvaria-Prime
    for (let i = 0; i < 3; i++) {
      const npc = buildSculptedHumanNpc(
        i + 2,
        {
          primary: 0x1d4d3e,
          secondary: 0x142b24,
          cloth: i % 2 === 0 ? 0x10b981 : 0x6366f1,
          metal: 0x6ee7b7,
          accent: 0x4ade80,
          leather: 0x3b2c20,
          showCape: true,
        },
        charTextures,
        disposables
      );
      const nx = -6 + i * 6;
      const nz = 4 - (i % 2) * 8;
      npc.group.position.set(nx, groundHeightAt(world.id, nx, nz), nz);
      root.add(npc.group);
      npcs.push({
        group: npc.group,
        rig: npc.rig,
        homeX: nx,
        homeZ: nz,
        axis: i % 2 === 0 ? 'x' : 'z',
        span: 4.0,
        speed: 0.92,
        phase: i * 1.3,
      });
    }
  }

  // 3. Temporal Portal (leads to Atlas / Eras & Planets)
  const portal = buildPortal(world.accentHex, disposables);
  const px = world.portalPos[0];
  const pz = world.portalPos[1];
  portal.group.position.set(px, groundHeightAt(world.id, px, pz), pz);
  root.add(portal.group);

  // 4. 3 Quest Beacons placed on open reachable coordinates
  const beaconCoords: Array<[number, number]> =
    world.id === 'present'
      ? [
          [-3.2, 2],
          [3.2, -7],
          [-6.5, -18],
        ]
      : world.id === 'prehistoire'
      ? [
          [7, 4],
          [8, -9],
          [-6, -6],
        ]
      : [
          [-7, 2],
          [8, -4],
          [-5, -10],
        ];
  for (let i = 0; i < beaconCoords.length; i++) {
    const [bx, bz] = beaconCoords[i];
    const by = groundHeightAt(world.id, bx, bz);
    const b = buildQuestBeacon(`${world.id}-beacon-${i}`, world.accentHex, disposables);
    b.group.position.set(bx, by, bz);
    root.add(b.group);
    beacons.push({
      id: `${world.id}-beacon-${i}`,
      group: b.group,
      core: b.core,
      ring: b.ring,
      x: bx,
      y: by,
      z: bz,
      collected: false,
    });
  }

  // 5. 3 Hidden/Explore Treasure Chests per world
  const worldTreasures = getTreasuresForWorld(world.id);
  for (const tSpec of worldTreasures) {
    const ty = groundHeightAt(world.id, tSpec.x, tSpec.z);
    const chest = buildTreasureChest(tSpec, disposables);
    chest.group.position.set(tSpec.x, ty, tSpec.z);
    chest.group.rotation.y = Math.atan2(-tSpec.x, -tSpec.z);
    root.add(chest.group);
    treasures.push({
      ...chest,
      x: tSpec.x,
      y: ty,
      z: tSpec.z,
      opened: false,
      openProgress: 0,
    });
  }

  return {
    root,
    colliders,
    waterMat,
    waterMesh,
    lampEmissiveMats,
    buildingEmissiveMats,
    vehicles,
    npcs,
    beacons,
    treasures,
    portalGroup: portal.group,
    portalRing: portal.ring,
    portalCore: portal.core,
    auroraMeshes,
    smokeMeshes,
    disposables,
  };
}
