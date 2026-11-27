import { hashString, mulberry32 } from './rng';
import type { AlbumCard, PlayerProfile, SecretVaultTile } from './types';

const STORAGE_KEY = 'royal_lock_jam_profile_v1';

const CARD_TITLES = [
  'Golden Scarab',
  'Eye of Horus',
  'Ankh of Eternity',
  'Cleopatra Crown',
  'Nile Felucca',
  'Emerald Lotus',
  'Ruby Cobra',
  'Pharaoh Chariot',
  'Sphinx Guardian',
  'Lapis Obelisk',
  'Sun Disc Ra',
  'Anubis Scepter',
];

export function generateInfiniteAlbumCard(cardIndex: number): AlbumCard {
  const rng = mulberry32(cardIndex * 9157 + 42);
  const setIndex = Math.floor(cardIndex / 9) + 1;
  const titleBase = CARD_TITLES[cardIndex % CARD_TITLES.length];
  const roll = rng();
  const rarity: AlbumCard['rarity'] =
    roll > 0.92 ? 'Pharaonic' : roll > 0.72 ? 'Epic' : roll > 0.4 ? 'Rare' : 'Common';
  return {
    id: `card_${cardIndex}`,
    index: cardIndex + 1,
    title: `${titleBase} #${cardIndex + 1}`,
    rarity,
    setIndex,
    hue: Math.floor(rng() * 360),
  };
}

export function createSecretVaultBoard(seedNumber: number): SecretVaultTile[] {
  const rng = mulberry32(seedNumber * 3571 + 99);
  const rewards: Array<Omit<SecretVaultTile, 'index' | 'revealed'>> = [
    { rewardType: 'jackpot', amount: 18, label: '+18 Rare Gems' },
    { rewardType: 'gems', amount: 8, label: '+8 Rare Gems' },
    { rewardType: 'gems', amount: 6, label: '+6 Rare Gems' },
    { rewardType: 'gems', amount: 5, label: '+5 Rare Gems' },
    { rewardType: 'booster', amount: 1, label: '+1 Hammer Smash' },
    { rewardType: 'booster', amount: 1, label: '+1 Scarab Magnet' },
    { rewardType: 'coins', amount: 250, label: '+250 Coins' },
    { rewardType: 'coins', amount: 400, label: '+400 Coins' },
    { rewardType: 'coins', amount: 180, label: '+180 Coins' },
  ];
  for (let i = rewards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rewards[i], rewards[j]] = [rewards[j], rewards[i]];
  }
  return rewards.map((r, idx) => ({
    ...r,
    index: idx,
    revealed: false,
  }));
}

export function getDailyPharaohCombo(dateStr: string) {
  const rng = mulberry32(hashString(`pharaoh-combo-${dateStr}`));
  const bonusGems = 8 + Math.floor(rng() * 7); // 8..14
  const bonusCoins = 300 + Math.floor(rng() * 4) * 50; // 300..450
  return {
    date: dateStr,
    title: 'Daily Pharaoh Combo',
    arabicTitle: 'عرض الفرعون اليومي',
    rareGems: bonusGems,
    coins: bonusCoins,
    booster: rng() > 0.5 ? ('magnet' as const) : ('hammer' as const),
  };
}

export function createDefaultProfile(): PlayerProfile {
  return {
    currentStage: 1,
    highestStage: 1,
    coins: 1250,
    rareGems: 55,
    hearts: 5,
    maxHearts: 5,
    boosters: {
      extra_hole: 2,
      hammer: 2,
      magnet: 2,
      shuffle: 2,
    },
    ownedCosmetics: ['frame_sandstone'],
    equippedFrame: 'frame_sandstone',
    claimedDailyComboDate: null,
    stageStars: {},
    totalScrewsCleared: 0,
    muted: false,
    lavaStreak: 2,
    lavaClaimed: false,
    collectedCards: [
      generateInfiniteAlbumCard(0),
      generateInfiniteAlbumCard(1),
      generateInfiniteAlbumCard(2),
    ],
    teamName: 'Golden Scarabs Guild',
    teamMembersHelped: 4,
    nileLeaguePoints: 420,
    nileLeagueClaimed: false,
    sphinxProgress: 45,
    sphinxClaimed: false,
    royalVaultGems: 24,
    rocketRushScrews: 18,
    rocketRushClaimedTier: 0,
    secretVaultTiles: createSecretVaultBoard(1),
    secretVaultPicksLeft: 3,
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...createDefaultProfile(),
      ...parsed,
      boosters: {
        ...createDefaultProfile().boosters,
        ...(parsed.boosters ?? {}),
      },
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}
