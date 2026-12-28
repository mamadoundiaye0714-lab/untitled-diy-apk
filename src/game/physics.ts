import type { WorldId } from './worldData';

export interface CircleCollider {
  x: number;
  z: number;
  radius: number;
}

export interface PlayerKinematics {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsUsed: number;
  speedRatio: number; // 0 = idle, ~0.55 = walk, ~1 = sprint
  attackTimer: number; // > 0 during windup/active/recovery
  attackCooldown: number;
  attackPhase: 'none' | 'windup' | 'active' | 'recovery';
  attackHitApplied: boolean;
  gaitPhase: number;
  squashY: number;
}

export interface MoveInput {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  attackJustPressed: boolean;
  cameraYaw: number;
  sprintMult: number;
  maxJumps: number;
}

export const WORLD_PLAY_RADIUS = 46;
export const GRAVITY = 24.5;
export const JUMP_VELOCITY = 9.4;
export const WALK_SPEED = 5.4;
export const SPRINT_SPEED = 9.4;
export const ATTACK_DURATION = 0.46;

/**
 * Pure deterministic ground elevation across all 8 worlds so props,
 * NPCs, cars, pickups, and the player sit flush on the surface.
 */
export function groundHeightAt(worldId: WorldId, x: number, z: number): number {
  const distSq = x * x + z * z;

  if (worldId === 'present' || worldId === 'futur') {
    // Flat urban avenues with slight raised central plaza & canal recess along x = 15..22
    if (worldId === 'present' && x > 14 && x < 23 && Math.abs(z) < 42) {
      // Smooth bridge across z = -4..4
      if (Math.abs(z) < 4.2) return 0.14;
      const bank = Math.min(Math.abs(x - 14), Math.abs(x - 23));
      return -Math.min(0.95, bank * 0.45);
    }
    if (worldId === 'futur' && distSq < 64 && Math.abs(x) < 7 && z > -2 && z < 8) {
      // Shallow mirror pool edge kept walkable around the plaza
      return 0.0;
    }
    return 0;
  }

  if (worldId === 'antiquite' || worldId === 'moyenage') {
    // Gentle courtyard plateau with sunken moat/pool edge
    if (worldId === 'moyenage') {
      const r = Math.sqrt(distSq);
      // Moat ring around central keep between r=22 and r=29 except bridge at |x| < 4
      if (r > 21.5 && r < 29.5 && Math.abs(x) > 4.2) {
        return -1.0;
      }
    }
    return Math.sin(x * 0.04) * Math.cos(z * 0.04) * 0.18;
  }

  if (worldId === 'prehistoire') {
    // Rolling jungle valley with river channel cutting near x = 11 + sin(z * 0.09) * 3.5
    const riverCenter = 11.5 + Math.sin(z * 0.08) * 3.2;
    const riverDist = Math.abs(x - riverCenter);
    if (riverDist < 4.5 && z > -36 && z < 36) {
      return -0.95 + (riverDist / 4.5) * 0.95;
    }
    // Gentle outer hills leading toward volcano in the north (-Z)
    const r = Math.sqrt(distSq);
    const hill = Math.sin(x * 0.07) * Math.cos(z * 0.065) * 0.65;
    const outerRise = Math.max(0, (r - 22) * 0.14);
    const flatCenter = Math.min(1, Math.max(0, (r - 6) / 10));
    return (hill + outerRise) * flatCenter;
  }

  if (worldId === 'aurelia') {
    // Sweeping desert dunes around oasis center
    const oasisDist = Math.hypot(x - 14, z + 6);
    if (oasisDist < 7.5) {
      return -0.85 * (1 - oasisDist / 7.5);
    }
    const r = Math.sqrt(distSq);
    const flat = Math.min(1, Math.max(0, (r - 5) / 10));
    return (Math.sin(x * 0.085 + z * 0.05) * 0.95 + Math.cos(z * 0.11) * 0.35) * flat;
  }

  if (worldId === 'cryos') {
    // Glacial basin with crisp mirror lake near x = -13, z = 4
    const lakeDist = Math.hypot(x + 13, z - 4);
    if (lakeDist < 9.5) {
      return -0.75 * (1 - lakeDist / 9.5);
    }
    const r = Math.sqrt(distSq);
    const flat = Math.min(1, Math.max(0, (r - 6) / 12));
    return (Math.sin(x * 0.06) * Math.sin(z * 0.06) * 0.8 + Math.max(0, (r - 24) * 0.16)) * flat;
  }

  // Sylvaria-Prime: mossy terraces & emerald mirror pools
  const poolDist = Math.hypot(x - 12, z - 6);
  if (poolDist < 7.2) {
    return -0.7 * (1 - poolDist / 7.2);
  }
  const r = Math.sqrt(distSq);
  const flat = Math.min(1, Math.max(0, (r - 5) / 10));
  return (Math.sin(x * 0.075) * Math.cos(z * 0.08) * 0.72 + Math.max(0, (r - 26) * 0.12)) * flat;
}

