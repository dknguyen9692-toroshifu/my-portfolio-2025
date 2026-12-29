// The UW gateway (graduate school): a pointed arch between two spired towers, the one
// place the line changes. On every crossing it flashes orange and an orange ring expands out
// of it (fading over 1.2 s). Beside it, a UX whiteboard, sticky notes and a wireframe, with a
// younger Khiem at it, cut from torn paper: as the walker comes up he steps in, draws the arrow from
// the notes to the wireframe and steps back, and it clicks (a spark over his head).
import { TONE, box, limb, near, pen, SW, type Drawer, type Pen, type Scene } from './kit.ts';
import { cast } from '../cast.ts';

/** The whiteboard's middle, from the gateway. */
const BOARD = -92;
/** He starts when the walker is within NEAR px, early enough to be done before they reach the
 * arch (once per pass; re-armed, the board wiped, past RESET px): steps in by IN s, draws until
 * DRAWN, is back by BACK, and the spark lasts until SPARK. Until GLAD he holds the marker up. */
const DRAW = { NEAR: 270, RESET: 420, IN: 0.22, DRAWN: 0.72, BACK: 0.95, SPARK: 1.9, GLAD: 3 };
/** Where he stands, from the board's middle: back from it, and where the drawing starts and ends. */
const AT = { REST: -45, FROM: -24, TO: -15 };
let startAt = -1;
let armed = true;

const clamp = (q: number) => Math.max(0, Math.min(1, q));
const ease = (q: number) => q * q * (3 - 2 * q);

const FLASH = 1.2;
/** Opening: half-width, where the pointed arch springs, and its apex (taller than the figure). */
const OPEN = { HALF: 24, SPRING: -50, APEX: -80 };
const WALL_TOP = -88;
const TOWER = { IN: 32, OUT: 44, TOP: -96, SPIRE: -110 };

/** The gateway, cut from paper: the wall with its pointed opening, then the towers and spires over it. */
function gateway(p: Pen, col: string, wall: number, tower: number, alpha = 1): void {
  const arch: number[] = [];
  // one side of the pointed opening, from the ground up to the apex (a quadratic curve above SPRING)
  const N = 10;
  const side = (s: number) => Array.from({ length: N + 1 }, (_, i) => {
    const u = i / N, v = 1 - u;
    return [s * OPEN.HALF * (v * v + 2 * u * v), v * v * OPEN.SPRING + 2 * u * v * (OPEN.APEX + 12) + u * u * OPEN.APEX];
  });
  arch.push(OPEN.HALF, 0, ...side(1).flat(), ...side(-1).reverse().slice(1).flat(), -OPEN.HALF, 0);
  // the wall tucks under the towers, but only meets them while see-through (the flash), or the overlap shows
  const w = TOWER.IN + (alpha < 1 ? -0.5 : 3);
  p.cut(wall, [[-w, 0, -w, WALL_TOP, w, WALL_TOP, w, 0, ...arch]], { col, alpha });
  p.cut(tower, [-1, 1].flatMap((s) => {
    const mid = (s * (TOWER.IN + TOWER.OUT)) / 2;
    return [box(mid - 6.5, TOWER.TOP, 13, -TOWER.TOP), [mid - 8.5, TOWER.TOP + 1, mid, TOWER.SPIRE - 4, mid + 8.5, TOWER.TOP + 1]];
  }), { col, alpha });
}

/** A UX whiteboard on an easel: two sticky notes (accent) and an arrow, drawn 0..1, to a phone wireframe. */
function whiteboard(s: Scene, x: number, gy: number, arrow: number): void {
  const { ctx, C } = s;
  const p = pen(s, x, gy);
  p.cut(TONE.MID, [limb(-15, -34, -22, -1.5, 3.5), limb(15, -34, 22, -1.5, 3.5)]);
  p.cut(TONE.DEEP, [box(-26, -68, 52, 38)]);
  p.cut(TONE.HOLE, [box(-23, -65, 46, 32)], { rough: 0.2 });
  // the notes, and the phone wireframe
  p.cut(1, [box(-19, -60, 9, 9), box(-17, -47.5, 9, 9)], { col: C.acc, rough: 0.25 });
  p.cut(TONE.DEEP, [box(8, -62, 12, 26)], { rough: 0.2 });
  p.cut(TONE.HOLE, [box(10, -59, 8, 18)], { rough: 0.15 });
  const segs: number[][] = [];
  if (arrow > 0) segs.push([-5, -49, -5 + 9 * Math.min(1, arrow / 0.7), -49]);
  if (arrow > 0.7) {
    const h = ((arrow - 0.7) / 0.3) * 3;
    segs.push([4, -49, 4 - h, -49 - h], [4, -49, 4 - h, -49 + h]);
  }
  ctx.save();
  ctx.lineWidth = SW / 1.3;
  p.L(segs);
  ctx.restore();
}

