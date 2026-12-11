// Hidden moments: two rings floating above the line. Jump into them to find them;
// found rings turn orange and reveal their caption. On a wedding float, finding the rings
// also brings in the bride beside them (the walking figure wears a tuxedo nearby, see figure.ts).
import { near, SW, type Drawer, type Scene } from './kit.ts';

/** Caption fade-in rate once found (prototype: 0.04 per 60 Hz frame). */
const SEEN_RATE = 2.4;
/** The bride stands this far left of the rings. */
const BRIDE_X = -46;

/** The bride: long hair, a veil, a full-length gown, and a bouquet (accent). */
function bride({ ctx, C }: Scene, x: number, gy: number): void {
  const Y = (dy: number) => gy + dy;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // gown: fitted to the waist, then flared to the ground with a small train behind
  ctx.moveTo(x, Y(-49)); ctx.lineTo(x, Y(-30));
  ctx.moveTo(x - 3, Y(-30));
  ctx.quadraticCurveTo(x - 8, Y(-14), x - 19, Y(0));
  ctx.lineTo(x + 13, Y(0));
  ctx.quadraticCurveTo(x + 7, Y(-14), x + 3, Y(-30));
  ctx.closePath();
  // arms: one at the side, one holding the bouquet in front
  ctx.moveTo(x, Y(-44)); ctx.lineTo(x - 6, Y(-36)); ctx.lineTo(x - 7, Y(-28));
  ctx.moveTo(x, Y(-44)); ctx.lineTo(x + 7, Y(-37)); ctx.lineTo(x + 11, Y(-33));
  ctx.stroke();
  // head, hair, veil
  ctx.beginPath();
  ctx.arc(x, Y(-56), 7, 0, Math.PI * 2);
  for (const side of [-1, 1]) {
    ctx.moveTo(x, Y(-63));
    ctx.quadraticCurveTo(x + side * 12, Y(-63), x + side * 9.5, Y(-47));
  }
  ctx.moveTo(x - 2, Y(-64));
  ctx.quadraticCurveTo(x - 20, Y(-58), x - 22, Y(-24));
  ctx.quadraticCurveTo(x - 16, Y(-26), x - 11, Y(-36));
  ctx.stroke();
  // bouquet
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  for (const [bx, by] of [[12, -35], [15, -31], [10, -30.5]]) {
    ctx.moveTo(x + bx + 2.6, Y(by));
    ctx.arc(x + bx, Y(by), 2.6, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();
}

export const drawFloat: Drawer = (s, o, p) => {
  const { ctx, C, sim, t, dt, touchy, ui } = s;
  const fy = -128 + Math.sin(t * 1.7) * 3;
  const found = sim.found.has(o.id);
  ctx.strokeStyle = found ? C.acc : C.ink;
  p.circle(-6, fy, 9);
  p.circle(6, fy, 9);
  ctx.strokeStyle = C.ink;
  if (found) {
    const seen = Math.min(1, (sim.seen.get(o.id) ?? 0) + dt * SEEN_RATE);
    sim.seen.set(o.id, seen);
    if (o.wedding) {
      ctx.save();
      ctx.globalAlpha = seen;
      bride(s, p.sx + BRIDE_X, p.gy);
      ctx.restore();
    }
    p.story(-fy + 9, seen, [o.title, o.meta].filter(Boolean).join(' · '));
  } else {
    ctx.globalAlpha = near(sim, o, 40) * 0.7;
    p.text(touchy ? ui.tapJump : ui.jump, 0, fy + 34, 12, C.mute);
    ctx.globalAlpha = 1;
  }
};