export function resolveCircleCollisions(
  x: number,
  z: number,
  playerRadius: number,
  colliders: CircleCollider[],
  maxRadius = WORLD_PLAY_RADIUS
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = nx - c.x;
    const dz = nz - c.z;
    const minDist = playerRadius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = minDist - dist;
      nx += (dx / dist) * push;
      nz += (dz / dist) * push;
    }
  }

  // Keep player smoothly inside natural world perimeter
  const r = Math.hypot(nx, nz);
  if (r > maxRadius) {
    nx = (nx / r) * maxRadius;
    nz = (nz / r) * maxRadius;
  }

  return { x: nx, z: nz };
}

export function stepPlayerKinematics(
  state: PlayerKinematics,
  input: MoveInput,
  worldId: WorldId,
  colliders: CircleCollider[],
  dtRaw: number
): PlayerKinematics {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  let {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    yaw,
    grounded,
    coyoteTimer,
    jumpBufferTimer,
    jumpsUsed,
    attackTimer,
    attackCooldown,
    attackHitApplied,
    gaitPhase,
    squashY,
  } = state;

  // Cooldowns & buffers
  if (attackCooldown > 0) attackCooldown = Math.max(0, attackCooldown - dt);
  if (attackTimer > 0) {
    attackTimer = Math.max(0, attackTimer - dt);
  }
  if (input.attackJustPressed && attackCooldown <= 0 && attackTimer <= 0) {
    attackTimer = ATTACK_DURATION;
    attackCooldown = 0.52;
    attackHitApplied = false;
  }

  let attackPhase: PlayerKinematics['attackPhase'] = 'none';
  if (attackTimer > 0) {
    const elapsed = ATTACK_DURATION - attackTimer;
    if (elapsed < 0.1) attackPhase = 'windup';
    else if (elapsed < 0.28) attackPhase = 'active';
    else attackPhase = 'recovery';
  }

  // Coyote time & jump buffer
  if (grounded) coyoteTimer = 0.11;
  else coyoteTimer = Math.max(0, coyoteTimer - dt);

  if (input.jumpJustPressed) jumpBufferTimer = 0.12;
  else jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

  // Camera-relative horizontal movement vector
  const len = Math.hypot(input.forward, input.right);
  const f = len > 1e-4 ? input.forward / Math.max(1, len) : 0;
  const r = len > 1e-4 ? input.right / Math.max(1, len) : 0;

  const sinY = Math.sin(input.cameraYaw);
  const cosY = Math.cos(input.cameraYaw);
  // Forward relative to camera looking from behind player: (-sinY, -cosY)
  const moveX = -sinY * f + cosY * r;
  const moveZ = -cosY * f - sinY * r;

  const topSpeed = (input.sprint ? SPRINT_SPEED : WALK_SPEED) * input.sprintMult;
  const targetVx = moveX * topSpeed * (attackPhase === 'active' ? 0.55 : 1);
  const targetVz = moveZ * topSpeed * (attackPhase === 'active' ? 0.55 : 1);

  const accel = grounded ? 14 : 6.5;
  const blend = 1 - Math.exp(-accel * dt);
  vx += (targetVx - vx) * blend;
  vz += (targetVz - vz) * blend;

  const horizSpeed = Math.hypot(vx, vz);
  if (horizSpeed > 0.35) {
    const desiredYaw = Math.atan2(vx, vz);
    let diff = desiredYaw - yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    yaw += diff * (1 - Math.exp(-12 * dt));
  }

  // Jump / Double Jump
  const canFirstJump = coyoteTimer > 0 && jumpsUsed === 0;
  const canAirJump = !grounded && jumpsUsed < input.maxJumps;
  if (jumpBufferTimer > 0 && (canFirstJump || canAirJump)) {
    vy = JUMP_VELOCITY * (canFirstJump ? 1 : 0.92);
    grounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    jumpsUsed += 1;
    squashY = 1.18;
  }

  // Variable jump height cut
  if (!input.jumpHeld && vy > 3.5) {
    vy *= 0.92;
  }

  // Gravity & vertical integration
  vy -= GRAVITY * dt;
  x += vx * dt;
  z += vz * dt;
  y += vy * dt;

  const col = resolveCircleCollisions(x, z, 0.48, colliders);
  x = col.x;
  z = col.z;

  const floorY = groundHeightAt(worldId, x, z);
  if (y <= floorY) {
    if (!grounded && vy < -4) {
      squashY = 0.8;
    }
    y = floorY;
    vy = 0;
    grounded = true;
    jumpsUsed = 0;
  } else if (y > floorY + 0.08) {
    grounded = false;
  }

  squashY += (1 - squashY) * (1 - Math.exp(-14 * dt));
  gaitPhase += horizSpeed * dt * 1.65;

  const speedRatio = Math.min(1, horizSpeed / (SPRINT_SPEED * input.sprintMult));

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    yaw,
    grounded,
    coyoteTimer,
    jumpBufferTimer,
    jumpsUsed,
    speedRatio,
    attackTimer,
    attackCooldown,
    attackPhase,
    attackHitApplied,
    gaitPhase,
    squashY,
  };
}

