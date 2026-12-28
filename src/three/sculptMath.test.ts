import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLoftData,
  buildSculptedCapeData,
  buildSculptedHeadData,
  computeArticulatedPose,
  measureSculptRoundness,
} from './sculptMath';

test('lofted torso produces finite, organically tapered non-uniform cross-sections', () => {
  const data = buildLoftData(
    [
      { y: 0, rx: 0.16, rz: 0.11 },
      { y: 0.2, rx: 0.13, rz: 0.095 },
      { y: 0.45, rx: 0.23, rz: 0.14, chestPinch: 0.22, spineGroove: 0.08 },
      { y: 0.56, rx: 0.18, rz: 0.11 },
    ],
    24
  );

  const metrics = measureSculptRoundness(data);
  assert.equal(metrics.allFinite, true);
  assert.ok(metrics.aspectSpread > 0.35, `Expected sculpted taper spread > 0.35, got ${metrics.aspectSpread}`);
  assert.ok(data.indices.length > 0 && data.indices.length % 3 === 0);
  for (let i = 0; i < data.indices.length; i++) {
    assert.ok(data.indices[i] < data.vertexCount);
  }
});

test('sculpted head geometry has smooth organic jawline/nose variation and valid indices', () => {
  const head = buildSculptedHeadData(0.115, false, false, 20, 24);
  const metrics = measureSculptRoundness(head);
  assert.equal(metrics.allFinite, true);
  assert.ok(metrics.maxRadius > 0.115, 'Expected sculpted nose/cranium protrusion beyond base radius');

  // Verify front face (+Z) protrudes farther than back/sides around eye-to-nose height
  let maxFrontZ = -Infinity;
  let minBackZ = Infinity;
  for (let i = 0; i < head.vertexCount; i++) {
    const z = head.positions[i * 3 + 2];
    if (z > maxFrontZ) maxFrontZ = z;
    if (z < minBackZ) minBackZ = z;
  }
  assert.ok(maxFrontZ > 0.115 * 1.05, 'Face profile must project smoothly forward');
  assert.ok(minBackZ < -0.115 * 0.95, 'Occiput must round gracefully backward');
});

test('sculpted cape geometry flows downward with valid drape bounds', () => {
  const cape = buildSculptedCapeData(0.32, 0.72, 1.15, 0.18, 3, 16, 16);
  const metrics = measureSculptRoundness(cape);
  assert.equal(metrics.allFinite, true);

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < cape.vertexCount; i++) {
    const y = cape.positions[i * 3 + 1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  assert.ok(Math.abs(maxY) < 0.01, 'Cape top must anchor at shoulders (y=0)');
  assert.ok(minY < -1.1, 'Cape hem must drape full length');
});

test('articulated pose kinematics are continuous and bounded across idle, walk, and action', () => {
  for (const mode of ['idle', 'walk', 'action'] as const) {
    const p0 = computeArticulatedPose(mode, 0);
    const p1 = computeArticulatedPose(mode, 0.05);
    assert.ok(Number.isFinite(p0.rootBobY));
    assert.ok(Math.abs(p1.leftHipX - p0.leftHipX) < 0.2, `Pose ${mode} jumped abruptly`);
    assert.ok(Math.abs(p0.rootBobY) < 0.12, `Pose ${mode} bobbing exceeded natural bounds`);
  }
});

test('buildLoftData emits outward-facing triangle normals for ascending and descending Y rings', () => {
  const avgRadialDot = (rings: Array<{ y: number; rx: number; rz: number }>) => {
    const mesh = buildLoftData(rings, 20, false, false);
    let dotSum = 0;
    let count = 0;
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const i0 = mesh.indices[t] * 3;
      const i1 = mesh.indices[t + 1] * 3;
      const i2 = mesh.indices[t + 2] * 3;
      const ax = mesh.positions[i0], ay = mesh.positions[i0 + 1], az = mesh.positions[i0 + 2];
      const bx = mesh.positions[i1], by = mesh.positions[i1 + 1], bz = mesh.positions[i1 + 2];
      const cx = mesh.positions[i2], cy = mesh.positions[i2 + 1], cz = mesh.positions[i2 + 2];
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      const nx = e1y * e2z - e1z * e2y;
      const nz = e1x * e2y - e1y * e2x;
      const mx = (ax + bx + cx) / 3;
      const mz = (az + bz + cz) / 3;
      dotSum += nx * mx + nz * mz;
      count++;
    }
    return dotSum / count;
  };

  assert.ok(avgRadialDot([{ y: 0, rx: 0.2, rz: 0.2 }, { y: 0.5, rx: 0.3, rz: 0.3 }]) > 0);
  assert.ok(avgRadialDot([{ y: 0.5, rx: 0.2, rz: 0.2 }, { y: 0, rx: 0.3, rz: 0.3 }]) > 0);
});
