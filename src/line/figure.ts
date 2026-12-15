// The main stick figure, ported from the prototype's drawFig(). Same 2.5px stroke as
// the line: relaxed stance, bobbing walk with knees, breathing idle, glances around
// after a pause, looks at nearby doors, turns through a front view, tucks in the air.
import { dip, type Sim } from './physics.ts';
import type { World } from './world.ts';
import type { Palette } from './colors.ts';

export function drawFigure(ctx: CanvasRenderingContext2D, sim: Sim, world: World, C: Palette, by: number, now: number): void {
  const { fig } = sim;
  const t = now / 1000;
  const sx = fig.x - sim.camX;
  const gy = by + dip(sim, fig.x) - fig.y;
  const c = fig.crouch * 7;
  const walk = fig.ground ? Math.min(1, Math.abs(fig.vx) / 250) : 0;
  const fs = fig.fs;
  const fsx = Math.sign(fs || 1) * Math.max(0.3, Math.abs(fs));
  const bob = fig.ground ? -Math.abs(Math.sin(fig.phase)) * 2.2 * walk : 0;
  const breath = fig.ground && walk < 0.1 && !sim.reduce ? Math.sin(t * 2.2) * 0.8 : 0;
  const lean = (fig.vx / 750) * 0.22;
  const hip = { x: sx, y: gy - 25 + c + bob };
  const neck = { x: sx + Math.sin(lean) * 26, y: hip.y - 26 + breath };

  // where the head looks: travel direction, a nearby door, or idle glances
  let look = fs;
  let tilt = 0;
  const door = world.doors.find((o) => Math.abs(o.x - fig.x) < 140);
  if (door && walk < 0.6) { look = Math.sign(door.x - fig.x) || look; tilt = -1.5; }
  else if (fig.idle > 3) look = Math.sin(fig.idle * 0.8) > 0 ? 1 : -1;

  ctx.save();
  ctx.strokeStyle = C.ink;
  // The figure stays solid at full ink in every era; only the line beneath him turns dashed
  // past the archway (sim.ink still drives the line, draw/line.ts).
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (fig.ground) {
    for (const s of [1, -1]) {
      const p = fig.phase + (s === 1 ? 0 : Math.PI);
      const th = Math.sin(p) * 0.55 * walk + s * 0.3 * (1 - walk);
      const bend = Math.max(0, Math.cos(p)) * 0.8 * walk + c * 0.05;
      const kx = Math.sin(th) * 13;
      const ky = Math.cos(th) * 13;
      const fx = kx + Math.sin(th - bend) * 13;
      const fy = Math.min(ky + Math.cos(th - bend) * 13, gy - hip.y);
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(hip.x + kx * fsx, hip.y + ky);
      ctx.lineTo(hip.x + fx * fsx, hip.y + fy);
    }
  } else {
    // tucked knees in the air
    for (const s of [1, -1]) {
      ctx.moveTo(hip.x, hip.y);
      ctx.lineTo(hip.x + (9 + s * 2) * fsx, hip.y + 8);
      ctx.lineTo(hip.x + (s * 4 - 1) * fsx, hip.y + 19);
    }
  }
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(neck.x, neck.y);
  for (const s of [1, -1]) {
    const p = fig.phase + (s === 1 ? Math.PI : 0);
    const al = fig.ground ? Math.sin(p) * 0.6 * walk + s * 0.45 * (1 - walk) : s * 0.5 + 2.3 * fsx;
    const bendA = fig.ground ? 0.35 * walk : 0;
    const ex = Math.sin(al) * 9;
    const ey = Math.cos(al) * 9;
    const hx = ex + Math.sin(al + bendA) * 9;
    const hy = ey + Math.cos(al + bendA) * 9;
    const flip = fig.ground ? fsx : 1;
    ctx.moveTo(neck.x, neck.y + 4);
    ctx.lineTo(neck.x + ex * flip, neck.y + 4 + ey);
    ctx.lineTo(neck.x + hx * flip, neck.y + 4 + hy);
  }
  ctx.stroke();
  drawTuxedo(ctx, sim, world, neck, hip, fsx);

  const hx = neck.x + look * 1.2;
  const hy = neck.y - 10 + tilt;
  const face = headSprite(C.ink);
  if (face) {
    // Khiem's own head (a cutout of his photo), chin on the neck, leaning with the body and
    // nodding with the door tilt; ringed in ink so the dark hair holds on a dark background.
    // hovering the head eases it up to HEAD.GROW× its size, growing from the chin
    const dt = now && lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 1;
    lastNow = now;
    grow += ((headHover ? HEAD.GROW : 1) - grow) * Math.min(1, dt * HEAD.EASE);
    head = { x: neck.x + look * 0.6, y: neck.y - 0.5 - (HEAD.H * grow) / 2, w: HEAD.W * grow, h: HEAD.H * grow };
    ctx.save();
    ctx.setLineDash([]);
    ctx.translate(neck.x + look * 0.6, neck.y - 0.5);
    ctx.rotate(lean * 0.6 + tilt * 0.02 * look);
    ctx.scale(grow, grow);
    ctx.drawImage(face, -HEAD.W / 2 - HEAD.PAD, -HEAD.H - HEAD.PAD, HEAD.W + 2 * HEAD.PAD, HEAD.H + 2 * HEAD.PAD);
    ctx.restore();
    ctx.restore();
    return;
  }
  ctx.beginPath();
  ctx.arc(hx, hy, 8, 0, Math.PI * 2);
  ctx.stroke();
  // a tiny nose tick shows which way he's looking; it disappears mid-turn (front view)
  if (Math.abs(fs) > 0.4 || look !== fs) {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + look * 8, hy + 1 + tilt * 0.3);
    ctx.lineTo(hx + look * 11, hy + 2.5 + tilt * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

/** The photo head's size on the figure (world px; the drawn head it replaces was 16 across) and
 * the image: a cutout of Khiem's photo, 242×360, in public/line/. PAD is the ink ring's room. */
const HEAD = { H: 30, W: 30 * (242 / 360), PAD: 1.2, SRC: '/line/head.webp', RING: 1.1, GROW: 1.9, EASE: 12 };
let headHover = false;
let grow = 1;
let lastNow = 0;
/** Where the photo head was last drawn (centre, size; world px, before the camera's y offset). */
let head: { x: number; y: number; w: number; h: number } | null = null;

/** Is the point (world px, same frame as drawing) over the photo head? */
export function overHead(x: number, y: number): boolean {
  return !!head && Math.abs(x - head.x) < head.w / 2 + 2 && Math.abs(y - head.y) < head.h / 2 + 2;
}
/** Grow the head while the pointer is over it. */
export function hoverHead(on: boolean): void { headHover = on; }
let headImg: HTMLImageElement | null = null;
const sprites = new Map<string, HTMLCanvasElement>();

/** The head, ringed in `ink`, rendered once per ink colour at a size that stays sharp when the
 * camera zooms into a door; null until the image has loaded (the drawn head shows till then). */
function headSprite(ink: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!headImg) { headImg = new Image(); headImg.decoding = 'async'; headImg.src = HEAD.SRC; }
  if (!headImg.complete || !headImg.naturalWidth) return null;
  let s = sprites.get(ink);
  if (s) return s;
  const k = headImg.naturalHeight / HEAD.H; // sprite px per world px
  const pad = Math.round(HEAD.PAD * k), ring = HEAD.RING * k;
  s = document.createElement('canvas');
  s.width = headImg.naturalWidth + 2 * pad; s.height = headImg.naturalHeight + 2 * pad;
  const g = s.getContext('2d')!;
  // the ring: the silhouette stamped round a circle, then filled with ink
  for (let a = 0; a < 16; a++) g.drawImage(headImg, pad + Math.cos((a / 16) * Math.PI * 2) * ring, pad + Math.sin((a / 16) * Math.PI * 2) * ring);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = ink;
  g.fillRect(0, 0, s.width, s.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(headImg, pad, pad);
  sprites.set(ink, s);
  return s;
}

/** The tuxedo is fully on within FULL px of a wedding stop and gone FADE px further out. */
const TUX = { FULL: 70, FADE: 50 };

/** Near a wedding stop whose rings are found, the figure wears a tuxedo: jacket, lapels, a button, bow tie. */
function drawTuxedo(
  ctx: CanvasRenderingContext2D, sim: Sim, world: World,
  neck: { x: number; y: number }, hip: { x: number; y: number }, fsx: number,
): void {
  const wed = world.floats.find((o) => o.wedding);
  if (!wed || !sim.found.has(wed.id)) return; // on only once the rings are found
  const near = Math.max(0, Math.min(1, 1 - (Math.abs(wed.x - sim.fig.x) - TUX.FULL) / TUX.FADE));
  const a = near * (sim.seen.get(wed.id) ?? 0); // fades in with the bride and caption
  if (a <= 0) return;
  const w = 5.5 * Math.max(0.55, Math.abs(fsx)); // narrower in side view
  const top = neck.y + 4, bot = hip.y + 3;
  const mid = { x: (neck.x + hip.x) / 2, y: (top + bot) / 2 };
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.setLineDash([]);
  ctx.beginPath();
  // jacket sides and hem
  ctx.moveTo(neck.x - w, top); ctx.lineTo(hip.x - w - 1, bot); ctx.lineTo(hip.x + w + 1, bot); ctx.lineTo(neck.x + w, top);
  // lapels meeting at the first button
  ctx.moveTo(neck.x - w, top); ctx.lineTo(mid.x, mid.y);
  ctx.moveTo(neck.x + w, top); ctx.lineTo(mid.x, mid.y);
  // bow tie
  ctx.moveTo(neck.x - 3, neck.y); ctx.lineTo(neck.x - 3, neck.y + 3); ctx.lineTo(neck.x + 3, neck.y); ctx.lineTo(neck.x + 3, neck.y + 3); ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mid.x + 0.8, mid.y + 3); ctx.arc(mid.x, mid.y + 3, 0.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