/** It clicks: a four-point spark over his head popping in, rays flying off it. `k` is 0..1 through it. */
function spark({ ctx, C }: Scene, x: number, y: number, k: number): void {
  const pop = k < 0.15 ? k / 0.15 : 1;
  const r = 7 * (pop + Math.sin(pop * Math.PI) * 0.35);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - k) / 0.3);
  ctx.translate(x, y - ease(k) * 4);
  ctx.fillStyle = C.acc;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? r * 0.32 : r;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.acc;
  ctx.lineWidth = SW / 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const out = 9 + ease(Math.min(1, k * 2.5)) * 3;
  for (const a of [-2.5, -2, -1.14, -0.64]) { ctx.moveTo(Math.cos(a) * out, Math.sin(a) * out); ctx.lineTo(Math.cos(a) * (out + 3), Math.sin(a) * (out + 3)); }
  ctx.stroke();
  ctx.restore();
}

/** The whiteboard and Khiem in graduate school working at it. */
function student(s: Scene, bx: number, gy: number, worldX: number): void {
  const { sim, t } = s;
  const d = Math.abs(sim.fig.x - (worldX + AT.REST));
  if (d > DRAW.RESET) { armed = true; startAt = -1; }
  if (armed && d < DRAW.NEAR && !sim.reduce) { armed = false; startAt = t; }
  // reduced motion: the finished drawing, marker up
  const e = sim.reduce ? DRAW.BACK : startAt >= 0 ? t - startAt : -1;
  const q = clamp((e - DRAW.IN) / (DRAW.DRAWN - DRAW.IN));
  whiteboard(s, bx, gy, e < 0 ? 0 : q);
  let x = AT.REST;
  let frame = 's0';
  if (e >= 0 && e < DRAW.IN) { x += (AT.FROM - AT.REST) * ease(e / DRAW.IN); frame = 's1'; }
  else if (e >= 0 && e < DRAW.DRAWN) { x = AT.FROM + (AT.TO - AT.FROM) * q; frame = 's2'; }
  else if (e >= 0 && e < DRAW.BACK) { x = AT.TO + (AT.REST - AT.TO) * ease((e - DRAW.DRAWN) / (DRAW.BACK - DRAW.DRAWN)); frame = 's1'; }
  else if (e >= 0 && e < DRAW.GLAD) frame = 's3';
  // the click: a small hop as the spark pops
  const k = (e - DRAW.BACK) / (DRAW.SPARK - DRAW.BACK);
  const hop = !sim.reduce && k > 0 && k < 0.3 ? Math.sin((k / 0.3) * Math.PI) * 4 : 0;
  cast(s.ctx, frame, bx + x, gy - hop, { scale: 0.96, drop: hop });
  if (sim.reduce || (k > 0 && k < 1)) spark(s, bx + AT.REST, gy - 93, sim.reduce ? 0.4 : k);
}

export const drawGate: Drawer = (s, o, p) => {
  const { ctx, C, sim } = s;
  const { sx, gy } = p;
  student(s, sx + BOARD, gy, o.x + BOARD);
  gateway(p, C.ink, TONE.SOFT, TONE.DEEP);
  if (sim.rip !== null) {
    const k = Math.min(1, sim.rip / FLASH);
    ctx.save();
    ctx.strokeStyle = C.acc;
    gateway(p, C.acc, 0.85, 1, 1 - k);
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = (1 - k) * 0.6;
    ctx.beginPath();
    ctx.arc(sx, gy - 50, 56 + k * 110, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.restore();
  }
  p.below(o.title, o.meta);
  p.story(112, near(sim, o, 50), o.story, o.story2);
};
