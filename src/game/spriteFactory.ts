import templeBoardImgUrl from '../assets/images/temple_board_sanctuary_1795805666442.jpg';
import type { PlateKind, ScrewColor } from './types';

export const SCREW_PALETTE: Record<
  ScrewColor,
  { main: string; light: string; dark: string; rim: string; label: string }
> = {
  red: { main: '#e63946', light: '#ff8fa3', dark: '#800f2f', rim: '#ffb3c1', label: 'Ruby' },
  blue: { main: '#2563eb', light: '#7dd3fc', dark: '#1e3a8a', rim: '#bae6fd', label: 'Sapphire' },
  green: { main: '#10b981', light: '#6ee7b7', dark: '#065f46', rim: '#a7f3d0', label: 'Emerald' },
  yellow: { main: '#f59e0b', light: '#fde68a', dark: '#92400e', rim: '#fef3c7', label: 'Solar Gold' },
  purple: { main: '#9333ea', light: '#d8b4fe', dark: '#4c1d95', rim: '#f3e8ff', label: 'Amethyst' },
};

const EXTERNAL_PLATE_PATHS: Record<PlateKind, string> = {
  plate_glass_blue_bar: '/assets/01_plates_glass_wood_gold/plate_glass_blue_bar.png',
  plate_wood_square_frame: '/assets/01_plates_glass_wood_gold/plate_wood_square_frame.png',
  plate_ruby_triangle: '/assets/01_plates_glass_wood_gold/plate_ruby_triangle.png',
  plate_gold_L_bracket: '/assets/01_plates_glass_wood_gold/plate_gold_L_bracket.png',
  plate_emerald_ring: '/assets/01_plates_glass_wood_gold/plate_emerald_ring.png',
  plate_amethyst_hex: '/assets/01_plates_glass_wood_gold/plate_amethyst_hex.png',
};

export interface SpriteCache {
  ready: boolean;
  boardBaseImage: HTMLImageElement | null;
  externalPlates: Partial<Record<PlateKind, HTMLImageElement>>;
  bakedPlates: Record<PlateKind, HTMLCanvasElement>;
  bakedScrews: Record<ScrewColor, HTMLCanvasElement>;
  bakedIceFull: HTMLCanvasElement;
  bakedIceCracked: HTMLCanvasElement;
  externalBoards: Map<number, HTMLImageElement>;
}

function loadAndDecodeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => resolve(img))
          .catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
  });
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function bakePlateSprite(kind: PlateKind): HTMLCanvasElement {
  // Bake at 2x resolution for crisp 120Hz retina rendering
  const pad = 28;
  switch (kind) {
    case 'plate_glass_blue_bar': {
      const w = 352;
      const h = 104;
      const [c, ctx] = createCanvas(w + pad * 2, h + pad * 2);
      ctx.translate(pad, pad);

      // 3D depth edge extrusion
      ctx.save();
      roundRectPath(ctx, 0, 8, w, h, 26);
      ctx.fillStyle = 'rgba(12, 46, 98, 0.72)';
      ctx.fill();
      ctx.restore();

      // Main translucent sapphire crystal glass body
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
      grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.56)');
      grad.addColorStop(0.75, 'rgba(29, 78, 216, 0.64)');
      grad.addColorStop(1, 'rgba(147, 197, 253, 0.74)');

      roundRectPath(ctx, 0, 0, w, h, 26);
      ctx.fillStyle = grad;
      ctx.fill();

      // Specular glass caustic slash
      ctx.save();
      ctx.clip();
      const sheen = ctx.createLinearGradient(40, -20, 210, h + 20);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.44)');
      sheen.addColorStop(0.55, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);

      // Top glass rim highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 4;
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 22);
      ctx.stroke();
      ctx.restore();

      // Outer sapphire bevel border
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = 3;
      roundRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 25);
      ctx.stroke();

      return c;
    }

    case 'plate_wood_square_frame': {
      const size = 256;
      const thick = 56;
      const [c, ctx] = createCanvas(size + pad * 2, size + pad * 2);
      ctx.translate(pad, pad);

      // 3D beveled drop thickness
      ctx.save();
      ctx.beginPath();
      roundRectPath(ctx, 0, 10, size, size, 24);
      ctx.rect(thick, thick + 10, size - thick * 2, size - thick * 2);
      ctx.fillStyle = '#3b1e0b';
      ctx.fill('evenodd');
      ctx.restore();

      // Carved royal cedar wood base
      const woodGrad = ctx.createLinearGradient(0, 0, size, size);
      woodGrad.addColorStop(0, '#a46431');
      woodGrad.addColorStop(0.45, '#7c431c');
      woodGrad.addColorStop(1, '#582c10');

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(size - 24, 0);
      ctx.quadraticCurveTo(size, 0, size, 24);
      ctx.lineTo(size, size - 24);
      ctx.quadraticCurveTo(size, size, size - 24, size);
      ctx.lineTo(24, size);
      ctx.quadraticCurveTo(0, size, 0, size - 24);
      ctx.lineTo(0, 24);
      ctx.quadraticCurveTo(0, 0, 24, 0);
      ctx.closePath();
      // Cut hollow square
      ctx.moveTo(thick, thick);
      ctx.lineTo(thick, size - thick);
      ctx.lineTo(size - thick, size - thick);
      ctx.lineTo(size - thick, thick);
      ctx.closePath();
      ctx.fillStyle = woodGrad;
      ctx.fill('evenodd');
      ctx.clip('evenodd');

      // Subtle wood grain fibers
      ctx.strokeStyle = 'rgba(42, 18, 4, 0.28)';
      ctx.lineWidth = 2;
      for (let y = 6; y < size; y += 9) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.33, y + 3, size * 0.66, y - 3, size, y + 1);
        ctx.stroke();
      }
      ctx.restore();

      // Gold inlaid outer and inner borders
      ctx.strokeStyle = '#f6c967';
      ctx.lineWidth = 4;
      roundRectPath(ctx, 4, 4, size - 8, size - 8, 22);
      ctx.stroke();

      ctx.strokeStyle = '#d49a38';
      ctx.lineWidth = 3;
      ctx.strokeRect(thick, thick, size - thick * 2, size - thick * 2);

      // Corner brass studs
      [
        [16, 16],
        [size - 16, 16],
        [16, size - 16],
        [size - 16, size - 16],
      ].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fde68a';
        ctx.fill();
      });

      return c;
    }

    case 'plate_ruby_triangle': {
      const w = 292;
      const h = 256;
      const [c, ctx] = createCanvas(w + pad * 2, h + pad * 2);
      ctx.translate(pad, pad);

      const drawTri = (offsetY: number) => {
        ctx.beginPath();
        ctx.moveTo(w / 2, 10 + offsetY);
        ctx.lineTo(w - 14, h - 14 + offsetY);
        ctx.lineTo(14, h - 14 + offsetY);
        ctx.closePath();
      };

      // Extruded dark ruby shadow
      drawTri(9);
      ctx.fillStyle = 'rgba(92, 8, 26, 0.8)';
      ctx.fill();

      // Main translucent ruby crystal
      drawTri(0);
      const grad = ctx.createLinearGradient(w / 2, 10, w / 2, h);
      grad.addColorStop(0, 'rgba(251, 113, 133, 0.84)');
      grad.addColorStop(0.5, 'rgba(225, 29, 72, 0.72)');
      grad.addColorStop(1, 'rgba(136, 19, 55, 0.82)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Internal ruby facets
      ctx.save();
      drawTri(0);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(w / 2, 10);
      ctx.lineTo(w / 2, h * 0.62);
      ctx.lineTo(14, h - 14);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 228, 230, 0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w / 2, 10);
      ctx.lineTo(w - 14, h - 14);
      ctx.lineTo(w / 2, h * 0.62);
      ctx.closePath();
      ctx.fillStyle = 'rgba(88, 6, 28, 0.18)';
      ctx.fill();
      ctx.restore();

      // Gold & rose bevel rim
      drawTri(0);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(254, 205, 211, 0.92)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(245, 184, 65, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();

      return c;
    }

    case 'plate_gold_L_bracket': {
      const s = 284;
      const arm = 96;
      const [c, ctx] = createCanvas(s + pad * 2, s + pad * 2);
      ctx.translate(pad, pad);

      const drawL = (oy: number) => {
        ctx.beginPath();
        ctx.moveTo(18, 0 + oy);
        ctx.lineTo(arm - 12, 0 + oy);
        ctx.quadraticCurveTo(arm, 0 + oy, arm, 18 + oy);
        ctx.lineTo(arm, s - arm + oy);
        ctx.lineTo(s - 18, s - arm + oy);
        ctx.quadraticCurveTo(s, s - arm + oy, s, s - arm + 18 + oy);
        ctx.lineTo(s, s - 18 + oy);
        ctx.quadraticCurveTo(s, s + oy, s - 18, s + oy);
        ctx.lineTo(18, s + oy);
        ctx.quadraticCurveTo(0, s + oy, 0, s - 18 + oy);
        ctx.lineTo(0, 18 + oy);
        ctx.quadraticCurveTo(0, 0 + oy, 18, 0 + oy);
        ctx.closePath();
      };

      drawL(9);
      ctx.fillStyle = '#5c3808';
      ctx.fill();

      drawL(0);
      const goldGrad = ctx.createLinearGradient(0, 0, s, s);
      goldGrad.addColorStop(0, '#fef08a');
      goldGrad.addColorStop(0.28, '#eab308');
      goldGrad.addColorStop(0.55, '#ca8a04');
      goldGrad.addColorStop(0.8, '#fde047');
      goldGrad.addColorStop(1, '#a16207');
      ctx.fillStyle = goldGrad;
      ctx.fill();

      // Engraved Egyptian fret lines
      ctx.save();
      drawL(0);
      ctx.clip();
      ctx.strokeStyle = 'rgba(113, 63, 18, 0.42)';
      ctx.lineWidth = 3;
      for (let y = 26; y < s - 16; y += 26) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(arm - 14, y);
        ctx.stroke();
      }
      for (let x = arm + 16; x < s - 16; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, s - arm + 14);
        ctx.lineTo(x, s - 14);
        ctx.stroke();
      }
      ctx.restore();

      drawL(0);
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 4;
      ctx.stroke();

      return c;
    }

    case 'plate_emerald_ring': {
      const s = 264;
      const cx = s / 2;
      const cy = s / 2;
      const outerR = s * 0.48;
      const innerR = s * 0.25;
      const [c, ctx] = createCanvas(s + pad * 2, s + pad * 2);
      ctx.translate(pad, pad);

      // 3D edge extrusion
      ctx.beginPath();
      ctx.arc(cx, cy + 8, outerR, 0, Math.PI * 2);
      ctx.arc(cx, cy + 8, innerR, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.78)';
      ctx.fill();

      // Main translucent emerald crystal ring
      const grad = ctx.createRadialGradient(cx - 32, cy - 36, innerR * 0.7, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(110, 231, 183, 0.85)');
      grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.68)');
      grad.addColorStop(1, 'rgba(4, 120, 87, 0.82)');

      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
      ctx.fillStyle = grad;
      ctx.fill();

      // Rim specular arcs
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.95)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, innerR + 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.8)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Specular crescent highlight
      ctx.beginPath();
      ctx.arc(cx, cy, (outerR + innerR) / 2, -Math.PI * 0.82, -Math.PI * 0.22);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.stroke();

      return c;
    }

    case 'plate_amethyst_hex': {
      const w = 272;
      const h = 244;
      const cx = w / 2;
      const cy = h / 2;
      const r = 118;
      const [c, ctx] = createCanvas(w + pad * 2, h + pad * 2);
      ctx.translate(pad, pad);

      const drawHex = (oy: number) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const vx = cx + Math.cos(a) * r;
          const vy = cy + oy + Math.sin(a) * r * 0.92;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      };

      drawHex(9);
      ctx.fillStyle = 'rgba(59, 7, 100, 0.82)';
      ctx.fill();

      drawHex(0);
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(216, 180, 254, 0.82)');
      grad.addColorStop(0.45, 'rgba(147, 51, 234, 0.7)');
      grad.addColorStop(1, 'rgba(88, 28, 135, 0.84)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Internal hexagonal prism facets
      ctx.save();
      drawHex(0);
      ctx.clip();
      for (let i = 0; i < 6; i++) {
        const a1 = (i * Math.PI) / 3;
        const a2 = ((i + 1) * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r * 0.92);
        ctx.lineTo(cx + Math.cos(a2) * r, cy + Math.sin(a2) * r * 0.92);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(20,0,40,0.12)';
        ctx.fill();
      }
      ctx.restore();

      drawHex(0);
      ctx.strokeStyle = 'rgba(243, 232, 255, 0.92)';
      ctx.lineWidth = 4;
      ctx.stroke();

      return c;
    }
  }
}

