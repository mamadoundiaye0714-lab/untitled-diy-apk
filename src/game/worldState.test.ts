import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TECHNOLOGIES,
  WORLDS,
  canUnlockTech,
  computePlayerStats,
  computeSkyState,
  formatHour,
} from './worldData';
import { createDefaultSave, normalizeSaveData } from './saveStore';

test('all 5 Earth eras and 3 discoverable planets are configured with valid quests', () => {
  const eras = WORLDS.filter((w) => w.kind === 'era');
  const planets = WORLDS.filter((w) => w.kind === 'planet');
  assert.equal(eras.length, 5);
  assert.equal(planets.length, 3);
  for (const w of WORLDS) {
    assert.ok(w.quest.targetCount >= 1);
    assert.ok(w.quest.rewardEnergy > 0);
    assert.ok(w.features.length >= 3);
  }
});

test('day/night cycle transitions brightness, lamp glow, and labels cleanly', () => {
  const present = WORLDS.find((w) => w.id === 'present')!;
  const noon = computeSkyState(12.5, present);
  const midnight = computeSkyState(0.5, present);
  const sunset = computeSkyState(18.5, present);

  assert.ok(noon.dayFactor > 0.9);
  assert.equal(noon.timeLabel, 'Jour');
  assert.equal(midnight.dayFactor, 0);
  assert.equal(midnight.timeLabel, 'Nuit');
  assert.ok(midnight.lampGlow > noon.lampGlow);
  assert.equal(sunset.timeLabel, 'Crépuscule');
  assert.equal(formatHour(9.5), '09:30');
});

test('tech tree prerequisites and stat bonuses evaluate correctly', () => {
  const silex = TECHNOLOGIES.find((t) => t.id === 'silex')!;
  const astrolabe = TECHNOLOGIES.find((t) => t.id === 'astrolabe')!;

  assert.equal(canUnlockTech(silex, [], 10).ok, false);
  assert.equal(canUnlockTech(silex, [], 30).ok, true);
  assert.equal(canUnlockTech(astrolabe, [], 100).ok, false);
  assert.equal(canUnlockTech(astrolabe, ['silex'], 100).ok, true);

  const baseStats = computePlayerStats([]);
  const upgraded = computePlayerStats(['silex', 'astrolabe', 'ionique', 'horlogerie', 'stellaire']);
  assert.ok(upgraded.attackDamage > baseStats.attackDamage);
  assert.ok(upgraded.maxHp > baseStats.maxHp);
  assert.equal(upgraded.maxJumps, 2);
  assert.equal(upgraded.hasStellarAura, true);
});

test('save normalization recovers safely from corrupted or partial payloads', () => {
  const def = createDefaultSave();
  assert.equal(def.currentWorldId, 'present');
  const recovered = normalizeSaveData({
    currentWorldId: 'futur',
    unlockedTechs: ['silex', 'invalid_tech'],
    weaponLevels: { futur: 9, present: -1, invalid_world: 3 } as never,
    energy: -15,
    quality: 'haute',
    timeOfDay: 27.5,
  });
  assert.equal(recovered.currentWorldId, 'futur');
  assert.ok(recovered.unlockedWorlds.includes('futur'));
  assert.ok(recovered.unlockedWorlds.includes('present'));
  assert.deepEqual(recovered.unlockedTechs, ['silex']);
  assert.deepEqual(recovered.weaponLevels, { futur: 5, present: 1 });
  assert.equal(recovered.energy, 0);
  assert.equal(recovered.quality, 'haute');
  assert.equal(recovered.timeOfDay, 3.5);
});
