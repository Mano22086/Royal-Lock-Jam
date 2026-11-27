import type {
  ActiveChest,
  BoosterDefinition,
  BoosterType,
  BufferHole,
  CosmeticItem,
  PlayerProfile,
  ScrewColor,
  StageRewards,
  StreakState,
} from './types';

/**
 * 4 STRICTLY ORDERED BOOSTERS:
 * 1: Extra Hole, 2: Hammer Smash, 3: Scarab Magnet, 4: Shuffle.
 * ECONOMY RULE: Rare Gems are the ONLY currency that buys Boosters and +1 Extra Hole revives.
 */
export const ORDERED_BOOSTERS: BoosterDefinition[] = [
  {
    order: 1,
    type: 'extra_hole',
    name: 'Extra Hole',
    arabicName: 'خانة إضافية',
    gemCost: 12,
    description: 'Opens an extra golden Buffer Hole socket for this stage.',
  },
  {
    order: 2,
    type: 'hammer',
    name: 'Hammer Smash',
    arabicName: 'مطرقة التحطيم',
    gemCost: 18,
    description: 'Shatters a 3D plate immediately, releasing its screws safely.',
  },
  {
    order: 3,
    type: 'magnet',
    name: 'Scarab Magnet',
    arabicName: 'مغناطيس الجعران',
    gemCost: 22,
    description: 'Auto-completes an active Chest using matching screws from the board & buffer.',
  },
  {
    order: 4,
    type: 'shuffle',
    name: 'Shuffle',
    arabicName: 'إعادة التوزيع',
    gemCost: 15,
    description: 'Re-colors remaining unlocked board screws to match active Chests.',
  },
];

export const REVIVE_EXTRA_HOLE_GEM_COST = 15;

export const GOLD_COIN_COSMETICS: CosmeticItem[] = [
  {
    id: 'frame_sandstone',
    name: 'Luxor Sandstone Frame',
    arabicName: 'إطار رمال الأقصر',
    coinCost: 0,
    previewAccent: '#d99b38',
    kind: 'frame',
  },
  {
    id: 'frame_lapis_gold',
    name: 'Royal Lapis & Gold',
    arabicName: 'إطار اللازورد الملكي',
    coinCost: 600,
    previewAccent: '#3b82f6',
    kind: 'frame',
  },
  {
    id: 'frame_emerald_scarab',
    name: 'Emerald Scarab Trim',
    arabicName: 'إطار الجعران الزمردي',
    coinCost: 1100,
    previewAccent: '#10b981',
    kind: 'frame',
  },
  {
    id: 'frame_anubis_obsidian',
    name: 'Anubis Obsidian Filigree',
    arabicName: 'إطار أنوبيس الفاخر',
    coinCost: 1800,
    previewAccent: '#a855f7',
    kind: 'frame',
  },
];

export const STREAK_WINDOW_MS = 10_000;

export const STREAK_ANNOUNCEMENTS: Array<{ tier: number; label: string; voiceIndex: number }> = [
  { tier: 1, label: 'SWEET!', voiceIndex: 1 },
  { tier: 2, label: 'TASTY!', voiceIndex: 2 },
  { tier: 3, label: 'DIVINE!', voiceIndex: 3 },
  { tier: 4, label: 'ROYAL!', voiceIndex: 4 },
  { tier: 5, label: 'PHARAONIC!', voiceIndex: 5 },
  { tier: 6, label: 'LEGENDARY!', voiceIndex: 6 },
];

export function advanceStreakAnnouncer(
  prev: StreakState,
  nowMs: number
): { next: StreakState; announced: { label: string; voiceIndex: number } | null } {
  const withinWindow = prev.lastUnscrewAt > 0 && nowMs - prev.lastUnscrewAt <= STREAK_WINDOW_MS;
  const count = withinWindow ? prev.count + 1 : 1;

  // Trigger voice_1..voice_6 at rapid-unscrew counts 2, 4, 6, 8, 10, 12+
  const tier = count >= 2 ? Math.min(6, Math.floor(count / 2)) : 0;
  const shouldAnnounce = count >= 2 && (count % 2 === 0 || count >= 12);
  const entry = tier > 0 ? STREAK_ANNOUNCEMENTS[tier - 1] : null;

  return {
    next: {
      count,
      lastUnscrewAt: nowMs,
      tier,
      label: entry ? entry.label : '',
    },
    announced: shouldAnnounce && entry ? { label: entry.label, voiceIndex: entry.voiceIndex } : null,
  };
}

/**
 * Purchase a booster strictly with Rare Gems.
 * Rejects any attempt to buy with coins (enforcing the Rare Gem economy rule).
 */