function bakeScrewSprite(color: ScrewColor): HTMLCanvasElement {
  const size = 64;
  const cx = size / 2;
  const cy = size / 2;
  const r = 24;
  const pal = SCREW_PALETTE[color];
  const [c, ctx] = createCanvas(size, size);

  // Soft shadow ring
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();

  // Metallic jewel head dome
  const grad = ctx.createRadialGradient(cx - 8, cy - 8, 3, cx, cy, r);
  grad.addColorStop(0, pal.light);
  grad.addColorStop(0.55, pal.main);
  grad.addColorStop(1, pal.dark);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Beveled gold-tinted rim
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = pal.rim;
  ctx.stroke();

  // Recessed Phillips cross slot
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(20, 8, 4, 0.72)';
  roundRectPath(ctx, -12, -3.4, 24, 6.8, 3);
  ctx.fill();
  roundRectPath(ctx, -3.4, -12, 6.8, 24, 3);
  ctx.fill();

  // Inner metallic slot glint
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-10, -2, 20, 4);
  ctx.restore();

  // Top-left specular pearl
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy - 9, 5, 3, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.fill();

  return c;
}

function bakeIceOverlay(cracked: boolean): HTMLCanvasElement {
  const size = 76;
  const cx = size / 2;
  const cy = size / 2;
  const [c, ctx] = createCanvas(size, size);

  // Jagged crystalline ice polygon
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rad = i % 2 === 0 ? 31 : 25;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 32);
  grad.addColorStop(0, cracked ? 'rgba(224, 242, 254, 0.55)' : 'rgba(224, 242, 254, 0.85)');
  grad.addColorStop(0.6, cracked ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.68)');
  grad.addColorStop(1, 'rgba(14, 116, 144, 0.72)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (cracked) {
    // Deep fracture lines indicating 1 hit left
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 12);
    ctx.lineTo(cx - 2, cy + 2);
    ctx.lineTo(cx + 15, cy - 6);
    ctx.moveTo(cx - 2, cy + 2);
    ctx.lineTo(cx + 6, cy + 18);
    ctx.stroke();
  } else {
    // Frost star glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 10);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.moveTo(cx + 10, cy - 10);
    ctx.lineTo(cx - 10, cy + 10);
    ctx.stroke();
  }

  return c;
}

