import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from './rng';
import { generateLevel, getTempleBoardTheme, isPointInsidePlate } from './levelGenerator';
import {
  ORDERED_BOOSTERS,
  advanceStreakAnnouncer,
  computeStageRewards,
  isBufferFullAndStuck,
  purchaseBoosterWithGems,
  purchaseCosmeticWithCoins,
  purchaseReviveWithGems,
  resolveBufferAutoTransfers,
} from './economy';
import { createDefaultProfile } from './storage';
import type { ActiveChest, BufferHole } from './types';

test('mulberry32 produces identical deterministic sequence for the same seed', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 10; i++) {
    assert.equal(a(), b());
  }
});

test('Stages 1-10 onboarding bounds: 9-15 screws, 3-5 plates, 2-3 layers, 0 ice screws, multiple of 3', () => {
  for (let stage = 1; stage <= 10; stage++) {
    const level = generateLevel(stage);
    assert.equal(level.isOnboarding, true, `Stage ${stage} must be onboarding`);
    assert.equal(level.isHardSpike, false, `Stage ${stage} must not be hard spike`);
    assert.ok(level.totalScrews >= 9 && level.totalScrews <= 15, `Stage ${stage} screws=${level.totalScrews}`);
    assert.equal(level.totalScrews % 3, 0, `Stage ${stage} totalScrews must be divisible by 3`);
    assert.ok(level.plates.length >= 3 && level.plates.length <= 5, `Stage ${stage} plates=${level.plates.length}`);
    assert.ok(level.layerCount >= 2 && level.layerCount <= 3, `Stage ${stage} layers=${level.layerCount}`);
    const iceCount = level.plates.reduce(
      (sum, p) => sum + p.screws.filter((s) => s.iceLevel > 0).length,
      0
    );
    assert.equal(iceCount, 0, `Stage ${stage} onboarding should have 0 ice screws`);
    assert.ok(level.tutorialTip, `Stage ${stage} should have Cleopatra tutorial tip`);
  }
});

test('Stages 11+ sharp difficulty spike: 21-42 screws, 7-14 plates, 4-5 layers, 5 colors, ice screws', () => {
  for (const stage of [11, 12, 15, 25, 50, 127]) {
    const level = generateLevel(stage);
    assert.equal(level.isHardSpike, true, `Stage ${stage} must be hard spike`);
    assert.ok(level.totalScrews >= 21 && level.totalScrews <= 42, `Stage ${stage} screws=${level.totalScrews}`);
    assert.equal(level.totalScrews % 3, 0, `Stage ${stage} screws must be divisible by 3`);
    assert.ok(level.plates.length >= 7 && level.plates.length <= 14, `Stage ${stage} plates=${level.plates.length}`);
    assert.ok(level.layerCount >= 4 && level.layerCount <= 5, `Stage ${stage} layers=${level.layerCount}`);
    assert.equal(level.colorCount, 5, `Stage ${stage} must use 5 colors`);
    const iceCount = level.plates.reduce(
      (sum, p) => sum + p.screws.filter((s) => s.iceLevel > 0).length,
      0
    );
    assert.ok(iceCount >= 2, `Stage ${stage} must have ice-locked screws (got ${iceCount})`);
    assert.equal(level.chestQueue.length * 3, level.totalScrews, 'Chest queue must exactly match screw count');
  }
});

test('Boss King Anubis appears on every 50th stage and 20 temple backdrops cycle cleanly', () => {
  assert.equal(generateLevel(49).isBoss, false);
  assert.equal(generateLevel(50).isBoss, true);
  assert.ok(generateLevel(50).bossMaxHp > 0);
  assert.equal(generateLevel(100).isBoss, true);

  assert.equal(getTempleBoardTheme(1).id, 1);
  assert.equal(getTempleBoardTheme(20).id, 20);
  assert.equal(getTempleBoardTheme(21).id, 1);
  assert.equal(getTempleBoardTheme(50).id, 10);
});

test('4 Boosters are strictly ordered: Extra Hole, Hammer Smash, Scarab Magnet, Shuffle', () => {
  assert.deepEqual(
    ORDERED_BOOSTERS.map((b) => b.type),
    ['extra_hole', 'hammer', 'magnet', 'shuffle']
  );
  assert.deepEqual(
    ORDERED_BOOSTERS.map((b) => b.order),
    [1, 2, 3, 4]
  );
});

