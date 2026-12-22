// The UW gateway (graduate school): a pointed arch between two spired towers, the one
// place the line changes. On every crossing it flashes orange and an orange ring expands out
// of it (fading over 1.2 s). Beside it, a UX whiteboard, sticky notes and a wireframe, with a
// younger Khiem at it, a crochet doll: as the walker comes up he steps in, draws the arrow from
// the notes to the wireframe and steps back, and it clicks (a spark over his head).
import { near, SW, type Drawer, type Scene } from './kit.ts';
import { wool } from '../wool.ts';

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

function gateway(ctx: CanvasRenderingContext2D, sx: number, gy: number): void {
  const X = (dx: number) => sx + dx;
  const Y = (dy: number) => gy + dy;
  ctx.beginPath();
  // pointed opening
  ctx.moveTo(X(-OPEN.HALF), Y(0));
  ctx.lineTo(X(-OPEN.HALF), Y(OPEN.SPRING));
  ctx.quadraticCurveTo(X(-OPEN.HALF), Y(OPEN.APEX + 12), X(0), Y(OPEN.APEX));
  ctx.quadraticCurveTo(X(OPEN.HALF), Y(OPEN.APEX + 12), X(OPEN.HALF), Y(OPEN.SPRING));
  ctx.lineTo(X(OPEN.HALF), Y(0));
  // wall across the top
  ctx.moveTo(X(-TOWER.IN), Y(WALL_TOP)); ctx.lineTo(X(TOWER.IN), Y(WALL_TOP));
  // towers with spires
  for (const s of [-1, 1]) {
    const inX = s * TOWER.IN, outX = s * TOWER.OUT, mid = s * (TOWER.IN + TOWER.OUT) / 2;
    ctx.moveTo(X(outX), Y(0)); ctx.lineTo(X(outX), Y(TOWER.TOP)); ctx.lineTo(X(inX), Y(TOWER.TOP)); ctx.lineTo(X(inX), Y(0));
    ctx.moveTo(X(outX), Y(TOWER.TOP)); ctx.lineTo(X(mid), Y(TOWER.SPIRE)); ctx.lineTo(X(inX), Y(TOWER.TOP));
  }
  ctx.stroke();
}

/** A UX whiteboard on an easel: two sticky notes (accent) and an arrow, drawn 0..1, to a phone wireframe. */
function whiteboard({ ctx, C }: Scene, x: number, gy: number, arrow: number): void {
  const X = (dx: number) => x + dx;
  const Y = (dy: number) => gy + dy;
  ctx.save();
  ctx.beginPath();
  ctx.rect(X(-24), Y(-66), 48, 34);
  ctx.moveTo(X(-16), Y(-32)); ctx.lineTo(X(-22), Y(0));
  ctx.moveTo(X(16), Y(-32)); ctx.lineTo(X(22), Y(0));
  // phone wireframe, and an arrow to it from the notes
  ctx.rect(X(8), Y(-62), 11, 26);
  if (arrow > 0) { ctx.moveTo(X(-5), Y(-49)); ctx.lineTo(X(-5 + 9 * Math.min(1, arrow / 0.7)), Y(-49)); }
  if (arrow > 0.7) {
    const h = ((arrow - 0.7) / 0.3) * 3;
    ctx.moveTo(X(4), Y(-49)); ctx.lineTo(X(4 - h), Y(-49 - h));
    ctx.moveTo(X(4), Y(-49)); ctx.lineTo(X(4 - h), Y(-49 + h));
  }
  ctx.stroke();
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  for (const [nx, ny] of [[-18, -58], [-16, -46]]) ctx.rect(X(nx), Y(ny), 8, 8);
  ctx.stroke();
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
  wool(s.ctx, frame, bx + x, gy - hop, { scale: 0.96, drop: hop });
  if (sim.reduce || (k > 0 && k < 1)) spark(s, bx + AT.REST, gy - 93, sim.reduce ? 0.4 : k);
}

export const drawGate: Drawer = (s, o, p) => {
  const { ctx, C, sim } = s;
  const { sx, gy } = p;
  student(s, sx + BOARD, gy, o.x + BOARD);
  gateway(ctx, sx, gy);
  if (sim.rip !== null) {
    const k = Math.min(1, sim.rip / FLASH);
    ctx.save();
    ctx.strokeStyle = C.acc;
    ctx.globalAlpha = 1 - k;
    gateway(ctx, sx, gy);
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
