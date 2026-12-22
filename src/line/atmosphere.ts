// Atmosphere (BUILD_BRIEF.md §4): pale cut paper scenery behind the line, moving at half
// speed (parallax), changing by era. Scenery, not copy, so it lives here with the
// prototype's positions rather than in content.
import type { Sim } from './physics.ts';
import type { Palette } from './colors.ts';
import { box, limb } from './draw/kit.ts';

export const ATMOS = {
  WIDTH: 1.2,
  ALPHA: 0.11,
  PARALLAX: 0.5,
  /** Skip pieces this far outside the viewport (they're wide). */
  CULL: 400,
  /** Cut paper: how strongly the ink tints the closed shapes' paper, and the sun's accent. */
  SHEET: 0.15,
  /** Buildings and towers are cut from a darker sheet. */
  BLOCK_SHEET: 0.24,
  SUN_SHEET: 0.7,
  /** Landmarks (Suzzallo, the Space Needle, Bitexco): pale as the hills, with their nearer
   *  parts a shade darker, and torn more finely, since they're detailed. */
  LANDMARK: { SHEET: 0.15, EDGE: 0.21, TEAR: 0.4 },
  /** Layered paper: a far ridge behind everything, slower and paler, and a near row of low
   *  mounds in front of the scenery, faster and darker, so the page has three depths. */
  FAR: { PARALLAX: 0.25, SHEET: 0.08, H: 58, STEP: 36 },
  NEAR: { PARALLAX: 0.75, SHEET: 0.3 },
} as const;

/** The far ridge's height (above the line) at world-far position x: slow rolling hills. */
const ridge = (x: number) => ATMOS.FAR.H * (0.62 + 0.24 * Math.sin(x / 210 + 1.3) + 0.14 * Math.sin(x / 83 + 4.1));

/** The near row: low mounds every few hundred px, deterministic. */
const MOUNDS: { x: number; w: number; h: number }[] = [];
for (let x = 200, i = 0; x < 6400; i++) {
  const r = (n: number) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  const f = (n: number) => Math.abs(r(n));
  const w = 140 + f(1) * 160;
  MOUNDS.push({ x: x + w / 2, w, h: 10 + f(2) * 14 });
  x += w + 120 + f(3) * 260;
}

/** Where a piece at world x lands on screen in a layer with parallax k. */
const onScreen = (x: number, camX: number, W: number, k: number) => (x - camX - W / 2) * k + W / 2;

/** The far ridge, one torn sheet across the view. */
export function drawFar(
  ctx: CanvasRenderingContext2D, sim: Sim, C: Palette, W: number, by: number,
  sheet: (col: string, k: number) => void,
): void {
  const { PARALLAX: k, STEP } = ATMOS.FAR;
  const y = by - 1;
  // World-far positions covering the screen, snapped to the step so the outline doesn't swim.
  const x0 = Math.floor(((-STEP - W / 2) / k + sim.camX + W / 2) / STEP) * STEP;
  const x1 = (W + STEP - W / 2) / k + sim.camX + W / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(onScreen(x0, sim.camX, W, k), y);
  for (let x = x0; x <= x1 + STEP; x += STEP) ctx.lineTo(onScreen(x, sim.camX, W, k), y - ridge(x));
  ctx.lineTo(onScreen(x1 + STEP, sim.camX, W, k), y);
  ctx.closePath();
  sheet(C.ink, ATMOS.FAR.SHEET);
  ctx.restore();
}

/** The near row of low mounds, in front of the scenery and behind the line. */
export function drawNear(
  ctx: CanvasRenderingContext2D, sim: Sim, C: Palette, W: number, by: number,
  sheet: (col: string, k: number) => void,
): void {
  const k = ATMOS.NEAR.PARALLAX;
  const y = by - 1;
  ctx.save();
  for (const m of MOUNDS) {
    const x = onScreen(m.x, sim.camX, W, k);
    if (x + m.w / 2 < 0 || x - m.w / 2 > W) continue;
    ctx.beginPath();
    ctx.moveTo(x - m.w / 2, y);
    ctx.quadraticCurveTo(x - m.w / 4, y - m.h * 1.6, x, y - m.h);
    ctx.quadraticCurveTo(x + m.w / 4, y - m.h * 0.5, x + m.w / 2, y);
    ctx.closePath();
    sheet(C.ink, ATMOS.NEAR.SHEET);
  }
  ctx.restore();
}

