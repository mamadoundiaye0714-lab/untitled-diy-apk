import * as THREE from 'three';
import {
  buildLoftData,
  buildSculptedCapeData,
  buildSculptedHeadData,
  computeArticulatedPose,
  type LoftRingSpec,
  type RawMeshData,
} from './sculptMath';
import type { CharacterMaterialSet } from './materials';
import type { CharacterSpec, PoseMode, SculptStyle } from './types';

export interface CharacterRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  cape: THREE.Group | null;
  relic: THREE.Group | null;
  rightHand: THREE.Group;
  applyPose: (mode: PoseMode, timeSec: number) => void;
  dispose: () => void;
}

function toBufferGeometry(data: RawMeshData): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function createTaperedStrand(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegs = 16,
  radialSegs = 10
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1.0, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegs + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    // Smooth organic swell near root, graceful taper to tip
    const r =
      baseRadius * (1 - t) + tipRadius * t + Math.sin(t * Math.PI) * baseRadius * 0.16;
    for (let j = 0; j < ringStride; j++) {
      const idx = i * ringStride + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  castShadow = true
): THREE.Mesh {
  geometries.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function addSculptedEyesAndBrows(
  headGroup: THREE.Group,
  spec: CharacterSpec,
  mats: CharacterMaterialSet,
  geos: THREE.BufferGeometry[],
  feminine: boolean
) {
  const r = spec.proportions.headRadius;
  const eyeY = r * 0.06;
  const eyeZ = r * 0.89;
  const eyeX = r * 0.31;
  const eyeRad = r * (feminine ? 0.14 : 0.125);

  // Subtle sculpted nose bridge & tip so profile always catches dramatic side shadow
  const noseBridgePts = [
    new THREE.Vector3(0, r * 0.18, r * 0.9),
    new THREE.Vector3(0, -r * 0.04, r * 0.99),
    new THREE.Vector3(0, -r * 0.22, r * 1.07),
  ];
  const noseBridge = makeMesh(
    createTaperedStrand(noseBridgePts, r * 0.052, r * 0.072, 10, 10),
    mats.skin,
    geos,
    false
  );
  headGroup.add(noseBridge);

  const noseTip = makeMesh(new THREE.SphereGeometry(r * 0.072, 12, 10), mats.skin, geos, false);
  noseTip.position.set(0, -r * 0.23, r * 1.05);
  noseTip.scale.set(1.12, 0.78, 0.95);
  headGroup.add(noseTip);

  for (const side of [-1, 1]) {
    const nostril = makeMesh(new THREE.SphereGeometry(r * 0.036, 10, 8), mats.skin, geos, false);
    nostril.position.set(side * r * 0.068, -r * 0.26, r * 0.98);
    nostril.scale.set(0.95, 0.65, 0.85);
    headGroup.add(nostril);

    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * eyeX, eyeY, eyeZ);
    eyePivot.rotation.y = side * 0.18;

    const sclera = makeMesh(
      new THREE.SphereGeometry(eyeRad, 16, 12),
      mats.eyeSclera,
      geos,
      false
    );
    sclera.scale.set(1.12, 0.86, 0.68);
    eyePivot.add(sclera);

    const iris = makeMesh(
      new THREE.SphereGeometry(eyeRad * 0.58, 12, 10),
      mats.eyeIris,
      geos,
      false
    );
    iris.position.set(0, 0, eyeRad * 0.44);
    iris.scale.set(1.0, 1.0, 0.42);
    eyePivot.add(iris);

    const pupil = makeMesh(
      new THREE.SphereGeometry(eyeRad * 0.3, 10, 8),
      mats.eyePupil,
      geos,
      false
    );
    pupil.position.set(0, 0, eyeRad * 0.62);
    pupil.scale.set(1, 1, 0.34);
    eyePivot.add(pupil);

    // Subtle crisp catchlight glint for lifelike sculpted expression
    const glint = makeMesh(
      new THREE.SphereGeometry(eyeRad * 0.13, 8, 6),
      mats.eyeSclera,
      geos,
      false
    );
    glint.position.set(side * eyeRad * 0.16, eyeRad * 0.18, eyeRad * 0.72);
    eyePivot.add(glint);

    // Upper sculpted eyelid / lash frame
    const lidCurve = createTaperedStrand(
      [
        new THREE.Vector3(-eyeRad * 1.15, eyeRad * 0.12, eyeRad * 0.22),
        new THREE.Vector3(0, eyeRad * 0.72, eyeRad * 0.52),
        new THREE.Vector3(eyeRad * 1.15, eyeRad * 0.1, eyeRad * 0.22),
      ],
      r * (feminine ? 0.036 : 0.03),
      r * 0.02,
      12,
      8
    );
    eyePivot.add(makeMesh(lidCurve, mats.hair, geos, false));

    headGroup.add(eyePivot);

    // Expressive sculpted eyebrow arc
    const browPts = [
      new THREE.Vector3(side * r * 0.12, eyeY + r * (feminine ? 0.24 : 0.2), r * 0.92),
      new THREE.Vector3(side * r * 0.34, eyeY + r * (feminine ? 0.3 : 0.24), r * 0.91),
      new THREE.Vector3(side * r * 0.56, eyeY + r * 0.19, r * 0.74),
    ];
    headGroup.add(
      makeMesh(
        createTaperedStrand(browPts, r * (feminine ? 0.028 : 0.044), r * 0.016, 10, 8),
        mats.hair,
        geos,
        false
      )
    );

    // Sculpted ear shell
    const ear = makeMesh(new THREE.SphereGeometry(r * 0.19, 12, 10), mats.skin, geos, false);
    ear.position.set(side * r * 0.84, -r * 0.02, -r * 0.06);
    ear.scale.set(0.42, 0.98, 0.72);
    ear.rotation.z = side * -0.14;
    ear.rotation.y = side * 0.22;
    headGroup.add(ear);
  }

  // Sculpted upper/lower lip silhouette
  const upperLipPts = [
    new THREE.Vector3(-r * 0.19, -r * 0.46, r * 0.86),
    new THREE.Vector3(0, -r * 0.44, r * 0.96),
    new THREE.Vector3(r * 0.19, -r * 0.46, r * 0.86),
  ];
  headGroup.add(
    makeMesh(
      createTaperedStrand(upperLipPts, r * 0.032, r * 0.032, 10, 8),
      mats.lip,
      geos,
      false
    )
  );
  const lowerLipPts = [
    new THREE.Vector3(-r * 0.16, -r * 0.52, r * 0.85),
    new THREE.Vector3(0, -r * 0.54, r * 0.95),
    new THREE.Vector3(r * 0.16, -r * 0.52, r * 0.85),
  ];
  headGroup.add(
    makeMesh(
      createTaperedStrand(lowerLipPts, r * 0.038, r * 0.038, 10, 8),
      mats.lip,
      geos,
      false
    )
  );
}

function addSculptedBoot(
  kneeGroup: THREE.Group,
  shinLen: number,
  limbScale: number,
  mats: CharacterMaterialSet,
  geos: THREE.BufferGeometry[],
  side: number
) {
  // Calf/shin anatomical loft
  const shinRings: LoftRingSpec[] = [
    { y: 0, rx: 0.058 * limbScale, rz: 0.064 * limbScale },
    { y: -shinLen * 0.26, rx: 0.068 * limbScale, rz: 0.075 * limbScale, offsetZ: -0.012 * limbScale },
    { y: -shinLen * 0.68, rx: 0.05 * limbScale, rz: 0.056 * limbScale, offsetZ: -0.004 * limbScale },
    { y: -shinLen * 0.96, rx: 0.044 * limbScale, rz: 0.05 * limbScale },
  ];
  const shin = makeMesh(toBufferGeometry(buildLoftData(shinRings, 20)), mats.secondary, geos);
  kneeGroup.add(shin);

  // Sculpted knee armor cop (sleek tapered shield rather than bulbous gold sphere)
  const kneeCap = makeMesh(
    new THREE.SphereGeometry(0.056 * limbScale, 16, 12),
    mats.metal,
    geos
  );
  kneeCap.position.set(0, -0.01 * limbScale, 0.048 * limbScale);
  kneeCap.scale.set(0.86, 1.15, 0.48);
  kneeGroup.add(kneeCap);

  // Sculpted upper shin greave collar
  const cuff = makeMesh(
    new THREE.TorusGeometry(0.064 * limbScale, 0.01 * limbScale, 10, 20),
    mats.metal,
    geos
  );
  cuff.rotation.x = Math.PI / 2 - 0.12;
  cuff.position.set(0, -shinLen * 0.14, 0.004);
  kneeGroup.add(cuff);

  // Sculpted leather ankle & arched boot foot resting flush at y = -shinLen
  const bootY = -shinLen;
  const footGroup = new THREE.Group();
  footGroup.position.set(0, bootY, 0);
  footGroup.rotation.y = side * 0.16;

  // Main rounded vamp/toe shaped cleanly
  const vampGeo = new THREE.SphereGeometry(0.06 * limbScale, 18, 12);
  const vamp = makeMesh(vampGeo, mats.leather, geos);
  vamp.scale.set(0.95, 0.62, 2.15);
  vamp.position.set(0, 0.042 * limbScale, 0.062 * limbScale);
  footGroup.add(vamp);

  // Subtle bronze toe guard
  const toeCap = makeMesh(
    new THREE.SphereGeometry(0.048 * limbScale, 14, 10),
    mats.metal,
    geos
  );
  toeCap.scale.set(0.92, 0.48, 0.85);
  toeCap.position.set(0, 0.032 * limbScale, 0.145 * limbScale);
  footGroup.add(toeCap);

  // Sculpted sole pad sitting flat at local y = 0
  const soleRings: LoftRingSpec[] = [
    { y: 0, rx: 0.058 * limbScale, rz: 0.138 * limbScale, offsetZ: 0.062 * limbScale },
    { y: 0.022 * limbScale, rx: 0.062 * limbScale, rz: 0.142 * limbScale, offsetZ: 0.062 * limbScale },
  ];
  const sole = makeMesh(toBufferGeometry(buildLoftData(soleRings, 18)), mats.secondary, geos);
  footGroup.add(sole);

  kneeGroup.add(footGroup);
}

function addSculptedHand(
  elbowGroup: THREE.Group,
  forearmLen: number,
  limbScale: number,
  mats: CharacterMaterialSet,
  geos: THREE.BufferGeometry[],
  side: number
) {
  const handGroup = new THREE.Group();
  handGroup.position.set(0, -forearmLen, 0);

  const palm = makeMesh(
    new THREE.SphereGeometry(0.042 * limbScale, 12, 10),
    mats.skin,
    geos
  );
  palm.scale.set(0.85, 1.15, 0.62);
  palm.position.set(0, -0.028 * limbScale, 0);
  handGroup.add(palm);

  // Gently curled sculpted fingers
  const fingerAngles = [-0.22, -0.07, 0.08, 0.22];
  for (let i = 0; i < 4; i++) {
    const fLen = (i === 1 || i === 2 ? 0.048 : 0.04) * limbScale;
    const fPts = [
      new THREE.Vector3(Math.sin(fingerAngles[i]) * 0.034 * limbScale, -0.06 * limbScale, 0.008 * limbScale),
      new THREE.Vector3(Math.sin(fingerAngles[i]) * 0.036 * limbScale, -0.06 * limbScale - fLen * 0.6, 0.024 * limbScale),
      new THREE.Vector3(Math.sin(fingerAngles[i]) * 0.032 * limbScale, -0.06 * limbScale - fLen, 0.032 * limbScale),
    ];
    const finger = makeMesh(
      createTaperedStrand(fPts, 0.009 * limbScale, 0.007 * limbScale, 6, 6),
      mats.skin,
      geos,
      false
    );
    handGroup.add(finger);
  }

  // Thumb
  const thumbPts = [
    new THREE.Vector3(-side * 0.032 * limbScale, -0.022 * limbScale, 0.015 * limbScale),
    new THREE.Vector3(-side * 0.045 * limbScale, -0.046 * limbScale, 0.032 * limbScale),
  ];
  handGroup.add(
    makeMesh(
      createTaperedStrand(thumbPts, 0.011 * limbScale, 0.008 * limbScale, 6, 6),
      mats.skin,
      geos,
      false
    )
  );

  elbowGroup.add(handGroup);
  return handGroup;
}

function addCharacterHairAndHeadgear(
  headGroup: THREE.Group,
  spec: CharacterSpec,
  mats: CharacterMaterialSet,
  geos: THREE.BufferGeometry[]
) {
  const r = spec.proportions.headRadius;

  if (spec.id === 'kael') {
    // Lush full sculpted hair shell seated above brow line so sculpted face & eyes shine cleanly
    const crownCap = makeMesh(new THREE.SphereGeometry(r * 1.1, 28, 20), mats.hair, geos);
    crownCap.scale.set(0.95, 1.0, 1.06);
    crownCap.position.set(0, r * 0.34, -r * 0.16);
    headGroup.add(crownCap);

    const napeVolume = makeMesh(new THREE.SphereGeometry(r * 0.92, 22, 16), mats.hair, geos);
    napeVolume.scale.set(0.9, 1.02, 0.9);
    napeVolume.position.set(0, -r * 0.1, -r * 0.38);
    headGroup.add(napeVolume);

    const locks: Array<{ pts: [number, number, number][]; rad: number }> = [
      // Swept-back forehead crown locks framing temples without covering eyes
      { pts: [[0, r * 1.04, r * 0.2], [r * 0.36, r * 0.92, r * 0.66], [r * 0.72, r * 0.56, r * 0.68]], rad: r * 0.22 },
      { pts: [[-r * 0.08, r * 1.04, r * 0.2], [-r * 0.42, r * 0.9, r * 0.66], [-r * 0.76, r * 0.52, r * 0.66]], rad: r * 0.22 },
      // Side temple hair sweeps behind cheeks
      { pts: [[r * 0.44, r * 0.88, r * 0.04], [r * 0.82, r * 0.46, r * 0.26], [r * 0.86, -r * 0.24, r * 0.08]], rad: r * 0.2 },
      { pts: [[-r * 0.44, r * 0.88, r * 0.04], [-r * 0.82, r * 0.46, r * 0.26], [-r * 0.86, -r * 0.24, r * 0.08]], rad: r * 0.2 },
      // Layered swept back locks
      { pts: [[0, r * 0.98, -r * 0.28], [0, r * 0.38, -r * 1.12], [0, -r * 0.52, -r * 1.06]], rad: r * 0.3 },
      { pts: [[r * 0.38, r * 0.86, -r * 0.25], [r * 0.56, r * 0.28, -r * 1.02], [r * 0.65, -r * 0.54, -r * 0.88]], rad: r * 0.24 },
      { pts: [[-r * 0.38, r * 0.86, -r * 0.25], [-r * 0.56, r * 0.28, -r * 1.02], [-r * 0.65, -r * 0.54, -r * 0.88]], rad: r * 0.24 },
    ];
    for (const lock of locks) {
      const vecs = lock.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      headGroup.add(makeMesh(createTaperedStrand(vecs, lock.rad, r * 0.05, 14, 10), mats.hair, geos));
    }

    // Golden brow circlet band resting cleanly above eyebrows
    const circlet = makeMesh(new THREE.TorusGeometry(r * 0.99, r * 0.042, 10, 32), mats.metal, geos);
    circlet.rotation.x = Math.PI / 2 - 0.16;
    circlet.position.set(0, r * 0.5, -r * 0.04);
    circlet.scale.set(0.95, 1.08, 1);
    headGroup.add(circlet);

    const gem = makeMesh(new THREE.OctahedronGeometry(r * 0.1, 1), mats.accent, geos, false);
    gem.position.set(0, r * 0.6, r * 0.99);
    gem.scale.set(0.82, 1.25, 0.48);
    headGroup.add(gem);
  } else if (spec.id === 'lyra') {
    // Graceful parted sculpted hair + long curved ceremonial braid + crescent diadem
    const hairShell = makeMesh(new THREE.SphereGeometry(r * 1.08, 24, 18), mats.hair, geos);
    hairShell.scale.set(0.94, 1.08, 1.06);
    hairShell.position.set(0, r * 0.15, -r * 0.12);
    headGroup.add(hairShell);

    const sideSweeps = [-1, 1];
    for (const s of sideSweeps) {
      const pts = [
        new THREE.Vector3(0, r * 1.08, r * 0.24),
        new THREE.Vector3(s * r * 0.58, r * 0.72, r * 0.72),
        new THREE.Vector3(s * r * 0.88, r * 0.06, r * 0.48),
        new THREE.Vector3(s * r * 0.92, -r * 0.92, r * 0.2),
      ];
      headGroup.add(makeMesh(createTaperedStrand(pts, r * 0.24, r * 0.06, 16, 10), mats.hair, geos));
    }

    // Long sculpted braid flowing down her back
    const braidPts = [
      new THREE.Vector3(0, r * 0.35, -r * 0.96),
      new THREE.Vector3(r * 0.08, -r * 0.65, -r * 1.18),
      new THREE.Vector3(-r * 0.05, -r * 1.85, -r * 1.25),
      new THREE.Vector3(r * 0.04, -r * 3.05, -r * 1.05),
    ];
    headGroup.add(makeMesh(createTaperedStrand(braidPts, r * 0.25, r * 0.09, 20, 10), mats.hair, geos));

    // Gold rings along braid
    for (const t of [0.35, 0.65, 0.9]) {
      const ring = makeMesh(new THREE.TorusGeometry(r * (0.22 - t * 0.1), r * 0.025, 8, 16), mats.metal, geos, false);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, r * (0.35 - t * 3.1), -r * (1.1 + Math.sin(t * Math.PI) * 0.18));
      headGroup.add(ring);
    }

    // Astral crescent diadem
    const diadem = makeMesh(
      new THREE.TorusGeometry(r * 0.98, r * 0.05, 10, 28, Math.PI * 1.15),
      mats.metal,
      geos
    );
    diadem.rotation.x = Math.PI / 2 - 0.35;
    diadem.rotation.z = -Math.PI * 0.075;
    diadem.position.set(0, r * 0.45, 0.04);
    headGroup.add(diadem);

    const star = makeMesh(new THREE.OctahedronGeometry(r * 0.14, 1), mats.accent, geos, false);
    star.position.set(0, r * 0.86, r * 0.85);
    star.scale.set(0.8, 1.3, 0.45);
    headGroup.add(star);
  } else if (spec.id === 'torg') {
    // Domed bronze viking/forge helm with sweeping sculpted horns & braided beard
    const helm = makeMesh(new THREE.SphereGeometry(r * 1.12, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.metal, geos);
    helm.scale.set(0.95, 1.05, 1.06);
    helm.position.set(0, r * 0.14, -r * 0.03);
    headGroup.add(helm);

    // Sculpted rim band
    const rim = makeMesh(new THREE.TorusGeometry(r * 1.05, r * 0.075, 12, 28), mats.metal, geos);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, r * 0.28, -r * 0.02);
    rim.scale.set(0.95, 1.05, 1);
    headGroup.add(rim);

    // Swept dorsal crest
    const crestPts = [
      new THREE.Vector3(0, r * 0.35, r * 1.05),
      new THREE.Vector3(0, r * 1.28, r * 0.2),
      new THREE.Vector3(0, r * 1.15, -r * 0.85),
    ];
    headGroup.add(makeMesh(createTaperedStrand(crestPts, r * 0.14, r * 0.07, 14, 10), mats.metal, geos));

    // Curved bronze horns
    for (const s of [-1, 1]) {
      const hornPts = [
        new THREE.Vector3(s * r * 0.86, r * 0.45, r * 0.04),
        new THREE.Vector3(s * r * 1.48, r * 0.72, r * 0.18),
        new THREE.Vector3(s * r * 1.62, r * 1.32, r * 0.58),
      ];
      headGroup.add(makeMesh(createTaperedStrand(hornPts, r * 0.16, r * 0.025, 16, 10), mats.cloth, geos));
    }

    // Thick sculpted braided beard
    const beardRings: LoftRingSpec[] = [
      { y: -r * 0.48, rx: r * 0.62, rz: r * 0.42, offsetZ: r * 0.62 },
      { y: -r * 0.92, rx: r * 0.56, rz: r * 0.36, offsetZ: r * 0.68 },
      { y: -r * 1.42, rx: r * 0.34, rz: r * 0.24, offsetZ: r * 0.64 },
      { y: -r * 1.78, rx: r * 0.12, rz: r * 0.11, offsetZ: r * 0.55 },
    ];
    headGroup.add(makeMesh(toBufferGeometry(buildLoftData(beardRings, 18)), mats.hair, geos));

    // Beard brass clasp
    const clasp = makeMesh(new THREE.TorusGeometry(r * 0.28, r * 0.045, 8, 16), mats.metal, geos, false);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, -r * 1.36, r * 0.64);
    headGroup.add(clasp);
  } else {
    // Sora: sculpted nomad hood/cowl + sleek dark hair locks framing face
    const hairBack = makeMesh(new THREE.SphereGeometry(r * 1.04, 20, 16), mats.hair, geos);
    hairBack.position.set(0, r * 0.12, -r * 0.1);
    headGroup.add(hairBack);

    // Side bangs framing cheeks
    for (const s of [-1, 1]) {
      const bang = [
        new THREE.Vector3(s * r * 0.32, r * 0.85, r * 0.58),
        new THREE.Vector3(s * r * 0.68, r * 0.25, r * 0.72),
        new THREE.Vector3(s * r * 0.6, -r * 0.42, r * 0.54),
      ];
      headGroup.add(makeMesh(createTaperedStrand(bang, r * 0.18, r * 0.04, 12, 8), mats.hair, geos));
    }

    // Open-front sculpted nomad cowl (SphereGeometry +Z front is phi = PI/2, back is 3*PI/2)
    const cowlGeo = new THREE.SphereGeometry(
      r * 1.24,
      26,
      20,
      Math.PI * 0.82,
      Math.PI * 1.36,
      0,
      Math.PI * 0.78
    );
    const cowl = makeMesh(cowlGeo, mats.cloth, geos);
    cowl.scale.set(1.04, 1.08, 1.18);
    cowl.position.set(0, r * 0.16, -r * 0.22);
    headGroup.add(cowl);

    // Beveled cowl rim framing face
    const rim = makeMesh(new THREE.TorusGeometry(r * 1.08, r * 0.08, 10, 26, Math.PI * 1.28), mats.metal, geos);
    rim.rotation.z = -Math.PI * 0.14;
    rim.position.set(0, r * 0.12, r * 0.34);
    headGroup.add(rim);
  }
}

