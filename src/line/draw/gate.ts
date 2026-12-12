// The UW gateway (graduate school): a pointed arch between two spired towers, the one
// place the line changes. On every crossing it flashes orange and an orange ring expands out
// of it (fading over 1.2 s). Beside it, a UX whiteboard: sticky notes and a wireframe.
import { near, type Drawer, type Scene } from './kit.ts';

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

/** A UX whiteboard on an easel: two sticky notes (accent) and an arrow to a phone wireframe. */
function whiteboard({ ctx, C }: Scene, x: number, gy: number): void {
  const X = (dx: number) => x + dx;
  const Y = (dy: number) => gy + dy;
  ctx.save();
  ctx.beginPath();
  ctx.rect(X(-24), Y(-66), 48, 34);
  ctx.moveTo(X(-16), Y(-32)); ctx.lineTo(X(-22), Y(0));
  ctx.moveTo(X(16), Y(-32)); ctx.lineTo(X(22), Y(0));
  // phone wireframe, and an arrow to it from the notes
  ctx.rect(X(8), Y(-62), 11, 26);
  ctx.moveTo(X(-5), Y(-49)); ctx.lineTo(X(4), Y(-49)); ctx.lineTo(X(1), Y(-52));
  ctx.moveTo(X(4), Y(-49)); ctx.lineTo(X(1), Y(-46));
  ctx.stroke();
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  for (const [nx, ny] of [[-18, -58], [-16, -46]]) ctx.rect(X(nx), Y(ny), 8, 8);
  ctx.stroke();
  ctx.restore();
}

export const drawGate: Drawer = (s, o, p) => {
  const { ctx, C, sim } = s;
  const { sx, gy } = p;
  whiteboard(s, sx - 92, gy);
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