/** Shapes cut from paper (filled inside their outline). */
const FILLED = new Set(['hills', 'block', 'tower', 'rainier', 'karst', 'tree', 'cloud', 'sun']);

type Piece =
  | { k: 'hills'; x: number; w: number; h: number }
  | { k: 'block'; x: number; hs: number[] }
  | { k: 'cloud'; x: number; y: number }
  | { k: 'needle'; x: number }
  | { k: 'bitexco'; x: number }
  | { k: 'suzzallo'; x: number }
  | { k: 'rainier'; x: number }
  | { k: 'tree'; x: number; s: number }
  | { k: 'tower'; x: number }
  | { k: 'waves'; x: number; w: number }
  | { k: 'karst'; x: number; s?: number }
  | { k: 'sun'; x: number };

export const SCENERY: Piece[] = [
  // present: soft hills, a low office campus, and Mount Rainier behind Family
  { k: 'hills', x: 420, w: 520, h: 34 }, { k: 'block', x: 760, hs: [38, 54, 30] }, { k: 'cloud', x: 980, y: 200 }, { k: 'hills', x: 1120, w: 360, h: 22 }, { k: 'rainier', x: 1580 },
  // the tech career years: a city skyline with the Space Needle
  { k: 'cloud', x: 1700, y: 230 }, { k: 'block', x: 1950, hs: [60, 92, 74, 48] }, { k: 'needle', x: 2350 }, { k: 'block', x: 2650, hs: [84, 120, 66, 98, 52] }, { k: 'cloud', x: 3000, y: 190 }, { k: 'block', x: 3250, hs: [44, 70, 36] },
  // university years: trees, campus towers, and UW's Suzzallo Library between the two UW stops
  { k: 'tree', x: 3600, s: 1 }, { k: 'tower', x: 3760 }, { k: 'tree', x: 3900, s: 0.8 }, { k: 'suzzallo', x: 4190 }, { k: 'tree', x: 4420, s: 1.1 }, { k: 'tower', x: 4600 }, { k: 'tree', x: 4760, s: 0.9 },
  // crossing the ocean, then home: Saigon's skyline (Bitexco Financial Tower) and a karst further out
  { k: 'waves', x: 5000, w: 420 }, { k: 'cloud', x: 5100, y: 220 }, { k: 'block', x: 5250, hs: [30, 46] }, { k: 'bitexco', x: 5330 }, { k: 'block', x: 5410, hs: [40, 26, 52] }, { k: 'karst', x: 5560, s: 0.6 },
  // after the timeline: an open horizon and a rising sun
  { k: 'sun', x: 5800 },
];

type Pt = [number, number];

/** The point on a cubic Bezier (4 control points) whose y is closest to h. */
function atHeight(c: Pt[], h: number): Pt {
  let best: Pt = c[0];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = 1 - t;
    const p: Pt = [0, 1].map((k) => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]) as Pt;
    if (Math.abs(p[1] - h) < Math.abs(best[1] - h)) best = p;
  }
  return best;
}

type Sheet = (col: string, k: number, raise?: number, rough?: number) => void;
type Landmark = 'needle' | 'bitexco' | 'suzzallo';
const isLandmark = (k: Piece['k']): k is Landmark => k === 'needle' || k === 'bitexco' || k === 'suzzallo';

