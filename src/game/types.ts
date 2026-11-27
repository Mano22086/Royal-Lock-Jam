export type ScrewColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple';

export type PlateKind =
  | 'plate_glass_blue_bar'
  | 'plate_wood_square_frame'
  | 'plate_ruby_triangle'
  | 'plate_gold_L_bracket'
  | 'plate_emerald_ring'
  | 'plate_amethyst_hex';

export type BoosterType = 'extra_hole' | 'hammer' | 'magnet' | 'shuffle';

export type EventId =
  | 'lava_quest'
  | 'card_album'
  | 'teams'
  | 'nile_league'
  | 'coop_sphinx'
  | 'royal_vault'
  | 'rocket_rush'
  | 'secret_vault';

export type ScreenMode = 'title' | 'map' | 'playing';
export type PlayStatus = 'active' | 'paused' | 'victory' | 'out_of_moves';

export interface LocalScrewOffset {
  id: string;
  localX: number; // relative to plate center in logical board coords (0..400 x 0..420)
  localY: number;
  color: ScrewColor;
  iceLevel: number; // 0 = unlocked, 1 = cracked ice, 2 = full ice-locked
}

export interface PlateSpec {
  id: string;
  kind: PlateKind;
  layer: number; // 0 = bottom, higher = closer to viewer (can occlude lower screws)
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  screws: LocalScrewOffset[];
}

export interface TempleBoardTheme {
  id: number; // 1..20
  name: string;
  arabicName: string;
  assetPath: string; // 05_world_map/temple_boards_20/temple_board_XX.webp
  tintRgba: string;
  accentHex: string;
  borderHex: string;
}

export interface LevelDefinition {
  levelId: number;
  isOnboarding: boolean; // stages 1..10
  isHardSpike: boolean; // stages 11+
  isBoss: boolean; // every 50th stage
  bossMaxHp: number;
  boardTheme: TempleBoardTheme;
  layerCount: number;
  colorCount: number;
  totalScrews: number;
  plates: PlateSpec[];
  chestQueue: ScrewColor[]; // ordered sequence of chests (each holds 3 screws)
  tutorialTip?: {
    title: string;
    arabicTitle: string;
    body: string;
  };
}

export interface ActiveChest {
  id: string;
  color: ScrewColor;
  filled: number; // 0..3
  enteringProgress: number; // 0..1 slide-in animation
  pulseTimer: number;
}

export interface BufferHole {
  index: number;
  screwColor: ScrewColor | null;
  lockedExtra?: boolean;
}

export interface BoosterDefinition {
  order: 1 | 2 | 3 | 4;
  type: BoosterType;
  name: string;
  arabicName: string;
  gemCost: number;
  description: string;
}

export interface CosmeticItem {
  id: string;
  name: string;
  arabicName: string;
  coinCost: number;
  previewAccent: string;
  kind: 'frame' | 'screw_finish';
}

export interface AlbumCard {
  id: string;
  index: number;
  title: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Pharaonic';
  setIndex: number;
  hue: number;
}

export interface SecretVaultTile {
  index: number;
  revealed: boolean;
  rewardType: 'gems' | 'coins' | 'booster' | 'jackpot';
  amount: number;
  label: string;
}

export interface PlayerProfile {
  currentStage: number;
  highestStage: number;
  coins: number;
  rareGems: number;
  hearts: number;
  maxHearts: number;
  boosters: Record<BoosterType, number>;
  ownedCosmetics: string[];
  equippedFrame: string;
  claimedDailyComboDate: string | null;
  stageStars: Record<number, number>;
  totalScrewsCleared: number;
  muted: boolean;
  // Event persistent data
  lavaStreak: number;
  lavaClaimed: boolean;
  collectedCards: AlbumCard[];
  teamName: string;
  teamMembersHelped: number;
  nileLeaguePoints: number;
  nileLeagueClaimed: boolean;
  sphinxProgress: number; // 0..100
  sphinxClaimed: boolean;
  royalVaultGems: number;
  rocketRushScrews: number;
  rocketRushClaimedTier: number;
  secretVaultTiles: SecretVaultTile[];
  secretVaultPicksLeft: number;
}

export interface StreakState {
  count: number;
  lastUnscrewAt: number;
  tier: number; // 0 = none, 1..6 = voice_1..voice_6
  label: string;
}

export interface StageRewards {
  coins: number;
  rareGems: number;
  stars: number;
  bossBonusGems: number;
}