test('Economy rule: ONLY Rare Gems buy Boosters and +1 Extra Hole revives; Coins buy cosmetics', () => {
  const base = createDefaultProfile();
  const coinAttemptBooster = purchaseBoosterWithGems(base, 'hammer', 'coins');
  assert.equal(coinAttemptBooster.ok, false);
  assert.equal(coinAttemptBooster.profile.coins, base.coins);

  const gemPurchaseBooster = purchaseBoosterWithGems(base, 'hammer', 'gems');
  assert.equal(gemPurchaseBooster.ok, true);
  assert.equal(gemPurchaseBooster.profile.boosters.hammer, base.boosters.hammer + 1);
  assert.equal(gemPurchaseBooster.profile.rareGems, base.rareGems - 18);

  const coinAttemptRevive = purchaseReviveWithGems(base, 'coins');
  assert.equal(coinAttemptRevive.ok, false);

  const gemRevive = purchaseReviveWithGems(base, 'gems');
  assert.equal(gemRevive.ok, true);
  assert.equal(gemRevive.profile.rareGems, base.rareGems - 15);

  const cosmeticBuy = purchaseCosmeticWithCoins(base, 'frame_lapis_gold');
  assert.equal(cosmeticBuy.ok, true);
  assert.equal(cosmeticBuy.profile.coins, base.coins - 600);
  assert.equal(cosmeticBuy.profile.equippedFrame, 'frame_lapis_gold');
});

test('Buffer auto-transfer fills matching new Chests and detects stuck board', () => {
  const chests: ActiveChest[] = [
    { id: 'c1', color: 'red', filled: 2, enteringProgress: 1, pulseTimer: 0 },
    { id: 'c2', color: 'blue', filled: 0, enteringProgress: 1, pulseTimer: 0 },
    { id: 'c3', color: 'green', filled: 1, enteringProgress: 1, pulseTimer: 0 },
  ];
  const holes: BufferHole[] = [
    { index: 0, screwColor: 'red' },
    { index: 1, screwColor: 'yellow' },
    { index: 2, screwColor: 'blue' },
    { index: 3, screwColor: null },
    { index: 4, screwColor: null },
  ];
  const { transfers, nextChests, nextHoles } = resolveBufferAutoTransfers(chests, holes);
  assert.equal(transfers.length, 2);
  assert.equal(nextChests[0].filled, 3);
  assert.equal(nextChests[1].filled, 1);
  assert.equal(nextHoles[0].screwColor, null);
  assert.equal(nextHoles[2].screwColor, null);

  const fullHoles: BufferHole[] = [
    { index: 0, screwColor: 'yellow' },
    { index: 1, screwColor: 'yellow' },
    { index: 2, screwColor: 'purple' },
    { index: 3, screwColor: 'purple' },
    { index: 4, screwColor: 'yellow' },
  ];
  assert.equal(isBufferFullAndStuck(nextChests, fullHoles, ['purple', 'yellow']), true);
  assert.equal(isBufferFullAndStuck(nextChests, fullHoles, ['blue', 'yellow']), false);
});

test('10-second rapid-unscrew streak announcer advances SWEET! -> LEGENDARY! and resets after 10s', () => {
  let state = { count: 0, lastUnscrewAt: 0, tier: 0, label: '' };
  const labels: string[] = [];
  for (let i = 0; i < 12; i++) {
    const res = advanceStreakAnnouncer(state, 1000 + i * 900);
    state = res.next;
    if (res.announced) labels.push(res.announced.label);
  }
  assert.deepEqual(labels, ['SWEET!', 'TASTY!', 'DIVINE!', 'ROYAL!', 'PHARAONIC!', 'LEGENDARY!']);

  // Waiting >10s resets streak back to 1
  const expired = advanceStreakAnnouncer(state, state.lastUnscrewAt + 11_000);
  assert.equal(expired.next.count, 1);
  assert.equal(expired.announced, null);
});

test('Geometry point-in-plate test handles hollow emerald ring and bar accurately', () => {
  const ring = {
    kind: 'plate_emerald_ring' as const,
    x: 200,
    y: 200,
    width: 132,
    height: 132,
    angle: 0,
  };
  assert.equal(isPointInsidePlate(200, 200, ring), false, 'Center of hollow ring should not block');
  assert.equal(isPointInsidePlate(248, 200, ring), true, 'Rim of ring should block');
  assert.equal(isPointInsidePlate(300, 200, ring), false, 'Outside ring should not block');

  const bossRewards = computeStageRewards(50, 45, 2);
  assert.equal(bossRewards.bossBonusGems, 25);
});