export interface EnemyState {
  id: string;
  archetype: 'chaser' | 'orbiter' | 'ranged';
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  yaw: number;
  state: 'patrol' | 'chase' | 'windup' | 'attack' | 'ko';
  timer: number;
  hitFlash: number;
  koTimer: number;
}

/**
 * Distinct AI movement policies for Chaser, Orbiter, and Ranged enemies.
 */
export function stepEnemyAI(
  enemy: EnemyState,
  playerX: number,
  playerZ: number,
  worldId: WorldId,
  dtRaw: number,
  timeSec: number
): { hitPlayerDamage: number; projectileDir?: [number, number] } {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

  if (enemy.state === 'ko') {
    enemy.koTimer += dt;
    return { hitPlayerDamage: 0 };
  }

  const dx = playerX - enemy.x;
  const dz = playerZ - enemy.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  let hitPlayerDamage = 0;
  let projectileDir: [number, number] | undefined;

  if (enemy.state === 'windup') {
    enemy.timer -= dt;
    enemy.yaw = Math.atan2(dx, dz);
    if (enemy.timer <= 0) {
      enemy.state = 'attack';
      enemy.timer = 0.25;
      if (enemy.archetype === 'ranged') {
        projectileDir = [dx / dist, dz / dist];
      } else if (dist < 2.65) {
        hitPlayerDamage = enemy.archetype === 'chaser' ? 14 : 10;
      }
    }
    return { hitPlayerDamage, projectileDir };
  }

  if (enemy.state === 'attack') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.state = 'chase';
      enemy.timer = enemy.archetype === 'ranged' ? 1.8 : 0.9;
    }
    return { hitPlayerDamage: 0 };
  }

  enemy.timer = Math.max(0, enemy.timer - dt);
  const aggroRange = 16;

  if (dist > aggroRange) {
    enemy.state = 'patrol';
    const px = enemy.homeX + Math.cos(timeSec * 0.65 + enemy.homeZ) * 3.5;
    const pz = enemy.homeZ + Math.sin(timeSec * 0.65 + enemy.homeX) * 3.5;
    const pdx = px - enemy.x;
    const pdz = pz - enemy.z;
    const pd = Math.hypot(pdx, pdz) || 1;
    enemy.x += (pdx / pd) * 2.0 * dt;
    enemy.z += (pdz / pd) * 2.0 * dt;
    enemy.yaw = Math.atan2(pdx, pdz);
  } else {
    enemy.state = 'chase';
    enemy.yaw = Math.atan2(dx, dz);

    if (enemy.archetype === 'chaser') {
      if (dist > 1.8) {
        enemy.x += (dx / dist) * 3.4 * dt;
        enemy.z += (dz / dist) * 3.4 * dt;
      } else if (enemy.timer <= 0) {
        enemy.state = 'windup';
        enemy.timer = 0.45;
      }
    } else if (enemy.archetype === 'orbiter') {
      // Circles the player while closing slowly
      const orbitDir = Math.atan2(dz, dx) + Math.PI * 0.46;
      const desiredRad = 4.2;
      const radialPull = (dist - desiredRad) * 0.65;
      const vx = Math.cos(orbitDir) * 3.2 - (dx / dist) * Math.max(-2, Math.min(2, -radialPull));
      const vz = Math.sin(orbitDir) * 3.2 - (dz / dist) * Math.max(-2, Math.min(2, -radialPull));
      enemy.x += vx * dt;
      enemy.z += vz * dt;
      if (dist < 4.9 && enemy.timer <= 0) {
        enemy.state = 'windup';
        enemy.timer = 0.55;
      }
    } else {
      // Ranged kiter keeps distance and fires telegraphed orbs
      const ideal = 9.5;
      if (dist < ideal - 2) {
        enemy.x -= (dx / dist) * 2.5 * dt;
        enemy.z -= (dz / dist) * 2.5 * dt;
      } else if (dist > ideal + 2) {
        enemy.x += (dx / dist) * 2.5 * dt;
        enemy.z += (dz / dist) * 2.5 * dt;
      }
      if (enemy.timer <= 0 && dist < 15) {
        enemy.state = 'windup';
        enemy.timer = 0.65;
      }
    }
  }

  enemy.y = groundHeightAt(worldId, enemy.x, enemy.z);
  return { hitPlayerDamage, projectileDir };
}
