// Hidden moments: two rings floating above the line. Jump into them to find them;
// found rings turn orange and reveal their caption.
import { near, type Drawer } from './kit.ts';

/** Caption fade-in rate once found (prototype: 0.04 per 60 Hz frame). */
const SEEN_RATE = 2.4;

export const drawFloat: Drawer = ({ ctx, C, sim, t, dt, touchy, ui }, o, p) => {
  const fy = -128 + Math.sin(t * 1.7) * 3;
  const found = sim.found.has(o.id);
  ctx.strokeStyle = found ? C.acc : C.ink;
  p.circle(-6, fy, 9);
  p.circle(6, fy, 9);
  ctx.strokeStyle = C.ink;
  if (found) {
    const seen = Math.min(1, (sim.seen.get(o.id) ?? 0) + dt * SEEN_RATE);
    sim.seen.set(o.id, seen);
    p.story(-fy + 9, seen, [o.title, o.meta].filter(Boolean).join(' · '));
  } else {
    ctx.globalAlpha = near(sim, o, 40) * 0.7;
    p.text(touchy ? ui.tapJump : ui.jump, 0, fy + 34, 12, C.mute);
    ctx.globalAlpha = 1;
  }
};
