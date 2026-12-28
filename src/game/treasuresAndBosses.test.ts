import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLDS } from './worldData.ts';
import {
  TECH_SUPREME_BOSS,
  WORLD_BOSSES,
  WORLD_TREASURES,
  computeBossPhase,
  computeBossSummary,
  computeTreasureSummary,
  getBossForWorld,
  getTreasuresForWorld,
  stepBossAI,
  type BossRuntimeState,
} from './treasuresAndBosses.ts';

test('every era and planet has exactly 3 unique treasures and 1 unique final boss', () => {
  const treasureIds = new Set<string>();
  const bossIds = new Set<string>();
  const archetypes = new Set<string>();

  for (const w of WORLDS) {
    const tr = getTreasuresForWorld(w.id);
    assert.equal(tr.length, 3, `Expected 3 treasures for ${w.id}`);
    for (const t of tr) {
      assert.ok(!treasureIds.has(t.id), `Duplicate treasure id ${t.id}`);
      treasureIds.add(t.id);
      assert.ok(t.rewardEnergy > 0 && t.rewardXp > 0);
    }

    const boss = getBossForWorld(w.id);
    assert.equal(boss.worldId, w.id);
    assert.ok(!bossIds.has(boss.id), `Duplicate boss id ${boss.id}`);
    assert.ok(!archetypes.has(boss.archetype), `Duplicate boss archetype ${boss.archetype}`);
    bossIds.add(boss.id);
    archetypes.add(boss.archetype);
    assert.ok(boss.maxHp >= 200 && boss.rewardEnergy > 0 && boss.rewardXp > 0);
  }

  assert.ok(!archetypes.has(TECH_SUPREME_BOSS.archetype), 'Supreme boss must have its own archetype');
  archetypes.add(TECH_SUPREME_BOSS.archetype);

  assert.equal(WORLD_TREASURES.length, 24);
  assert.equal(WORLD_BOSSES.length, 8);
  assert.equal(archetypes.size, 9);
  assert.ok(TECH_SUPREME_BOSS.maxHp > WORLD_BOSSES[WORLD_BOSSES.length - 1].maxHp);
});

test('treasure and boss progress summaries count only valid ids', () => {
  const trSum = computeTreasureSummary(['tr-present-1', 'tr-cryos-2', 'invalid-id']);
  assert.equal(trSum.found, 2);
  assert.equal(trSum.total, 24);

  const bSum = computeBossSummary(['boss-present', 'boss-supreme-omega', 'unknown']);
  assert.equal(bSum.worldDefeated, 1);
  assert.equal(bSum.worldTotal, 8);
  assert.equal(bSum.supremeDefeated, true);
});

test('boss AI transitions into phase 2 enraged volley and windup slam', () => {
  const spec = getBossForWorld('present');
  const state: BossRuntimeState = {
    id: spec.id,
    x: 0,
    y: 0,
    z: -12,
    homeX: 0,
    homeZ: -12,
    hp: Math.floor(spec.maxHp * 0.4),
    maxHp: spec.maxHp,
    phase: 1,
    yaw: 0,
    aiState: 'idle',
    timer: 0,
    hitFlash: 0,
    koTimer: 0,
    defeated: false,
    isSupreme: false,
  };

  assert.equal(computeBossPhase(state.hp, state.maxHp), 2);

  // Engages player in aggro range
  stepBossAI(state, spec, 0, -2, 'present', 0.016);
  assert.equal(state.aiState, 'chase');
  assert.equal(state.phase, 2);

  // Farther than 6.4m with timer expired triggers phase-2 5-projectile volley
  state.timer = 0;
  const rVolley = stepBossAI(state, spec, 0, -2, 'present', 0.016);
  assert.equal(state.aiState, 'volley');
  assert.equal(rVolley.projectileDirs.length, 5);

  // Close slam windup deals damage when timer expires
  state.aiState = 'windup_slam';
  state.timer = 0.01;
  const rSlam = stepBossAI(state, spec, 0, -9.5, 'present', 0.05);
  assert.equal(state.aiState, 'slam');
  assert.ok(rSlam.slamHitDamage > spec.slamDamage);
});
