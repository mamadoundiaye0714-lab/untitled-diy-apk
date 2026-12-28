import type { PoseMode } from './types';

export interface LoftRingSpec {
  /** Vertical position along the loft axis */
  y: number;
  /** Half-width along X */
  rx: number;
  /** Half-depth along Z (front/back) */
  rz: number;
  /** Optional Z shift (e.g. chest forward, glute back, spine S-curve) */
  offsetZ?: number;
  /** Optional pectoral fullness on +Z front (0..0.35) */
  chestPinch?: number;
  /** Optional spine groove on -Z back (0..0.2) */
  spineGroove?: number;
  /** Optional waist/hip flare multiplier */
  squareness?: number;
  /** Optional radial pleat amplitude (for skirts/tassets) */
  pleatAmp?: number;
  /** Number of radial pleats */
  pleatCount?: number;
}

export interface RawMeshData {
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  ringCount: number;
  radialSegments: number;
}

/**
 * Pure smoothstep interpolation for organic transitions.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates an organic multi-ring lofted mesh with elliptical cross-sections,
 * anatomical front/back shaping, optional spine crease, and capped poles.
 * Pure TypeScript — zero Three.js or DOM dependency.
 */
export function buildLoftData(
  rings: LoftRingSpec[],
  radialSegments = 28,
  capBottom = true,
  capTop = true
): RawMeshData {
  const segs = Math.max(8, radialSegments);
  const cols = segs + 1;
  const ringCount = rings.length;
  if (ringCount < 2) {
    throw new Error('Loft requires at least 2 rings');
  }

  const extraBottom = capBottom ? 1 : 0;
  const extraTop = capTop ? 1 : 0;
  const bodyVerts = ringCount * cols;
  const totalVerts = bodyVerts + extraBottom + extraTop;

  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const v = r / (ringCount - 1);
    const offsetZ = ring.offsetZ ?? 0;
    const chestPinch = ring.chestPinch ?? 0;
    const spineGroove = ring.spineGroove ?? 0;
    const pleatAmp = ring.pleatAmp ?? 0;
    const pleatCount = ring.pleatCount ?? 8;

    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let rx = ring.rx;
      let rz = ring.rz;

      if (pleatAmp > 0) {
        const pleat = 1 + Math.sin(theta * pleatCount) * pleatAmp;
        rx *= pleat;
        rz *= pleat;
      }

      let x = sinT * rx;
      let z = cosT * rz;

      // Subtle anatomical pectoral sculpting on front (+Z)
      if (chestPinch > 0 && cosT > 0.1) {
        const breastMask = Math.pow(Math.max(0, cosT), 1.6);
        const sideLobe = Math.sin(Math.abs(sinT) * Math.PI);
        const sternumDip = Math.exp(-sinT * sinT * 26) * 0.38;
        z += chestPinch * rx * breastMask * (sideLobe * 0.72 - sternumDip);
      }

      // Subtle spine hollow on back (-Z)
      if (spineGroove > 0 && cosT < -0.2) {
        const backMask = Math.pow(Math.max(0, -cosT), 2.0);
        const groove = Math.exp(-sinT * sinT * 24);
        z += spineGroove * rx * backMask * groove;
      }

      // Slight lateral anatomical rounding so shoulders/hips never look boxy
      if (ring.squareness && ring.squareness > 0) {
        const k = ring.squareness;
        x *= 1 + k * Math.pow(Math.abs(sinT), 2.0) * Math.pow(Math.abs(cosT), 2.0);
        z *= 1 + k * Math.pow(Math.abs(sinT), 2.0) * Math.pow(Math.abs(cosT), 2.0);
      }

      const idx = r * cols + s;
      positions[idx * 3 + 0] = x;
      positions[idx * 3 + 1] = ring.y;
      positions[idx * 3 + 2] = z + offsetZ;

      uvs[idx * 2 + 0] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const bodyTris = (ringCount - 1) * segs * 2;
  const capTris = (capBottom ? segs : 0) + (capTop ? segs : 0);
  const indices = new Uint32Array((bodyTris + capTris) * 3);
  let p = 0;

  const descending = rings[ringCount - 1].y < rings[0].y;

  // Outward-facing CCW winding (automatically respects ascending or descending Y rings)
  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * cols + s;
      const b = (r + 1) * cols + s;
      const c = (r + 1) * cols + (s + 1);
      const d = r * cols + (s + 1);

      if (descending) {
        indices[p++] = a;
        indices[p++] = b;
        indices[p++] = d;

        indices[p++] = d;
        indices[p++] = b;
        indices[p++] = c;
      } else {
        indices[p++] = a;
        indices[p++] = d;
        indices[p++] = b;

        indices[p++] = d;
        indices[p++] = c;
        indices[p++] = b;
      }
    }
  }

  let centerIdx = bodyVerts;
  if (capBottom) {
    const botRing = rings[0];
    positions[centerIdx * 3 + 0] = 0;
    positions[centerIdx * 3 + 1] = botRing.y;
    positions[centerIdx * 3 + 2] = botRing.offsetZ ?? 0;
    uvs[centerIdx * 2 + 0] = 0.5;
    uvs[centerIdx * 2 + 1] = 0;
    for (let s = 0; s < segs; s++) {
      if (descending) {
        indices[p++] = centerIdx;
        indices[p++] = s + 1;
        indices[p++] = s;
      } else {
        indices[p++] = centerIdx;
        indices[p++] = s;
        indices[p++] = s + 1;
      }
    }
    centerIdx++;
  }

  if (capTop) {
    const topRing = rings[ringCount - 1];
    const base = (ringCount - 1) * cols;
    positions[centerIdx * 3 + 0] = 0;
    positions[centerIdx * 3 + 1] = topRing.y;
    positions[centerIdx * 3 + 2] = topRing.offsetZ ?? 0;
    uvs[centerIdx * 2 + 0] = 0.5;
    uvs[centerIdx * 2 + 1] = 1;
    for (let s = 0; s < segs; s++) {
      if (descending) {
        indices[p++] = centerIdx;
        indices[p++] = base + s;
        indices[p++] = base + s + 1;
      } else {
        indices[p++] = centerIdx;
        indices[p++] = base + s + 1;
        indices[p++] = base + s;
      }
    }
  }

  return {
    positions,
    uvs,
    indices,
    vertexCount: totalVerts,
    ringCount,
    radialSegments: segs,
  };
}