/** A landmark standing at (x, y), laid down in two or three pieces of paper. */
function drawLandmark(ctx: CanvasRenderingContext2D, k: Landmark, x: number, y: number, ink: string, sheet: Sheet): void {
  const { SHEET, EDGE, TEAR } = ATMOS.LANDMARK;
  const lay = (tone: number) => sheet(ink, tone, 0, TEAR);
  /** Adds outlines ([x, y, x, y, …] from the landmark's foot) to the path. */
  const add = (...shapes: number[][]) => {
    for (const q of shapes) {
      for (let i = 0; i < q.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](x + q[i], y + q[i + 1]);
      ctx.closePath();
    }
  };
  ctx.beginPath();
  if (k === 'needle') {
    // legs pinching in at the waist and out again under the saucer, a core between them
    add(limb(0, 0, 0, -120, 2.4), ...[-1, 1].flatMap((s) => [limb(s * 10, 0, s * 3, -78, 4.5, 3), limb(s * 3, -78, s * 6, -121, 3)]));
    lay(SHEET);
    ctx.beginPath();
    add(limb(0, -130, 0, -162, 2.6, 1.2), [-13, -126, -6, -134, 6, -134, 13, -126]);
    ctx.moveTo(x + 24, y - 125);
    ctx.ellipse(x, y - 125, 24, 4.6, 0, 0, Math.PI * 2);
    lay(EDGE);
  } else if (k === 'bitexco') {
    // Tapered "lotus bud": straight-ish left face, right face bulging then leaning in to a
    // slanted crown with a needle; a helipad deck cantilevered off the right side.
    const top = y - 150;
    add(limb(6, -148, 7, -166, 2.4, 1.2), limb(12, -96, 24, -101, 3));
    ctx.moveTo(x - 15, y);
    ctx.bezierCurveTo(x - 15, y - 60, x - 12, y - 120, x - 6, top + 6);
    ctx.lineTo(x + 6, top);
    ctx.bezierCurveTo(x + 18, y - 110, x + 20, y - 50, x + 15, y);
    ctx.closePath();
    lay(SHEET);
    // the right face, a shade darker, and the helipad
    ctx.beginPath();
    ctx.moveTo(x - 1, y);
    ctx.bezierCurveTo(x - 1, y - 60, x + 1, y - 120, x, top + 3);
    ctx.lineTo(x + 6, top);
    ctx.bezierCurveTo(x + 18, y - 110, x + 20, y - 50, x + 15, y);
    ctx.closePath();
    ctx.moveTo(x + 47, y - 102);
    ctx.ellipse(x + 33, y - 102, 14, 3, 0, 0, Math.PI * 2);
    lay(EDGE);
  } else {
    // Collegiate Gothic front: tall pointed reading-room windows between spired buttresses, a
    // steep roof, and three arched doors. The openings are cut right through: they're wound the
    // other way from the wall, so the fill leaves them out.
    const half = 78, wall = 58, bays = 5, bay = (half * 2) / bays;
    add(box(-half, -wall, half * 2, wall), [-half, -wall + 2, -half + 14, -wall - 22, half - 14, -wall - 22, half, -wall + 2]);
    for (let i = 0; i < bays; i++) {
      const wx = x - half + (i + 0.5) * bay;
      ctx.moveTo(wx + 6, y - 22); ctx.lineTo(wx + 6, y - 40);
      ctx.quadraticCurveTo(wx + 6, y - 47, wx, y - 51);
      ctx.quadraticCurveTo(wx - 6, y - 47, wx - 6, y - 40);
      ctx.lineTo(wx - 6, y - 22); ctx.closePath();
    }
    for (const dx of [-14, 0, 14]) {
      ctx.moveTo(x + dx + 4, y); ctx.lineTo(x + dx + 4, y - 9);
      ctx.arc(x + dx, y - 9, 4, 0, Math.PI, true); ctx.lineTo(x + dx - 4, y); ctx.closePath();
    }
    lay(SHEET);
    ctx.beginPath();
    for (let i = 0; i <= bays; i++) {
      const bx = -half + i * bay;
      add(box(bx - 2.5, -wall - 26, 5, wall + 26), [bx - 4.5, -wall - 25, bx, -wall - 40, bx + 4.5, -wall - 25]);
    }
    lay(EDGE);
  }
}

