import { mulberry32, shuffleDeterministic } from './rng';
import type {
  LevelDefinition,
  LocalScrewOffset,
  PlateKind,
  PlateSpec,
  ScrewColor,
  TempleBoardTheme,
} from './types';

export const BOARD_LOGICAL_WIDTH = 400;
export const BOARD_LOGICAL_HEIGHT = 410;

export const ALL_SCREW_COLORS: ScrewColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
];

export const ALL_PLATE_KINDS: PlateKind[] = [
  'plate_glass_blue_bar',
  'plate_wood_square_frame',
  'plate_ruby_triangle',
  'plate_gold_L_bracket',
  'plate_emerald_ring',
  'plate_amethyst_hex',
];

export const TEMPLE_BOARD_THEMES: TempleBoardTheme[] = [
  { id: 1, name: 'Luxor Sandstone', arabicName: 'معبد الأقصر', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_01.webp', tintRgba: 'rgba(18, 12, 8, 0.14)', accentHex: '#f5b841', borderHex: '#c88a28' },
  { id: 2, name: 'Lapis Sanctuary', arabicName: 'محراب اللازورد', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_02.webp', tintRgba: 'rgba(16, 36, 92, 0.28)', accentHex: '#5ca9ff', borderHex: '#2f65c4' },
  { id: 3, name: 'Emerald Oasis', arabicName: 'واحة الزمرد', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_03.webp', tintRgba: 'rgba(10, 62, 46, 0.28)', accentHex: '#34d399', borderHex: '#158f65' },
  { id: 4, name: 'Ruby Altar', arabicName: 'مذبح الياقوت', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_04.webp', tintRgba: 'rgba(84, 16, 26, 0.28)', accentHex: '#f87171', borderHex: '#b8283c' },
  { id: 5, name: 'Amethyst Crypt', arabicName: 'سرداب الجمشت', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_05.webp', tintRgba: 'rgba(54, 18, 86, 0.30)', accentHex: '#c084fc', borderHex: '#7e3ac9' },
  { id: 6, name: 'Karnak Pillars', arabicName: 'أعمدة الكرنك', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_06.webp', tintRgba: 'rgba(92, 56, 12, 0.24)', accentHex: '#fbbf24', borderHex: '#b47419' },
  { id: 7, name: 'Nile Turquoise', arabicName: 'فيروز النيل', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_07.webp', tintRgba: 'rgba(12, 68, 82, 0.30)', accentHex: '#22d3ee', borderHex: '#0e8ea3' },
  { id: 8, name: 'Solar Obelisk', arabicName: 'مسلة الشمس', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_08.webp', tintRgba: 'rgba(108, 66, 8, 0.26)', accentHex: '#facc15', borderHex: '#ca8a04' },
  { id: 9, name: 'Obsidian Hall', arabicName: 'قاعة السبج', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_09.webp', tintRgba: 'rgba(10, 12, 22, 0.38)', accentHex: '#94a3b8', borderHex: '#64748b' },
  { id: 10, name: 'Cleopatra Court', arabicName: 'بلاط كليوباترا', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_10.webp', tintRgba: 'rgba(72, 24, 58, 0.26)', accentHex: '#f472b6', borderHex: '#be185d' },
  { id: 11, name: 'Scorpion Vault', arabicName: 'قبو العقرب', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_11.webp', tintRgba: 'rgba(96, 30, 12, 0.30)', accentHex: '#fb923c', borderHex: '#c2410c' },
  { id: 12, name: 'Frost Papyrus', arabicName: 'بردية الصقيع', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_12.webp', tintRgba: 'rgba(18, 56, 98, 0.32)', accentHex: '#7dd3fc', borderHex: '#0284c7' },
  { id: 13, name: 'Scarab Chamber', arabicName: 'غرفة الجعران', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_13.webp', tintRgba: 'rgba(24, 68, 34, 0.28)', accentHex: '#4ade80', borderHex: '#15803d' },
  { id: 14, name: 'Golden Sphinx', arabicName: 'أبو الهول الذهبي', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_14.webp', tintRgba: 'rgba(88, 64, 18, 0.24)', accentHex: '#fcd34d', borderHex: '#d97706' },
  { id: 15, name: 'Twilight Pyramid', arabicName: 'هرم الشفق', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_15.webp', tintRgba: 'rgba(42, 20, 74, 0.32)', accentHex: '#a78bfa', borderHex: '#6d28d9' },
  { id: 16, name: 'Abydos Shrine', arabicName: 'ضريح أبيدوس', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_16.webp', tintRgba: 'rgba(68, 22, 30, 0.30)', accentHex: '#fda4af', borderHex: '#be123c' },
  { id: 17, name: 'Azure Catacomb', arabicName: 'سرداب السماوي', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_17.webp', tintRgba: 'rgba(14, 48, 76, 0.32)', accentHex: '#38bdf8', borderHex: '#0369a1' },
  { id: 18, name: 'Jade Citadel', arabicName: 'قلعة اليشم', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_18.webp', tintRgba: 'rgba(14, 72, 58, 0.30)', accentHex: '#2dd4bf', borderHex: '#0f766e' },
  { id: 19, name: 'Pharaoh Treasury', arabicName: 'خزينة الفرعون', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_19.webp', tintRgba: 'rgba(104, 74, 12, 0.24)', accentHex: '#fde047', borderHex: '#a16207' },
  { id: 20, name: 'Anubis Sanctum', arabicName: 'قدس أنوبيس', assetPath: '/assets/05_world_map/temple_boards_20/temple_board_20.webp', tintRgba: 'rgba(38, 12, 54, 0.38)', accentHex: '#e879f9', borderHex: '#a21caf' },
];

export function getTempleBoardTheme(levelId: number): TempleBoardTheme {
  const safeId = Math.max(1, Math.floor(levelId));
  return TEMPLE_BOARD_THEMES[(safeId - 1) % TEMPLE_BOARD_THEMES.length];
}

interface PlateTemplate {
  width: number;
  height: number;
  screwAnchors: Array<{ x: number; y: number }>;
}

const PLATE_TEMPLATES: Record<PlateKind, PlateTemplate> = {
  plate_glass_blue_bar: {
    width: 176,
    height: 52,
    screwAnchors: [
      { x: -60, y: 0 },
      { x: 0, y: 0 },
      { x: 60, y: 0 },
    ],
  },
  plate_wood_square_frame: {
    width: 128,
    height: 128,
    screwAnchors: [
      { x: -42, y: -42 },
      { x: 42, y: -42 },
      { x: -42, y: 42 },
      { x: 42, y: 42 },
    ],
  },
  plate_ruby_triangle: {
    width: 146,
    height: 128,
    screwAnchors: [
      { x: 0, y: -26 },
      { x: -34, y: 28 },
      { x: 34, y: 28 },
    ],
  },
  plate_gold_L_bracket: {
    width: 142,
    height: 142,
    screwAnchors: [
      { x: -42, y: -40 },
      { x: -42, y: 42 },
      { x: 38, y: 42 },
    ],
  },
  plate_emerald_ring: {
    width: 132,
    height: 132,
    screwAnchors: [
      { x: 0, y: -44 },
      { x: 44, y: 0 },
      { x: 0, y: 44 },
      { x: -44, y: 0 },
    ],
  },
  plate_amethyst_hex: {
    width: 136,
    height: 122,
    screwAnchors: [
      { x: -30, y: -20 },
      { x: 30, y: -20 },
      { x: 0, y: 28 },
    ],
  },
};

const ONBOARDING_TIPS: Record<number, { title: string; arabicTitle: string; body: string }> = {
  1: {
    title: "Cleopatra's Royal Welcome",
    arabicTitle: 'مرحباً بك في القصر الملكي',
    body: 'Tap colored screws matching the top Chests! Plates with 1 screw swing freely, and drop cleanly at 0 screws.',
  },
  2: {
    title: 'Buffer Hole Strategy',
    arabicTitle: 'استخدم الخانات الاحتياطية',
    body: 'Unneeded screws wait safely in the 5 Buffer Holes and auto-fly into new Chests as soon as they slide in.',
  },
  3: {
    title: 'Layered Plates',
    arabicTitle: 'الألواح المتداخلة',
    body: 'Remove top glass and gold plates first to uncover screws hidden underneath.',
  },
  4: {
    title: 'Rapid Unscrew Streak',
    arabicTitle: 'سلسلة الفك السريع',
    body: 'Unscrew rapidly within 10 seconds to build streaks from SWEET! all the way to LEGENDARY!',
  },
  5: {
    title: 'Rare Gem Boosters',
    arabicTitle: 'معززات الجواهر النادرة',
    body: 'Use Hammer Smash, Scarab Magnet, Shuffle, or Extra Hole whenever a puzzle gets tight.',
  },
};

/**
 * Pure geometric occlusion check: returns true if a screw at world (sx, sy)
 * on `screwLayer` is physically covered by any solid region of an upper plate.
 */
export function isPointInsidePlate(
  px: number,
  py: number,
  plate: { kind: PlateKind; x: number; y: number; width: number; height: number; angle: number }
): boolean {
  const dx = px - plate.x;
  const dy = py - plate.y;
  const cos = Math.cos(-plate.angle);
  const sin = Math.sin(-plate.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;

  const hw = plate.width * 0.48;
  const hh = plate.height * 0.48;

  switch (plate.kind) {
    case 'plate_glass_blue_bar':
      return Math.abs(lx) <= hw && Math.abs(ly) <= hh;
    case 'plate_wood_square_frame': {
      const inOuter = Math.abs(lx) <= hw && Math.abs(ly) <= hh;
      const inHole = Math.abs(lx) <= hw * 0.46 && Math.abs(ly) <= hh * 0.46;
      return inOuter && !inHole;
    }
    case 'plate_ruby_triangle': {
      // Triangle pointing up
      const ny = (ly + hh) / (2 * hh); // 0 at top, 1 at bottom
      if (ny < 0 || ny > 1) return false;
      return Math.abs(lx) <= hw * ny * 1.05;
    }
    case 'plate_gold_L_bracket': {
      const inVert = lx >= -hw && lx <= -hw + plate.width * 0.36 && Math.abs(ly) <= hh;
      const inHoriz = ly >= hh - plate.height * 0.36 && ly <= hh && Math.abs(lx) <= hw;
      return inVert || inHoriz;
    }
    case 'plate_emerald_ring': {
      const dist = Math.hypot(lx, ly);
      const outerR = Math.min(hw, hh);
      return dist <= outerR && dist >= outerR * 0.46;
    }
    case 'plate_amethyst_hex': {
      const r = Math.min(hw, hh);
      const ax = Math.abs(lx);
      const ay = Math.abs(ly);
      return ay <= r * 0.92 && ax + ay * 0.58 <= r * 1.04;
    }
  }
}

/**
 * Generates an infinite deterministic Royal Lock Jam level using mulberry32(levelId).
 * - Stages 1–10: Easy welcoming onboarding (9–15 screws, 3–5 plates, 2–3 layers, 0 ice)
 * - Stages 11+: Sharp tactical spike (21–42 screws, 7–14 plates, 4–5 layers, 5 colors, buried dependencies, ice-locked screws)
 * - Every 50th stage: Boss King Anubis encounter!
 */
export function generateLevel(levelId: number): LevelDefinition {
  const safeId = Math.max(1, Math.floor(levelId));
  const rng = mulberry32(safeId * 7919 + 1337);
  const isOnboarding = safeId <= 10;
  const isHardSpike = safeId >= 11;
  const isBoss = safeId % 50 === 0;
  const boardTheme = getTempleBoardTheme(safeId);

  let plateCount: number;
  let layerCount: number;
  let targetScrews: number;
  let colorCount: number;

  if (isOnboarding) {
    // Stages 1-10: 9-15 screws (multiples of 3), 3-5 plates, 2-3 layers
    const progress = (safeId - 1) / 9; // 0..1
    plateCount = Math.min(5, Math.max(3, 3 + Math.floor(progress * 2.6)));
    layerCount = safeId <= 4 ? 2 : 3;
    const triplets = Math.min(5, Math.max(3, 3 + Math.floor(progress * 2.5))); // 3..5 => 9..15 screws
    targetScrews = triplets * 3;
    colorCount = safeId <= 3 ? 3 : 4;
  } else {
    // Stages 11+: Sharp difficulty spike!
    // 21-42 screws (7-14 triplets), 7-14 plates, 4-5 layers, 5 colors
    const spikeTier = safeId - 11; // 0, 1, 2...
    const cycleWave = (spikeTier % 10) / 9; // oscillating tension + gradual climb
    const basePlates = 7 + Math.floor((Math.min(spikeTier, 40) / 40) * 5 + cycleWave * 2.4);
    plateCount = isBoss ? 14 : Math.min(14, Math.max(7, basePlates));
    layerCount = isBoss ? 5 : (safeId % 2 === 1 ? 4 : 5);
    const minTriplets = 7; // 21 screws
    const maxTriplets = 14; // 42 screws
    const rawTriplets = Math.round(
      minTriplets +
        Math.min(1, spikeTier / 35) * 4 +
        cycleWave * 3
    );
    const triplets = isBoss
      ? 14
      : Math.min(maxTriplets, Math.max(minTriplets, rawTriplets));
    targetScrews = triplets * 3;
    colorCount = 5;
  }

  const activeColors = ALL_SCREW_COLORS.slice(0, colorCount);

  // Allocate screw counts across plates so totalScrews === targetScrews and every plate has 2..4 screws
  const screwCountsPerPlate: number[] = new Array(plateCount).fill(2);
  let remaining = targetScrews - plateCount * 2;
  // If targetScrews < plateCount * 2 (never happens with our ranges, but guard anyway)
  while (remaining < 0 && plateCount > 3) {
    screwCountsPerPlate.pop();
    plateCount--;
    remaining = targetScrews - plateCount * 2;
  }
  let guard = 0;
  while (remaining > 0 && guard < 200) {
    const idx = Math.floor(rng() * plateCount);
    if (screwCountsPerPlate[idx] < 4) {
      screwCountsPerPlate[idx]++;
      remaining--;
    }
    guard++;
  }
  // If still remaining (e.g. 42 screws on 10 plates), top up plates with extra plate
  while (remaining > 0) {
    const add = Math.min(3, remaining);
    screwCountsPerPlate.push(Math.max(2, add));
    plateCount++;
    remaining -= Math.max(2, add);
  }

  // Recompute exact total multiple of 3
  let exactTotal = screwCountsPerPlate.reduce((a, b) => a + b, 0);
  while (exactTotal % 3 !== 0) {
    const idx = screwCountsPerPlate.findIndex((c) => c < 4);
    if (idx >= 0) {
      screwCountsPerPlate[idx]++;
      exactTotal++;
    } else {
      screwCountsPerPlate[0]--;
      exactTotal--;
    }
  }

  // Build exact color pool in clean triplets so every chest can ALWAYS be completed (3 of each)
  const tripletCount = exactTotal / 3;
  const tripletColors: ScrewColor[] = [];
  for (let i = 0; i < tripletCount; i++) {
    tripletColors.push(activeColors[i % activeColors.length]);
  }
  const shuffledTriplets = shuffleDeterministic(tripletColors, rng);

  // Build flat screw color list
  const colorPool: ScrewColor[] = [];
  for (const c of shuffledTriplets) {
    colorPool.push(c, c, c);
  }
  const shuffledScrewColors = shuffleDeterministic(colorPool, rng);

  // Place plates across layers 0..(layerCount-1) with intentional central overlap on Stage 11+
  const plates: PlateSpec[] = [];
  let colorCursor = 0;

  // Compute ice-locked screw budget for Stage 11+ (3 to 8 ice screws, more on boss)
  let iceBudget = isHardSpike
    ? Math.min(isBoss ? 9 : 7, 2 + Math.floor((safeId - 11) / 3) + (isBoss ? 3 : 0))
    : 0;

  const centerX = BOARD_LOGICAL_WIDTH / 2;
  const centerY = BOARD_LOGICAL_HEIGHT / 2;

  for (let i = 0; i < plateCount; i++) {
    const layer = Math.min(layerCount - 1, Math.floor((i / plateCount) * layerCount));
    const kind = ALL_PLATE_KINDS[(safeId + i * 2 + Math.floor(rng() * 3)) % ALL_PLATE_KINDS.length];
    const template = PLATE_TEMPLATES[kind];
    const scale = isOnboarding ? 1.0 : 0.88 + rng() * 0.14;
    const width = Math.round(template.width * scale);
    const height = Math.round(template.height * scale);

    // Spread plates gracefully across the carved temple table while maintaining overlap in hard stages
    const spreadX = isOnboarding ? 105 : 92;
    const spreadY = isOnboarding ? 108 : 98;
    const ringAngle = (i / plateCount) * Math.PI * 2 + layer * 0.85 + rng() * 0.45;
    const radiusFactor = isOnboarding
      ? 0.45 + (i % 2) * 0.42
      : 0.22 + ((i + layer) % 3) * 0.34;

    const px = Math.max(
      92,
      Math.min(BOARD_LOGICAL_WIDTH - 92, centerX + Math.cos(ringAngle) * spreadX * radiusFactor)
    );
    const py = Math.max(
      92,
      Math.min(BOARD_LOGICAL_HEIGHT - 92, centerY + Math.sin(ringAngle) * spreadY * radiusFactor)
    );

    const angleOptions = isOnboarding
      ? [0, Math.PI / 6, -Math.PI / 6, Math.PI / 2]
      : [0, Math.PI / 8, -Math.PI / 8, Math.PI / 4, -Math.PI / 4, Math.PI / 2];
    const angle = angleOptions[Math.floor(rng() * angleOptions.length)];

    const desiredScrews = screwCountsPerPlate[i];
    const anchors = [...template.screwAnchors];
    // If a template has 3 anchors and we need 4, add a balanced center anchor
    if (desiredScrews > anchors.length) {
      anchors.push({ x: 0, y: 0 });
    }
    const chosenAnchors = anchors.slice(0, desiredScrews);

    const screws: LocalScrewOffset[] = chosenAnchors.map((a, sIdx) => {
      const color = shuffledScrewColors[colorCursor++] ?? activeColors[0];
      // Place ice locks preferentially on upper/middle layers in Stage 11+
      let iceLevel = 0;
      if (iceBudget > 0 && layer >= 1 && (rng() < 0.34 || i >= plateCount - 3)) {
        iceLevel = 2;
        iceBudget--;
      }
      return {
        id: `L${safeId}_P${i}_S${sIdx}`,
        localX: Math.round(a.x * scale),
        localY: Math.round(a.y * scale),
        color,
        iceLevel,
      };
    });

    plates.push({
      id: `L${safeId}_P${i}`,
      kind,
      layer,
      x: Math.round(px),
      y: Math.round(py),
      width,
      height,
      angle,
      screws,
    });
  }

  // Ensure at least 2 ice-locked screws exist on every Stage 11+
  if (isHardSpike) {
    let existingIce = plates.reduce(
      (sum, p) => sum + p.screws.filter((s) => s.iceLevel > 0).length,
      0
    );
    for (let pi = plates.length - 1; pi >= 0 && existingIce < 2; pi--) {
      for (const s of plates[pi].screws) {
        if (s.iceLevel === 0) {
          s.iceLevel = 2;
          existingIce++;
          break;
        }
      }
    }
  }

  // Order the Chest Queue!
  // - Onboarding (1..10): prioritize colors present on top layers first so player flows smoothly!
  // - Hard Spike (11+): intentionally create BURIED DEPENDENCIES by scheduling colors that appear
  //   on deeper layers (layer 0..1) into early chests, forcing tactical plate clearing & buffer use!
  const colorDepthScore = new Map<ScrewColor, number>();
  for (const c of activeColors) colorDepthScore.set(c, 0);
  for (const p of plates) {
    for (const s of p.screws) {
      const prev = colorDepthScore.get(s.color) ?? 0;
      colorDepthScore.set(s.color, prev + (isHardSpike ? layerCount - p.layer : p.layer + 1));
    }
  }

  const sortedByDepth = [...shuffledTriplets].sort((a, b) => {
    const scoreA = (colorDepthScore.get(a) ?? 0) + (rng() - 0.5) * 1.5;
    const scoreB = (colorDepthScore.get(b) ?? 0) + (rng() - 0.5) * 1.5;
    return scoreB - scoreA;
  });

  // Interleave colors so the 3 active chests stay diverse whenever other colors remain
  const chestQueue: ScrewColor[] = [];
  const pool = [...sortedByDepth];
  while (pool.length > 0) {
    const recent = chestQueue.slice(-2);
    const pickIdx = pool.findIndex((c) => !recent.includes(c));
    const idx = pickIdx >= 0 ? pickIdx : 0;
    chestQueue.push(pool.splice(idx, 1)[0]);
  }

  const tutorialTip = isOnboarding
    ? ONBOARDING_TIPS[safeId] ?? {
        title: `Temple Trial ${safeId}`,
        arabicTitle: `اختبار المعبد ${safeId}`,
        body: 'Clear all overlapping 3D plates and fill every royal chest to advance toward Stage 11!',
      }
    : undefined;

  return {
    levelId: safeId,
    isOnboarding,
    isHardSpike,
    isBoss,
    bossMaxHp: isBoss ? chestQueue.length * 100 : 0,
    boardTheme,
    layerCount,
    colorCount,
    totalScrews: exactTotal,
    plates,
    chestQueue,
    tutorialTip,
  };
}