/**
 * Generates an organically sculpted human head mesh (cranium, temples,
 * cheekbones, sculpted jaw taper, chin, brow ridge, eye sockets, nose bridge)
 * instead of a plain sphere or cube.
 */
export function buildSculptedHeadData(
  radius: number,
  feminine = false,
  heroicJaw = false,
  latSegs = 28,
  lonSegs = 36
): RawMeshData {
  const cols = lonSegs + 1;
  const rows = latSegs + 1;
  const vertexCount = rows * cols;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  for (let i = 0; i < rows; i++) {
    const v = i / latSegs;
    const phi = v * Math.PI; // 0 (crown) -> PI (under chin)
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);

    for (let j = 0; j < cols; j++) {
      const u = j / lonSegs;
      const theta = u * Math.PI * 2; // 0 is +Z (face front)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Base anatomical ovoid proportions
      let x = sinP * sinT * radius * 0.86;
      let y = cosP * radius * 1.12;
      let z = sinP * cosT * radius * 0.98;

      // Elongate back of cranium slightly (occiput)
      if (cosT < 0 && cosP > -0.35) {
        const occiput = Math.pow(-cosT, 1.4) * smoothstep(-0.35, 0.35, cosP);
        z -= occiput * radius * 0.16;
      }

      // Slight flattening on the temples for planes of the head
      const templeMask = smoothstep(-0.1, 0.45, cosP) * smoothstep(0.15, 0.8, Math.abs(sinT));
      x *= 1 - templeMask * 0.06;

      // Jawline taper below cheekbones (cosP < 0)
      if (cosP < 0.08) {
        const jawT = smoothstep(0.08, -0.95, cosP);
        const taperAmount = feminine ? 0.44 : heroicJaw ? 0.2 : 0.34;
        const sideFactor = 1 - jawT * taperAmount * Math.pow(Math.abs(sinT), 0.7);
        x *= sideFactor;

        // Forward chin projection
        if (cosT > 0.25) {
          const chinMask = Math.exp(-Math.pow(cosP + 0.78, 2) * 16) * Math.pow(cosT, 3.0);
          z += chinMask * radius * (feminine ? 0.14 : heroicJaw ? 0.22 : 0.18);
          y -= chinMask * radius * 0.06;
        }

        // Pull jaw underside slightly upward behind chin
        if (cosP < -0.5 && cosT < 0.3) {
          const underMask = smoothstep(-0.45, -0.95, cosP) * smoothstep(0.35, -0.6, cosT);
          y += underMask * radius * 0.2;
        }
      }

      // Subtle cheekbones on front sides
      if (cosT > 0.2) {
        const cheekMask =
          Math.exp(-Math.pow(cosP + 0.14, 2) * 18) *
          Math.exp(-Math.pow(Math.abs(sinT) - 0.52, 2) * 14) *
          smoothstep(0.2, 0.65, cosT);
        x *= 1 + cheekMask * 0.11;
        z += cheekMask * radius * 0.09;
      }

      // Soft brow ridge
      if (cosT > 0.35) {
        const browMask =
          Math.exp(-Math.pow(cosP - 0.24, 2) * 44) *
          Math.exp(-Math.pow(sinT, 2) * 4.2) *
          smoothstep(0.35, 0.8, cosT);
        z += browMask * radius * 0.085;
      }

      // Shallow eye sockets so glossy sculpted eyes nest naturally
      if (cosT > 0.5) {
        const socketL =
          Math.exp(-Math.pow(cosP - 0.04, 2) * 46) *
          Math.exp(-Math.pow(sinT - 0.36, 2) * 32);
        const socketR =
          Math.exp(-Math.pow(cosP - 0.04, 2) * 46) *
          Math.exp(-Math.pow(sinT + 0.36, 2) * 32);
        z -= (socketL + socketR) * radius * 0.085;
      }

      // Sculpted nose bridge and tip
      if (cosT > 0.6) {
        const noseBridge =
          smoothstep(-0.28, -0.05, cosP) *
          smoothstep(0.28, 0.04, cosP) *
          Math.exp(-Math.pow(sinT, 2) * 78);
        const noseTip =
          Math.exp(-Math.pow(cosP + 0.22, 2) * 52) *
          Math.exp(-Math.pow(sinT, 2) * 65);
        z += (noseBridge * 0.12 + noseTip * 0.16) * radius;
      }

      // Gentle lip contour
      if (cosT > 0.6) {
        const upperLip =
          Math.exp(-Math.pow(cosP + 0.43, 2) * 140) *
          Math.exp(-Math.pow(sinT, 2) * 24);
        const lowerLip =
          Math.exp(-Math.pow(cosP + 0.54, 2) * 150) *
          Math.exp(-Math.pow(sinT, 2) * 28);
        z += (upperLip * 0.055 + lowerLip * 0.065) * radius;
      }

      const idx = i * cols + j;
      positions[idx * 3 + 0] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2 + 0] = u;
      uvs[idx * 2 + 1] = 1 - v;
    }
  }

  const indices = new Uint32Array(latSegs * lonSegs * 6);
  let p = 0;
  for (let i = 0; i < latSegs; i++) {
    for (let j = 0; j < lonSegs; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices[p++] = a;
      indices[p++] = b;
      indices[p++] = d;
      indices[p++] = b;
      indices[p++] = c;
      indices[p++] = d;
    }
  }

  return {
    positions,
    uvs,
    indices,
    vertexCount,
    ringCount: rows,
    radialSegments: lonSegs,
  };
}

