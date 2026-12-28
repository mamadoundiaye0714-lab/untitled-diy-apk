import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_MAP } from '../three/types.ts';
import { WORLDS } from './worldData.ts';
import {
  ALL_ERA_OUTFITS,
  MAX_WEAPON_LEVEL,
  applyOutfitToCharacterSpec,
  clampWeaponLevel,
  computeWeaponStats,
  getOutfitForWorld,
  getWeaponUpgradeCost,
} from './eraOutfits.ts';

test('every era and planet maps to a distinct named outfit and weapon', () => {
  const names = new Set<string>();
  const kinds = new Set<string>();
  const weapons = new Set<string>();
  const throwables = new Set<string>();

  for (const w of WORLDS) {
    const outfit = getOutfitForWorld(w.id);
    assert.equal(outfit.worldId, w.id);
    assert.ok(!names.has(outfit.name), `Duplicate outfit name: ${outfit.name}`);
    assert.ok(!kinds.has(outfit.gearKind), `Duplicate gearKind: ${outfit.gearKind}`);
    assert.ok(outfit.weaponName.trim().length > 0, `Empty weaponName for ${w.id}`);
    assert.ok(!weapons.has(outfit.weaponName), `Duplicate weaponName: ${outfit.weaponName}`);
    assert.ok(outfit.throwableName.trim().length > 0, `Empty throwableName for ${w.id}`);
    assert.ok(!throwables.has(outfit.throwableName), `Duplicate throwableName: ${outfit.throwableName}`);
    names.add(outfit.name);
    kinds.add(outfit.gearKind);
    weapons.add(outfit.weaponName);
    throwables.add(outfit.throwableName);
  }
  assert.equal(ALL_ERA_OUTFITS.length, 8);
  assert.equal(weapons.size, 8);
  assert.equal(throwables.size, 8);
});

test('weapon upgrade tiers clamp safely and scale melee, throw damage, reach, and cost', () => {
  assert.equal(clampWeaponLevel(undefined), 1);
  assert.equal(clampWeaponLevel(-3), 1);
  assert.equal(clampWeaponLevel(99), MAX_WEAPON_LEVEL);

  const lvl1 = computeWeaponStats(25, 1);
  const lvl3 = computeWeaponStats(25, 3);
  const lvl5 = computeWeaponStats(25, 5);

  assert.equal(lvl1.isMax, false);
  assert.ok(lvl1.nextCost !== null && lvl1.nextCost > 0);
  assert.ok(lvl3.meleeDamage > lvl1.meleeDamage);
  assert.ok(lvl3.throwDamage > lvl1.throwDamage);
  assert.ok(lvl5.reachBonus > lvl3.reachBonus);
  assert.equal(lvl5.isMax, true);
  assert.equal(getWeaponUpgradeCost(MAX_WEAPON_LEVEL), null);
});

test('applying an era outfit updates clothing palette while keeping hero identity and proportions', () => {
  const base = CHARACTER_MAP.kael;
  const futurOutfit = getOutfitForWorld('futur');
  const dressed = applyOutfitToCharacterSpec(base, futurOutfit);

  assert.equal(dressed.id, base.id);
  assert.equal(dressed.palette.skin, base.palette.skin);
  assert.equal(dressed.palette.hair, base.palette.hair);
  assert.equal(dressed.proportions.totalHeight, base.proportions.totalHeight);
  assert.equal(dressed.palette.primary, futurOutfit.palette.primary);
  assert.equal(dressed.palette.accent, futurOutfit.palette.accent);
  assert.notEqual(dressed.palette.primary, base.palette.primary);
});