let singletonCache: SpriteCache | null = null;

export async function loadSpriteCache(): Promise<SpriteCache> {
  if (singletonCache) return singletonCache;

  const bakedPlates: Record<PlateKind, HTMLCanvasElement> = {
    plate_glass_blue_bar: bakePlateSprite('plate_glass_blue_bar'),
    plate_wood_square_frame: bakePlateSprite('plate_wood_square_frame'),
    plate_ruby_triangle: bakePlateSprite('plate_ruby_triangle'),
    plate_gold_L_bracket: bakePlateSprite('plate_gold_L_bracket'),
    plate_emerald_ring: bakePlateSprite('plate_emerald_ring'),
    plate_amethyst_hex: bakePlateSprite('plate_amethyst_hex'),
  };

  const bakedScrews: Record<ScrewColor, HTMLCanvasElement> = {
    red: bakeScrewSprite('red'),
    blue: bakeScrewSprite('blue'),
    green: bakeScrewSprite('green'),
    yellow: bakeScrewSprite('yellow'),
    purple: bakeScrewSprite('purple'),
  };

  const boardBaseImage = await loadAndDecodeImage(templeBoardImgUrl);

  const cache: SpriteCache = {
    ready: true,
    boardBaseImage,
    externalPlates: {},
    bakedPlates,
    bakedScrews,
    bakedIceFull: bakeIceOverlay(false),
    bakedIceCracked: bakeIceOverlay(true),
    externalBoards: new Map(),
  };

  // Opportunistically check if user extracted royal_lock_jam_ultimate_pack.zip into /public/assets/
  fetch(EXTERNAL_PLATE_PATHS.plate_glass_blue_bar, { method: 'HEAD' })
    .then(async (res) => {
      if (!res.ok) return;
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('image')) return;
      await Promise.all(
        (Object.keys(EXTERNAL_PLATE_PATHS) as PlateKind[]).map(async (kind) => {
          const img = await loadAndDecodeImage(EXTERNAL_PLATE_PATHS[kind]);
          if (img) cache.externalPlates[kind] = img;
        })
      );
    })
    .catch(() => {
      // Seamlessly use our high-DPI baked 3D sprites
    });

  singletonCache = cache;
  return cache;
}