/**
 * Generates a flowing sculpted cape/mantle ribbon with flared hem and wave folds.
 */
export function buildSculptedCapeData(
  topWidth: number,
  bottomWidth: number,
  length: number,
  archDepth: number,
  foldCount = 3,
  widthSegs = 20,
  lengthSegs = 20
): RawMeshData {
  const cols = widthSegs + 1;
  const rows = lengthSegs + 1;
  const vertexCount = rows * cols;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  for (let r = 0; r < rows; r++) {
    const v = r / lengthSegs; // 0 = shoulders, 1 = hem
    const y = -v * length;
    const width = topWidth + (bottomWidth - topWidth) * Math.pow(v, 0.85);
    // Natural outward billow curve toward bottom
    const billow = Math.sin(v * Math.PI * 0.72) * archDepth + v * v * archDepth * 0.65;

    for (let c = 0; c < cols; c++) {
      const u = c / widthSegs;
      const nx = u * 2 - 1; // -1..1
      const x = nx * width * 0.5;
      // Wrap slightly around shoulders at the top
      const shoulderWrap = (1 - v * 0.7) * nx * nx * 0.09;
      // Draped vertical cloth pleats deepening toward the hem
      const fold = Math.sin(u * Math.PI * foldCount * 2) * (0.015 + v * 0.065);
      // Slight rounded hem droop
      const hemCurve = v > 0.75 ? -Math.cos(nx * Math.PI * 0.5) * 0.04 * (v - 0.75) * 4 : 0;

      const idx = r * cols + c;
      positions[idx * 3 + 0] = x;
      positions[idx * 3 + 1] = y + hemCurve;
      positions[idx * 3 + 2] = -billow + shoulderWrap + fold;

      uvs[idx * 2 + 0] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  const indices = new Uint32Array(lengthSegs * widthSegs * 6);
  let p = 0;
  for (let r = 0; r < lengthSegs; r++) {
    for (let c = 0; c < widthSegs; c++) {
      const a = r * cols + c;
      const b = (r + 1) * cols + c;
      const cIdx = (r + 1) * cols + (c + 1);
      const d = r * cols + (c + 1);
      indices[p++] = a;
      indices[p++] = b;
      indices[p++] = d;
      indices[p++] = b;
      indices[p++] = cIdx;
      indices[p++] = d;
    }
  }

  return {
    positions,
    uvs,
    indices,
    vertexCount,
    ringCount: rows,
    radialSegments: widthSegs,
  };
}

export interface ArticulatedPose {
  rootBobY: number;
  pelvisRotY: number;
  pelvisTiltX: number;
  spineRotX: number;
  spineRotY: number;
  headRotX: number;
  headRotY: number;
  leftShoulderX: number;
  leftShoulderZ: number;
  leftElbowX: number;
  rightShoulderX: number;
  rightShoulderZ: number;
  rightElbowX: number;
  leftHipX: number;
  leftKneeX: number;
  rightHipX: number;
  rightKneeX: number;
  capeRotX: number;
  relicSpin: number;
  relicFloatY: number;
}

/**
 * Pure kinematic pose evaluator for smooth sculpted character animation.
 */
export function computeArticulatedPose(mode: PoseMode, timeSec: number): ArticulatedPose {
  if (mode === 'walk') {
    const w = timeSec * 3.8;
    const stride = Math.sin(w);
    const doubleStep = Math.abs(Math.sin(w));
    return {
      rootBobY: doubleStep * 0.042,
      pelvisRotY: stride * 0.12,
      pelvisTiltX: 0.04,
      spineRotX: 0.07 + Math.sin(w * 2) * 0.02,
      spineRotY: -stride * 0.15,
      headRotX: -0.04 + Math.sin(w * 2) * 0.015,
      headRotY: stride * 0.06,
      leftShoulderX: -stride * 0.48,
      leftShoulderZ: 0.16,
      leftElbowX: -0.35 - Math.max(0, stride) * 0.35,
      rightShoulderX: stride * 0.42,
      rightShoulderZ: -0.16,
      rightElbowX: -0.45 - Math.max(0, -stride) * 0.25,
      leftHipX: stride * 0.52,
      leftKneeX: Math.max(0, -Math.sin(w - 0.5)) * 0.65,
      rightHipX: -stride * 0.52,
      rightKneeX: Math.max(0, Math.sin(w - 0.5)) * 0.65,
      capeRotX: 0.22 + doubleStep * 0.12,
      relicSpin: timeSec * 1.4,
      relicFloatY: Math.sin(timeSec * 2.8) * 0.04,
    };
  }

  if (mode === 'action') {
    const a = timeSec * 2.1;
    const pulse = Math.sin(a);
    return {
      rootBobY: 0.025 + pulse * 0.015,
      pelvisRotY: -0.26 + pulse * 0.06,
      pelvisTiltX: 0.08,
      spineRotX: 0.1,
      spineRotY: 0.32 + pulse * 0.08,
      headRotX: -0.06,
      headRotY: -0.22 - pulse * 0.04,
      leftShoulderX: -0.58 + pulse * 0.12,
      leftShoulderZ: 0.42,
      leftElbowX: -0.92 + pulse * 0.1,
      rightShoulderX: -1.12 - pulse * 0.14,
      rightShoulderZ: -0.38,
      rightElbowX: -0.55 + pulse * 0.08,
      leftHipX: -0.24,
      leftKneeX: 0.32,
      rightHipX: 0.26,
      rightKneeX: 0.12,
      capeRotX: 0.36 + Math.sin(a * 1.5) * 0.1,
      relicSpin: timeSec * 3.1,
      relicFloatY: Math.sin(timeSec * 3.8) * 0.075,
    };
  }

  // Idle breathing pose
  const breath = Math.sin(timeSec * 1.7);
  const sway = Math.sin(timeSec * 0.85);
  return {
    rootBobY: breath * 0.012,
    pelvisRotY: -0.08 + sway * 0.03,
    pelvisTiltX: 0.0,
    spineRotX: breath * 0.025,
    spineRotY: 0.05 + sway * 0.025,
    headRotX: -breath * 0.018,
    headRotY: sway * 0.08,
    leftShoulderX: -0.04 + breath * 0.03,
    leftShoulderZ: 0.14 + breath * 0.02,
    leftElbowX: -0.22 - breath * 0.04,
    rightShoulderX: -0.18 + breath * 0.025,
    rightShoulderZ: -0.16 - breath * 0.02,
    rightElbowX: -0.42 - breath * 0.03,
    leftHipX: -0.04,
    leftKneeX: 0.04,
    rightHipX: 0.04,
    rightKneeX: 0.02,
    capeRotX: 0.08 + Math.sin(timeSec * 1.35) * 0.045,
    relicSpin: timeSec * 0.9,
    relicFloatY: Math.sin(timeSec * 1.9) * 0.035,
  };
}

/**
 * Checks whether a raw mesh is non-cubic (radial variation exceeds tolerance)
 * and has strictly finite coordinates.
 */
export function measureSculptRoundness(data: RawMeshData): {
  allFinite: boolean;
  minRadius: number;
  maxRadius: number;
  aspectSpread: number;
} {
  let allFinite = true;
  let minRadius = Infinity;
  let maxRadius = 0;

  for (let i = 0; i < data.vertexCount; i++) {
    const x = data.positions[i * 3 + 0];
    const y = data.positions[i * 3 + 1];
    const z = data.positions[i * 3 + 2];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      allFinite = false;
      continue;
    }
    const r = Math.hypot(x, z);
    if (r > 0.0001) {
      if (r < minRadius) minRadius = r;
      if (r > maxRadius) maxRadius = r;
    }
  }

  return {
    allFinite,
    minRadius: minRadius === Infinity ? 0 : minRadius,
    maxRadius,
    aspectSpread: maxRadius > 0 ? (maxRadius - minRadius) / maxRadius : 0,
  };
}