function buildWeaponOrRelic(
  spec: CharacterSpec,
  rightHand: THREE.Group,
  mats: CharacterMaterialSet,
  geos: THREE.BufferGeometry[],
  torsoRoot: THREE.Group
): THREE.Group | null {
  if (spec.id === 'kael') {
    // Sculpted Chrono-Blade with brass hourglass guard & glowing crystal core
    const sword = new THREE.Group();
    sword.position.set(0, -0.05, 0.03);
    sword.rotation.x = Math.PI * 0.38;

    const hilt = makeMesh(new THREE.CylinderGeometry(0.02, 0.024, 0.28, 14), mats.leather, geos);
    sword.add(hilt);

    const pommel = makeMesh(new THREE.OctahedronGeometry(0.036, 1), mats.metal, geos);
    pommel.position.y = -0.15;
    sword.add(pommel);

    // Curved sculpted crossguard
    const guardPts = [
      new THREE.Vector3(-0.18, 0.14, 0),
      new THREE.Vector3(-0.08, 0.11, 0.01),
      new THREE.Vector3(0, 0.13, 0),
      new THREE.Vector3(0.08, 0.11, 0.01),
      new THREE.Vector3(0.18, 0.14, 0),
    ];
    sword.add(makeMesh(createTaperedStrand(guardPts, 0.022, 0.022, 16, 10), mats.metal, geos));

    // Glowing hourglass core inside guard
    const core = makeMesh(new THREE.SphereGeometry(0.042, 14, 12), mats.accent, geos, false);
    core.position.y = 0.14;
    core.scale.set(0.75, 1.15, 0.65);
    sword.add(core);

    // Graceful tapered blade via ExtrudeGeometry with bevels
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.055, 0.22, 0.042, 0.72);
    bladeShape.lineTo(0, 1.08);
    bladeShape.lineTo(-0.042, 0.72);
    bladeShape.quadraticCurveTo(-0.055, 0.22, 0, 0);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0.15, -0.006);
    const blade = makeMesh(bladeGeo, mats.steel, geos);
    sword.add(blade);

    // Inner glowing energy fuller
    const fuller = makeMesh(new THREE.CylinderGeometry(0.007, 0.011, 0.72, 8), mats.accent, geos, false);
    fuller.position.set(0, 0.56, 0);
    sword.add(fuller);

    sword.name = 'defaultWeapon';
    rightHand.add(sword);

    // Orbiting Chrono-Halo behind shoulders
    const relic = new THREE.Group();
    relic.position.set(0, 0.44, -0.2);
    const halo = makeMesh(new THREE.TorusGeometry(0.32, 0.012, 10, 40), mats.metal, geos);
    relic.add(halo);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tick = makeMesh(new THREE.OctahedronGeometry(0.025, 0), mats.accent, geos, false);
      tick.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
      relic.add(tick);
    }
    torsoRoot.add(relic);
    return relic;
  }

  if (spec.id === 'lyra') {
    // Floating sculpted concentric Brass Astrolabe hovering near right palm
    const relic = new THREE.Group();
    relic.position.set(0.34, 0.32, 0.36);

    const r1 = makeMesh(new THREE.TorusGeometry(0.22, 0.011, 10, 36), mats.metal, geos);
    const r2 = makeMesh(new THREE.TorusGeometry(0.165, 0.009, 10, 32), mats.metal, geos);
    r2.rotation.x = Math.PI / 3;
    const r3 = makeMesh(new THREE.TorusGeometry(0.11, 0.008, 8, 28), mats.metal, geos);
    r3.rotation.y = Math.PI / 3;
    const sun = makeMesh(new THREE.OctahedronGeometry(0.055, 2), mats.accent, geos, false);

    relic.add(r1, r2, r3, sun);
    torsoRoot.add(relic);
    return relic;
  }

  if (spec.id === 'torg') {
    // Heavy sculpted Bronze Halberd / War-Hammer held heroically outward beside shoulder
    const weapon = new THREE.Group();
    weapon.position.set(-0.08, -0.02, 0.05);
    weapon.rotation.x = Math.PI * 0.06;
    weapon.rotation.y = Math.PI;
    weapon.rotation.z = -0.24;

    const shaft = makeMesh(
      createTaperedStrand(
        [new THREE.Vector3(0, -0.62, 0), new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0, 0.92, 0)],
        0.026,
        0.032,
        16,
        12
      ),
      mats.leather,
      geos
    );
    weapon.add(shaft);

    const headCenter = new THREE.Group();
    headCenter.position.set(0, 0.8, 0);

    // Sculpted bronze collar
    headCenter.add(makeMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.16, 16), mats.metal, geos));

    // Curved axe blade
    const axeShape = new THREE.Shape();
    axeShape.moveTo(0.04, 0.06);
    axeShape.quadraticCurveTo(0.22, 0.26, 0.34, 0.28);
    axeShape.quadraticCurveTo(0.42, 0, 0.32, -0.28);
    axeShape.quadraticCurveTo(0.18, -0.18, 0.04, -0.06);
    axeShape.closePath();
    const axeGeo = new THREE.ExtrudeGeometry(axeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    axeGeo.translate(0, 0, -0.014);
    headCenter.add(makeMesh(axeGeo, mats.metal, geos));

    // Counter-hammer bell
    const hammer = makeMesh(new THREE.CylinderGeometry(0.075, 0.095, 0.18, 16), mats.metal, geos);
    hammer.rotation.z = Math.PI / 2;
    hammer.position.set(-0.14, 0, 0);
    headCenter.add(hammer);

    // Glowing forge core
    const forgeCore = makeMesh(new THREE.SphereGeometry(0.048, 12, 10), mats.accent, geos, false);
    forgeCore.position.set(0.12, 0, 0.02);
    headCenter.add(forgeCore);

    weapon.add(headCenter);
    weapon.name = 'defaultWeapon';
    rightHand.add(weapon);
    return null;
  }

  // Sora: Sculpted Recurve Bow + Back Quiver with feathered arrows
  const bow = new THREE.Group();
  bow.position.set(0, -0.04, 0.05);
  bow.rotation.z = 0.22;
  bow.rotation.y = Math.PI * 0.5;
  const bowPts = [
    new THREE.Vector3(0, -0.62, -0.18),
    new THREE.Vector3(0, -0.45, 0.08),
    new THREE.Vector3(0, -0.22, 0.16),
    new THREE.Vector3(0, 0, 0.11),
    new THREE.Vector3(0, 0.22, 0.16),
    new THREE.Vector3(0, 0.45, 0.08),
    new THREE.Vector3(0, 0.62, -0.18),
  ];
  bow.add(makeMesh(createTaperedStrand(bowPts, 0.022, 0.014, 28, 10), mats.metal, geos));

  const stringGeo = new THREE.CylinderGeometry(0.004, 0.004, 1.24, 6);
  const bowString = makeMesh(stringGeo, mats.primary, geos, false);
  bowString.position.set(0, 0, -0.18);
  bow.add(bowString);
  bow.name = 'defaultWeapon';
  rightHand.add(bow);

  // Back Quiver
  const quiver = new THREE.Group();
  quiver.position.set(0.12, 0.24, -0.18);
  quiver.rotation.z = 0.36;
  quiver.rotation.x = 0.12;
  quiver.add(makeMesh(new THREE.CylinderGeometry(0.068, 0.048, 0.5, 16), mats.leather, geos));
  for (let i = 0; i < 4; i++) {
    const fletch = makeMesh(new THREE.ConeGeometry(0.018, 0.09, 6), mats.accent, geos, false);
    fletch.position.set(Math.cos(i * 1.57) * 0.026, 0.28 + (i % 2) * 0.03, Math.sin(i * 1.57) * 0.026);
    quiver.add(fletch);
  }
  torsoRoot.add(quiver);
  return null;
}

