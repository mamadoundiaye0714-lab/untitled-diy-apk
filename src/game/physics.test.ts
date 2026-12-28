import test from 'node:test';
import assert from 'node:assert/strict';
import {
  groundHeightAt,
  resolveCircleCollisions,
  stepEnemyAI,
  stepPlayerKinematics,
  type EnemyState,
  type PlayerKinematics,
} from './physics';

function basePlayer(): PlayerKinematics {
  return {
    x: 0,
    y: 0,
    z: 10,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: Math.PI,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    jumpsUsed: 0,
    speedRatio: 0,
    attackTimer: 0,
    attackCooldown: 0,
    attackPhase: 'none',
    attackHitApplied: false,
    gaitPhase: 0,
    squashY: 1,
  };
}

test('groundHeightAt returns finite elevations across all worlds', () => {
  const ids = [
    'present',
    'prehistoire',
    'antiquite',
    'moyenage',
    'futur',
    'aurelia',
    'cryos',
    'sylvaria',
  ] as const;
  for (const id of ids) {
    for (let x = -30; x <= 30; x += 15) {
      for (let z = -30; z <= 30; z += 15) {
        const y = groundHeightAt(id, x, z);
        assert.ok(Number.isFinite(y), `${id} height invalid at ${x},${z}`);
      }
    }
  }
});

test('circle collision resolution pushes player out of buildings and keeps inside boundary', () => {
  const hit = resolveCircleCollisions(1.0, 0, 0.5, [{ x: 0, z: 0, radius: 2 }]);
  assert.ok(Math.hypot(hit.x, hit.z) >= 2.49);

  const rim = resolveCircleCollisions(120, 0, 0.5, [], 45);
  assert.ok(Math.hypot(rim.x, rim.z) <= 45.01);
});

test('player moves forward, sprints faster, jumps, and supports double jump with ionique tech', () => {
  const p0 = basePlayer();
  let p = p0;
  for (let i = 0; i < 15; i++) {
    p = stepPlayerKinematics(
      p,
      {
        forward: 1,
        right: 0,
        sprint: true,
        jumpJustPressed: i === 0,
        jumpHeld: true,
        attackJustPressed: false,
        cameraYaw: 0,
        sprintMult: 1,
        maxJumps: 2,
      },
      'present',
      [],
      0.033
    );
  }
  assert.ok(p.z < p0.z - 2, 'player should advance forward along -Z');
  assert.ok(p.y > 0.5, 'player should lift off ground after jumping');

  // Double jump mid-air
  const p2 = stepPlayerKinematics(
    p,
    {
      forward: 1,
      right: 0,
      sprint: false,
      jumpJustPressed: true,
      jumpHeld: true,
      attackJustPressed: false,
      cameraYaw: 0,
      sprintMult: 1,
      maxJumps: 2,
    },
    'present',
    [],
    0.033
  );
  assert.equal(p2.jumpsUsed, 2);
});

test('enemy archetypes execute distinct windup and attack transitions', () => {
  const chaser: EnemyState = {
    id: 'e1',
    archetype: 'chaser',
    x: 0,
    y: 0,
    z: 1.5,
    homeX: 0,
    homeZ: 0,
    hp: 60,
    maxHp: 60,
    yaw: 0,
    state: 'chase',
    timer: 0,
    hitFlash: 0,
    koTimer: 0,
  };
  stepEnemyAI(chaser, 0, 0, 'present', 0.033, 1);
  assert.equal(chaser.state, 'windup');

  const ranged: EnemyState = {
    ...chaser,
    id: 'e2',
    archetype: 'ranged',
    z: 9,
  };
  stepEnemyAI(ranged, 0, 0, 'present', 0.033, 1);
  assert.equal(ranged.state, 'windup');
  let fired = false;
  for (let i = 0; i < 30; i++) {
    const res = stepEnemyAI(ranged, 0, 0, 'present', 0.033, 2);
    if (res.projectileDir) fired = true;
  }
  assert.equal(fired, true);
});