export function drawAtmosphere(
  ctx: CanvasRenderingContext2D, sim: Sim, C: Palette, W: number, by: number, t: number,
  sheet: Sheet,
): void {
  const still = sim.reduce; // no drifting clouds or moving waves
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = ATMOS.WIDTH;
  ctx.globalAlpha = ATMOS.ALPHA;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const b of SCENERY) {
    const x = onScreen(b.x, sim.camX, W, ATMOS.PARALLAX);
    const y = by - 1;
    if (x < -ATMOS.CULL || x > W + ATMOS.CULL) continue;
    if (isLandmark(b.k)) { drawLandmark(ctx, b.k, x, y, C.ink, sheet); continue; }
    ctx.beginPath();
    switch (b.k) {
      case 'hills':
        ctx.moveTo(x - b.w / 2, y);
        ctx.quadraticCurveTo(x - b.w / 4, y - b.h * 2, x, y - b.h * 0.6);
        ctx.quadraticCurveTo(x + b.w / 4, y - b.h * 1.6, x + b.w / 2, y);
        break;
      case 'block': {
        let bx = x - b.hs.length * 13;
        for (const h of b.hs) { ctx.rect(bx, y - h, 24, h); bx += 26; }
        break;
      }
      case 'rainier': {
        // Broad, heavy volcano: a wide domed summit, Little Tahoma as a small peak on the
        // right shoulder, and a jagged snow line that starts and ends on the slopes.
        const L: Pt[] = [[-250, 0], [-165, -22], [-95, -82], [-48, -110]];
        const R: Pt[] = [[34, -112], [52, -102], [70, -92], [86, -84]];
        ctx.moveTo(x + L[0][0], y);
        ctx.bezierCurveTo(x + L[1][0], y + L[1][1], x + L[2][0], y + L[2][1], x + L[3][0], y + L[3][1]);
        ctx.quadraticCurveTo(x - 8, y - 132, x + R[0][0], y + R[0][1]);
        ctx.bezierCurveTo(x + R[1][0], y + R[1][1], x + R[2][0], y + R[2][1], x + R[3][0], y + R[3][1]);
        ctx.lineTo(x + 98, y - 94); ctx.lineTo(x + 110, y - 74);
        ctx.bezierCurveTo(x + 150, y - 46, x + 200, y - 14, x + 260, y);
        const h = -88, a = atHeight(L, h), b = atHeight(R, h);
        const n = 10;
        ctx.moveTo(x + a[0], y + a[1]);
        for (let i = 1; i < n; i++) ctx.lineTo(x + a[0] + ((b[0] - a[0]) * i) / n, y + h + (i % 2 ? 10 : -3));
        ctx.lineTo(x + b[0], y + b[1]);
        break;
      }
      case 'tree': {
        const k = b.s;
        ctx.moveTo(x, y); ctx.lineTo(x, y - 22 * k);
        ctx.moveTo(x + 16 * k, y - 36 * k); ctx.arc(x, y - 36 * k, 16 * k, 0, Math.PI * 2);
        break;
      }
      case 'tower':
        ctx.rect(x - 14, y - 70, 28, 70);
        ctx.moveTo(x - 14, y - 70); ctx.lineTo(x, y - 98); ctx.lineTo(x + 14, y - 70);
        ctx.moveTo(x - 5, y); ctx.lineTo(x - 5, y - 14); ctx.arc(x, y - 14, 5, Math.PI, 0); ctx.lineTo(x + 5, y);
        break;
      case 'waves':
        for (let i = 0; i < 9; i++) {
          const wx = x - b.w / 2 + (i * b.w) / 9 + Math.sin(t + i) * (still ? 0 : 3);
          ctx.moveTo(wx, y - 8); ctx.quadraticCurveTo(wx + 12, y - 16, wx + 24, y - 8);
        }
        break;
      case 'karst': {
        const k = b.s ?? 1;
        ctx.moveTo(x - 60 * k, y);
        ctx.bezierCurveTo(x - 58 * k, y - 90 * k, x - 20 * k, y - 96 * k, x - 14 * k, y - 40 * k);
        ctx.bezierCurveTo(x - 8 * k, y - 120 * k, x + 34 * k, y - 116 * k, x + 40 * k, y - 50 * k);
        ctx.bezierCurveTo(x + 46 * k, y - 70 * k, x + 64 * k, y - 60 * k, x + 70 * k, y);
        break;
      }
      case 'cloud': {
        const cx = x + (still ? 0 : Math.sin(t * 0.15 + b.x) * 14);
        const cy = by - b.y;
        ctx.moveTo(cx - 34, cy);
        ctx.arc(cx - 16, cy, 14, Math.PI, Math.PI * 1.9);
        ctx.arc(cx + 6, cy - 4, 18, Math.PI * 1.1, Math.PI * 1.95);
        ctx.arc(cx + 26, cy, 12, Math.PI * 1.2, 0);
        ctx.lineTo(cx - 34, cy);
        break;
      }
      case 'sun':
        ctx.arc(x, y, 46, Math.PI, 0);
        for (let i = 0; i < 7; i++) {
          const a = Math.PI + ((i + 0.5) * Math.PI) / 7;
          ctx.moveTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58);
          ctx.lineTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70);
        }
        break;
    }
    // Cut paper: closed shapes are sheets with no outline (and the sun has no rays).
    if (FILLED.has(b.k)) {
      const sun = b.k === 'sun';
      const block = b.k === 'block' || b.k === 'tower';
      sheet(sun ? C.acc : C.ink, sun ? ATMOS.SUN_SHEET : block ? ATMOS.BLOCK_SHEET : ATMOS.SHEET);
    } else ctx.stroke();
  }
  ctx.restore();
}