/**
 * Builds the richly sculpted organic 3D character rig.
 * Grounded strictly at y = 0.
 */
export function buildSculptedCharacter(
  spec: CharacterSpec,
  mats: CharacterMaterialSet
): CharacterRig {
  const geos: THREE.BufferGeometry[] = [];
  const p = spec.proportions;
  const ls = p.limbScale;
  const feminine = spec.id === 'lyra' || spec.id === 'sora';
  const heroicJaw = spec.id === 'torg';

  const root = new THREE.Group();
  root.name = `sculpted-${spec.id}`;

  const hipHeight = p.legLength;
  const pelvis = new THREE.Group();
  pelvis.position.set(0, hipHeight, 0);
  root.add(pelvis);

  // Sculpted pelvis / hip volume
  const pelvisRings: LoftRingSpec[] = [
    { y: -0.09, rx: p.hipWidth * 0.72, rz: p.chestDepth * 0.68 },
    { y: 0.0, rx: p.hipWidth * 1.0, rz: p.chestDepth * 0.88, offsetZ: -0.01 },
    { y: 0.1, rx: p.waistWidth * 1.06, rz: p.chestDepth * 0.76 },
  ];
  pelvis.add(makeMesh(toBufferGeometry(buildLoftData(pelvisRings, 26)), mats.secondary, geos));

  // Beveled ornamental belt with brass buckle
  const belt = makeMesh(
    new THREE.TorusGeometry(p.waistWidth * 1.02, 0.024 * ls, 10, 28),
    mats.leather,
    geos
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, (p.chestDepth * 0.78) / (p.waistWidth * 1.02), 1);
  belt.position.set(0, 0.1, 0);
  pelvis.add(belt);

  const buckle = makeMesh(new THREE.CylinderGeometry(0.042 * ls, 0.042 * ls, 0.024, 16), mats.metal, geos);
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 0.1, p.chestDepth * 0.78 + 0.01);
  pelvis.add(buckle);

  const buckleGem = makeMesh(new THREE.OctahedronGeometry(0.02 * ls, 0), mats.accent, geos, false);
  buckleGem.position.set(0, 0.1, p.chestDepth * 0.78 + 0.028);
  pelvis.add(buckleGem);

  // Optional sculpted ceremonial pleated skirt / armored tassets
  if (spec.id === 'lyra') {
    const skirtRings: LoftRingSpec[] = [
      { y: 0.09, rx: p.waistWidth * 1.02, rz: p.chestDepth * 0.78, pleatAmp: 0.04, pleatCount: 10 },
      { y: -0.14, rx: p.hipWidth * 1.32, rz: p.hipWidth * 1.18, pleatAmp: 0.08, pleatCount: 10 },
      { y: -0.44, rx: p.hipWidth * 1.78, rz: p.hipWidth * 1.54, pleatAmp: 0.11, pleatCount: 10 },
      { y: -0.68, rx: p.hipWidth * 2.1, rz: p.hipWidth * 1.82, pleatAmp: 0.13, pleatCount: 10 },
    ];
    const skirt = makeMesh(toBufferGeometry(buildLoftData(skirtRings, 36, false, true)), mats.cloth, geos);
    pelvis.add(skirt);

    const trimRing = makeMesh(
      new THREE.TorusGeometry(p.hipWidth * 2.02, 0.012, 8, 36),
      mats.metal,
      geos
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.set(0, -0.66, 0);
    trimRing.scale.set(1, 0.87, 1);
    pelvis.add(trimRing);
  } else if (spec.id === 'torg' || spec.id === 'kael') {
    // Sculpted flared hip skirt faulds hugging outer thighs cleanly with gold lower hem
    const tassetLen = spec.id === 'torg' ? 0.32 : 0.34;
    const skirtRings: LoftRingSpec[] = [
      { y: 0.09, rx: p.waistWidth * 1.04, rz: p.chestDepth * 0.84, pleatAmp: 0.03, pleatCount: 6 },
      { y: -tassetLen * 0.48, rx: p.hipWidth * 1.24, rz: p.chestDepth * 1.08, pleatAmp: 0.06, pleatCount: 6 },
      { y: -tassetLen, rx: p.hipWidth * 1.44, rz: p.chestDepth * 1.2, pleatAmp: 0.08, pleatCount: 6 },
    ];
    pelvis.add(
      makeMesh(toBufferGeometry(buildLoftData(skirtRings, 32, false, true)), mats.secondary, geos)
    );

    const hemTrim = makeMesh(
      new THREE.TorusGeometry(p.hipWidth * 1.42, 0.01 * ls, 8, 32),
      mats.metal,
      geos
    );
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.set(0, -tassetLen + 0.008, 0);
    hemTrim.scale.set(1.0, (p.chestDepth * 1.2) / (p.hipWidth * 1.42), 1.0);
    pelvis.add(hemTrim);

    // Sculpted crimson royal front & back tabard sash centered cleanly
    const tabard = makeMesh(
      toBufferGeometry(
        buildSculptedCapeData(
          p.waistWidth * 0.82,
          p.waistWidth * 1.12,
          tassetLen + 0.14,
          0.065,
          1,
          12,
          14
        )
      ),
      mats.cloth,
      geos
    );
    tabard.position.set(0, 0.08, p.chestDepth * 0.84 + 0.018);
    tabard.rotation.y = Math.PI;
    pelvis.add(tabard);
  }

  // Spine & sculpted anatomical torso
  const spine = new THREE.Group();
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);

  const torsoRings: LoftRingSpec[] = [
    { y: 0, rx: p.waistWidth * 0.98, rz: p.chestDepth * 0.74, offsetZ: 0 },
    { y: p.torsoHeight * 0.25, rx: p.waistWidth * 1.12, rz: p.chestDepth * 0.84, offsetZ: 0.014, spineGroove: 0.14 },
    {
      y: p.torsoHeight * 0.58,
      rx: p.shoulderWidth * 0.92,
      rz: p.chestDepth * 1.04,
      offsetZ: 0.025,
      chestPinch: feminine ? 0.36 : spec.id === 'torg' ? 0.3 : 0.26,
      spineGroove: 0.16,
    },
    {
      y: p.torsoHeight * 0.82,
      rx: p.shoulderWidth * 1.02,
      rz: p.chestDepth * 0.9,
      offsetZ: 0.01,
      chestPinch: feminine ? 0.18 : 0.14,
    },
    { y: p.torsoHeight * 0.96, rx: p.shoulderWidth * 0.52, rz: p.chestDepth * 0.56, offsetZ: -0.008 },
    { y: p.torsoHeight * 1.02, rx: p.shoulderWidth * 0.38, rz: p.chestDepth * 0.44, offsetZ: -0.01 },
  ];
  const torso = makeMesh(toBufferGeometry(buildLoftData(torsoRings, 34)), mats.primary, geos);
  spine.add(torso);

  // Diagonal leather chest harness strap seated cleanly over breastplate
  if (!feminine) {
    const sashPts = [
      new THREE.Vector3(-p.shoulderWidth * 0.52, p.torsoHeight * 0.88, p.chestDepth * 0.8),
      new THREE.Vector3(0, p.torsoHeight * 0.48, p.chestDepth * 1.13),
      new THREE.Vector3(p.waistWidth * 0.76, p.torsoHeight * 0.06, p.chestDepth * 0.86),
    ];
    spine.add(makeMesh(createTaperedStrand(sashPts, 0.022 * ls, 0.019 * ls, 14, 10), mats.leather, geos));
  }

  // Sculpted collar / gorget rim
  const gorget = makeMesh(
    new THREE.TorusGeometry(p.shoulderWidth * 0.46, 0.024 * ls, 10, 28),
    mats.metal,
    geos
  );
  gorget.rotation.x = Math.PI / 2 - 0.16;
  gorget.position.set(0, p.torsoHeight * 0.93, 0.01);
  gorget.scale.set(1.04, 0.78, 1.0);
  spine.add(gorget);

  // Sculpted chest medallion inset in brass bezel
  const bezel = makeMesh(new THREE.TorusGeometry(0.038 * ls, 0.01 * ls, 10, 20), mats.metal, geos);
  bezel.position.set(0, p.torsoHeight * 0.67, p.chestDepth * 1.06 + 0.014);
  bezel.rotation.x = -0.14;
  spine.add(bezel);
  const emblem = makeMesh(new THREE.OctahedronGeometry(0.032 * ls, 1), mats.accent, geos, false);
  emblem.position.set(0, p.torsoHeight * 0.67, p.chestDepth * 1.07 + 0.018);
  emblem.scale.set(0.85, 1.12, 0.45);
  spine.add(emblem);

  // Sculpted Neck
  const neckRings: LoftRingSpec[] = [
    { y: 0, rx: 0.064 * ls, rz: 0.06 * ls },
    { y: 0.055, rx: 0.05 * ls, rz: 0.048 * ls },
    { y: 0.115, rx: 0.052 * ls, rz: 0.05 * ls },
  ];
  const neck = makeMesh(toBufferGeometry(buildLoftData(neckRings, 20)), mats.skin, geos);
  neck.position.set(0, p.torsoHeight * 0.93, 0);
  spine.add(neck);

  // Sculpted Head group
  const head = new THREE.Group();
  head.position.set(0, p.torsoHeight * 0.93 + 0.115 + p.headRadius * 0.72, 0.012);
  const headMesh = makeMesh(
    toBufferGeometry(buildSculptedHeadData(p.headRadius, feminine, heroicJaw, 30, 36)),
    mats.skin,
    geos
  );
  head.add(headMesh);
  addSculptedEyesAndBrows(head, spec, mats, geos, feminine);
  addCharacterHairAndHeadgear(head, spec, mats, geos);
  spine.add(head);

  // Sculpted Flowing Cape / Mantle
  let cape: THREE.Group | null = null;
  if (spec.id === 'kael' || spec.id === 'lyra' || spec.id === 'sora' || spec.id === 'torg') {
    cape = new THREE.Group();
    cape.position.set(0, p.torsoHeight * 0.88, -p.chestDepth * 0.72);
    const capeLen = spec.id === 'kael' ? 1.12 : spec.id === 'lyra' ? 1.04 : spec.id === 'sora' ? 0.84 : 0.94;
    const capeGeo = toBufferGeometry(
      buildSculptedCapeData(
        p.shoulderWidth * 1.55,
        p.shoulderWidth * (spec.id === 'lyra' ? 2.85 : 2.45),
        capeLen,
        spec.id === 'sora' ? 0.18 : 0.24,
        spec.id === 'lyra' ? 4 : 3,
        24,
        22
      )
    );
    const capeMesh = makeMesh(capeGeo, mats.cloth, geos);
    cape.add(capeMesh);
    spine.add(cape);
  }

  // Sculpted Arms + Integrated Tiered Pauldrons + Seamless Elbow Couters
  const upperArmLen = p.armLength * 0.48;
  const forearmLen = p.armLength * 0.52;
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (p.shoulderWidth - 0.005), p.torsoHeight * 0.8, 0);

    // Rounded deltoid socket nestled flush inside torso shoulder
    const deltoid = makeMesh(new THREE.SphereGeometry(0.072 * ls, 18, 14), mats.primary, geos);
    deltoid.scale.set(0.96, 1.08, 0.96);
    shoulder.add(deltoid);

    // Multi-tiered curved pauldron hugging shoulder closely
    const pauldronOuter = makeMesh(
      new THREE.SphereGeometry(
        (spec.id === 'torg' ? 0.135 : 0.095) * ls,
        20,
        14,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.58
      ),
      mats.metal,
      geos
    );
    pauldronOuter.scale.set(1.16, 0.88, 1.24);
    pauldronOuter.rotation.z = -side * 0.78;
    pauldronOuter.position.set(side * 0.015, 0.025, 0);
    shoulder.add(pauldronOuter);

    const pauldronLame = makeMesh(
      new THREE.TorusGeometry((spec.id === 'torg' ? 0.115 : 0.082) * ls, 0.014 * ls, 10, 22, Math.PI * 1.1),
      mats.secondary,
      geos
    );
    pauldronLame.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    pauldronLame.rotation.x = Math.PI * 0.42;
    pauldronLame.position.set(side * 0.045, -0.028, 0);
    shoulder.add(pauldronLame);

    // Upper arm muscle loft
    const upRings: LoftRingSpec[] = [
      { y: 0.02, rx: 0.066 * ls, rz: 0.068 * ls },
      { y: -upperArmLen * 0.42, rx: 0.058 * ls, rz: 0.064 * ls, offsetZ: 0.008 },
      { y: -upperArmLen, rx: 0.048 * ls, rz: 0.05 * ls },
    ];
    shoulder.add(makeMesh(toBufferGeometry(buildLoftData(upRings, 20)), mats.primary, geos));

    // Seamless arm-colored elbow + sculpted bronze couter guard
    const elbow = new THREE.Group();
    elbow.position.set(0, -upperArmLen, 0);
    elbow.add(makeMesh(new THREE.SphereGeometry(0.049 * ls, 16, 12), mats.primary, geos));

    const couter = makeMesh(new THREE.SphereGeometry(0.044 * ls, 14, 10), mats.metal, geos);
    couter.position.set(side * 0.018 * ls, -0.005, -0.028 * ls);
    couter.scale.set(0.85, 0.95, 0.65);
    elbow.add(couter);

    const foreRings: LoftRingSpec[] = [
      { y: 0.01, rx: 0.05 * ls, rz: 0.052 * ls },
      { y: -forearmLen * 0.35, rx: 0.053 * ls, rz: 0.055 * ls },
      { y: -forearmLen * 0.94, rx: 0.036 * ls, rz: 0.038 * ls },
    ];
    elbow.add(makeMesh(toBufferGeometry(buildLoftData(foreRings, 20)), mats.leather, geos));

    const bracerTrim = makeMesh(new THREE.TorusGeometry(0.044 * ls, 0.009 * ls, 8, 18), mats.metal, geos);
    bracerTrim.rotation.x = Math.PI / 2;
    bracerTrim.position.set(0, -forearmLen * 0.72, 0);
    elbow.add(bracerTrim);

    const hand = addSculptedHand(elbow, forearmLen, ls, mats, geos, side);
    shoulder.add(elbow);
    spine.add(shoulder);
    return { shoulder, elbow, hand };
  };

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Sculpted Legs + Heroic Wider Stance
  const thighLen = p.legLength * 0.48;
  const shinLen = p.legLength * 0.52;
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * p.hipWidth * 0.66, -0.02, 0);
    hip.rotation.z = side * 0.045;

    const thighRings: LoftRingSpec[] = [
      { y: 0.02, rx: 0.094 * ls, rz: 0.098 * ls },
      { y: -thighLen * 0.42, rx: 0.088 * ls, rz: 0.094 * ls, offsetZ: 0.01 },
      { y: -thighLen, rx: 0.062 * ls, rz: 0.066 * ls },
    ];
    hip.add(makeMesh(toBufferGeometry(buildLoftData(thighRings, 22)), mats.primary, geos));

    const knee = new THREE.Group();
    knee.position.set(0, -thighLen, 0);
    knee.rotation.z = -side * 0.045;
    addSculptedBoot(knee, shinLen, ls, mats, geos, side);
    hip.add(knee);
    pelvis.add(hip);
    return { hip, knee };
  };

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Build iconic weapon / relic
  const relic = buildWeaponOrRelic(spec, rightArm.hand, mats, geos, spine);

  // Ground strictly at y = 0 using computed Box3
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    pelvis.position.y -= box.min.y;
  }
  const basePelvisY = pelvis.position.y;

  const applyPose = (mode: PoseMode, timeSec: number) => {
    const pose = computeArticulatedPose(mode, timeSec);
    pelvis.position.y = basePelvisY + pose.rootBobY;
    pelvis.rotation.y = pose.pelvisRotY;
    pelvis.rotation.x = pose.pelvisTiltX;
    spine.rotation.x = pose.spineRotX;
    spine.rotation.y = pose.spineRotY;
    head.rotation.x = pose.headRotX;
    head.rotation.y = pose.headRotY;
    leftArm.shoulder.rotation.x = pose.leftShoulderX;
    leftArm.shoulder.rotation.z = pose.leftShoulderZ;
    leftArm.elbow.rotation.x = pose.leftElbowX;
    rightArm.shoulder.rotation.x = pose.rightShoulderX;
    rightArm.shoulder.rotation.z = pose.rightShoulderZ;
    rightArm.elbow.rotation.x = pose.rightElbowX;
    leftLeg.hip.rotation.x = pose.leftHipX;
    leftLeg.knee.rotation.x = pose.leftKneeX;
    rightLeg.hip.rotation.x = pose.rightHipX;
    rightLeg.knee.rotation.x = pose.rightKneeX;
    if (cape) {
      cape.rotation.x = pose.capeRotX;
    }
    if (relic) {
      relic.rotation.y = pose.relicSpin;
      relic.rotation.z = pose.relicSpin * 0.45;
      relic.position.y =
        (spec.id === 'lyra' ? 0.32 : 0.44) + pose.relicFloatY;
    }
  };

  applyPose('idle', 0);

  return {
    root,
    pelvis,
    spine,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    cape,
    relic,
    rightHand: rightArm.hand,
    applyPose,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * Builds an intentionally blocky cubic prototype for side-by-side Before/After comparison.
 */
export function buildCubicComparisonCharacter(
  spec: CharacterSpec,
  mats: CharacterMaterialSet
): CharacterRig {
  const geos: THREE.BufferGeometry[] = [];
  const p = spec.proportions;
  const ls = p.limbScale;

  const root = new THREE.Group();
  root.name = `cubic-${spec.id}`;

  const pelvis = new THREE.Group();
  pelvis.position.set(0, p.legLength, 0);
  root.add(pelvis);

  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const torso = makeMesh(
    new THREE.BoxGeometry(p.shoulderWidth * 1.9, p.torsoHeight, p.chestDepth * 1.7),
    mats.primary,
    geos
  );
  torso.position.y = p.torsoHeight * 0.5;
  spine.add(torso);

  const head = new THREE.Group();
  head.position.set(0, p.torsoHeight + p.headRadius * 1.15, 0);
  const headBox = makeMesh(
    new THREE.BoxGeometry(p.headRadius * 2.1, p.headRadius * 2.1, p.headRadius * 2.1),
    mats.skin,
    geos
  );
  head.add(headBox);

  const hairBox = makeMesh(
    new THREE.BoxGeometry(p.headRadius * 2.22, p.headRadius * 0.85, p.headRadius * 2.22),
    mats.hair,
    geos
  );
  hairBox.position.y = p.headRadius * 0.72;
  head.add(hairBox);

  for (const s of [-1, 1]) {
    const eye = makeMesh(
      new THREE.BoxGeometry(0.036, 0.024, 0.02),
      mats.eyeIris,
      geos,
      false
    );
    eye.position.set(s * p.headRadius * 0.45, 0.01, p.headRadius * 1.06);
    head.add(eye);
  }
  spine.add(head);

  const makeBoxArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (p.shoulderWidth + 0.06 * ls), p.torsoHeight * 0.85, 0);
    const up = makeMesh(new THREE.BoxGeometry(0.11 * ls, p.armLength * 0.48, 0.11 * ls), mats.primary, geos);
    up.position.y = -p.armLength * 0.24;
    shoulder.add(up);

    const elbow = new THREE.Group();
    elbow.position.y = -p.armLength * 0.48;
    const low = makeMesh(new THREE.BoxGeometry(0.1 * ls, p.armLength * 0.48, 0.1 * ls), mats.leather, geos);
    low.position.y = -p.armLength * 0.24;
    elbow.add(low);
    shoulder.add(elbow);
    spine.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = makeBoxArm(1);
  const rightArm = makeBoxArm(-1);

  const makeBoxLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * p.hipWidth * 0.56, 0, 0);
    const thigh = makeMesh(new THREE.BoxGeometry(0.14 * ls, p.legLength * 0.5, 0.14 * ls), mats.secondary, geos);
    thigh.position.y = -p.legLength * 0.25;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -p.legLength * 0.5;
    const shin = makeMesh(new THREE.BoxGeometry(0.13 * ls, p.legLength * 0.5, 0.14 * ls), mats.leather, geos);
    shin.position.y = -p.legLength * 0.25;
    knee.add(shin);
    hip.add(knee);
    pelvis.add(hip);
    return { hip, knee };
  };

  const leftLeg = makeBoxLeg(1);
  const rightLeg = makeBoxLeg(-1);

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  pelvis.position.y -= box.min.y;
  const basePelvisY = pelvis.position.y;

  const applyPose = (mode: PoseMode, timeSec: number) => {
    const pose = computeArticulatedPose(mode, timeSec);
    pelvis.position.y = basePelvisY + pose.rootBobY;
    pelvis.rotation.y = pose.pelvisRotY;
    spine.rotation.y = pose.spineRotY;
    head.rotation.y = pose.headRotY;
    leftArm.shoulder.rotation.x = pose.leftShoulderX;
    rightArm.shoulder.rotation.x = pose.rightShoulderX;
    leftLeg.hip.rotation.x = pose.leftHipX;
    rightLeg.hip.rotation.x = pose.rightHipX;
  };

  applyPose('idle', 0);

  return {
    root,
    pelvis,
    spine,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    cape: null,
    relic: null,
    rightHand: rightArm.elbow,
    applyPose,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

export function buildCharacterRig(
  spec: CharacterSpec,
  mats: CharacterMaterialSet,
  style: SculptStyle
): CharacterRig {
  return style === 'cubique'
    ? buildCubicComparisonCharacter(spec, mats)
    : buildSculptedCharacter(spec, mats);
}