export function purchaseBoosterWithGems(
  profile: PlayerProfile,
  boosterType: BoosterType,
  currency: 'gems' | 'coins' = 'gems',
  quantity: number = 1
): { ok: boolean; profile: PlayerProfile; error?: string } {
  if (currency !== 'gems') {
    return {
      ok: false,
      profile,
      error: 'Only Rare Gems can purchase Boosters.',
    };
  }
  const def = ORDERED_BOOSTERS.find((b) => b.type === boosterType);
  if (!def) {
    return { ok: false, profile, error: 'Unknown booster.' };
  }
  const totalCost = def.gemCost * quantity;
  if (profile.rareGems < totalCost) {
    return { ok: false, profile, error: 'Not enough Rare Gems.' };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      rareGems: profile.rareGems - totalCost,
      boosters: {
        ...profile.boosters,
        [boosterType]: (profile.boosters[boosterType] ?? 0) + quantity,
      },
    },
  };
}

/**
 * Purchase +1 Extra Hole Revive strictly with Rare Gems.
 */
export function purchaseReviveWithGems(
  profile: PlayerProfile,
  currency: 'gems' | 'coins' = 'gems'
): { ok: boolean; profile: PlayerProfile; error?: string } {
  if (currency !== 'gems') {
    return {
      ok: false,
      profile,
      error: 'Only Rare Gems can buy +1 Extra Hole revives.',
    };
  }
  if (profile.rareGems < REVIVE_EXTRA_HOLE_GEM_COST) {
    return { ok: false, profile, error: 'Not enough Rare Gems.' };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      rareGems: profile.rareGems - REVIVE_EXTRA_HOLE_GEM_COST,
    },
  };
}

/**
 * Purchase cosmetic items with Gold Coins.
 */
export function purchaseCosmeticWithCoins(
  profile: PlayerProfile,
  cosmeticId: string
): { ok: boolean; profile: PlayerProfile; error?: string } {
  const item = GOLD_COIN_COSMETICS.find((c) => c.id === cosmeticId);
  if (!item) return { ok: false, profile, error: 'Unknown cosmetic.' };
  if (profile.ownedCosmetics.includes(cosmeticId)) {
    return {
      ok: true,
      profile: { ...profile, equippedFrame: cosmeticId },
    };
  }
  if (profile.coins < item.coinCost) {
    return { ok: false, profile, error: 'Not enough Gold Coins.' };
  }
  return {
    ok: true,
    profile: {
      ...profile,
      coins: profile.coins - item.coinCost,
      ownedCosmetics: [...profile.ownedCosmetics, cosmeticId],
      equippedFrame: cosmeticId,
    },
  };
}

export function computeStageRewards(
  levelId: number,
  elapsedSeconds: number,
  bufferPeakUsed: number
): StageRewards {
  const isBoss = levelId % 50 === 0;
  const isHard = levelId >= 11;
  const stars = bufferPeakUsed <= 2 && elapsedSeconds <= 95 ? 3 : bufferPeakUsed <= 4 ? 2 : 1;
  const coins = (isHard ? 180 : 100) + levelId * 6 + stars * 35;
  const rareGems = (isHard ? 4 : 2) + (stars === 3 ? 2 : 0);
  const bossBonusGems = isBoss ? 25 : 0;
  return { coins, rareGems, stars, bossBonusGems };
}

export function findMatchingChestIndex(
  chests: ActiveChest[],
  color: ScrewColor
): number {
  return chests.findIndex((c) => c.color === color && c.filled < 3);
}

/**
 * Auto-transfer screws waiting in Buffer Holes into newly entered or matching active Chests.
 */
export function resolveBufferAutoTransfers(
  chests: ActiveChest[],
  bufferHoles: BufferHole[]
): {
  transfers: Array<{ holeIndex: number; chestIndex: number; color: ScrewColor }>;
  nextChests: ActiveChest[];
  nextHoles: BufferHole[];
} {
  const nextChests = chests.map((c) => ({ ...c }));
  const nextHoles = bufferHoles.map((h) => ({ ...h }));
  const transfers: Array<{ holeIndex: number; chestIndex: number; color: ScrewColor }> = [];

  for (let i = 0; i < nextHoles.length; i++) {
    const color = nextHoles[i].screwColor;
    if (!color) continue;
    const chestIdx = nextChests.findIndex((c) => c.color === color && c.filled < 3);
    if (chestIdx !== -1) {
      nextHoles[i].screwColor = null;
      nextChests[chestIdx].filled += 1;
      transfers.push({ holeIndex: i, chestIndex: chestIdx, color });
    }
  }

  return { transfers, nextChests, nextHoles };
}

export function isBufferFullAndStuck(
  chests: ActiveChest[],
  bufferHoles: BufferHole[],
  availableBoardColors: ScrewColor[]
): boolean {
  const hasEmptyHole = bufferHoles.some((h) => h.screwColor === null);
  if (hasEmptyHole) return false;
  // Buffer is completely full — check if any unlocked screw on the board matches an active chest
  for (const color of availableBoardColors) {
    if (findMatchingChestIndex(chests, color) !== -1) {
      return false;
    }
  }
  return true;
}
