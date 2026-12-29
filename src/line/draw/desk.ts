// The sales desk: desk at ~0.45x height, chair at seat height, and a younger Khiem as the
// sleepy sales rep, a torn-paper figure in headset and tie. When the walker comes by he jolts awake, looks around,
// and nods back off.
import { TONE, box, limb, near, type Drawer } from './kit.ts';
import { cast } from '../cast.ts';

/** The rep wakes when the walker is within NEAR px (once per pass; re-armed past RESET px):
 * jolts upright by UP s, looks left and right, starts slumping at DOWN s, asleep by END s. */
const WAKE = { NEAR: 150, RESET: 300, UP: 0.12, DOWN: 1.5, END: 2.2 };
let wokeAt = -1;
let armed = true;

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
/** Where he sits, and the middle of his head sitting up (from the desk's middle and the line). */
const SEAT = -48;
const HEAD = [-46, -65];

export const drawDesk: Drawer = ({ ctx, C, sim, t }, o, p) => {
  // the chair, then the desk with a laptop on it
  p.cut(TONE.SOFT, [box(-61, -22, 24, 4.5), box(-59, -20, 4, 20), box(-42, -20, 4, 20), limb(-59, -20, -61, -47, 4.5)]);
  p.cut(TONE.MID, [box(-20, -30, 5, 30), box(33, -30, 5, 30)]);
  p.cut(TONE.DEEP, [box(-26, -32, 70, 5.5)]);
  p.cut(TONE.DEEP, [box(12, -48, 24, 16)]);
  p.cut(TONE.HOLE, [box(14.5, -45.5, 19, 11)], { rough: 0.2 });

  const d = Math.abs(sim.fig.x - o.x);
  if (d > WAKE.RESET) armed = true;
  if (armed && d < WAKE.NEAR && !sim.reduce) { armed = false; wokeAt = t; }
  const e = wokeAt >= 0 ? t - wokeAt : -1;
  if (e > WAKE.END) wokeAt = -1;
  // 0 slumped over the desk, 1 bolt upright (with a little overshoot on the jolt)
  const up = e < 0 ? 0
    : e < WAKE.UP ? ease(e / WAKE.UP) * 1.08
    : e < WAKE.DOWN ? 1
    : 1 - ease((e - WAKE.DOWN) / (WAKE.END - WAKE.DOWN));

  // asleep and breathing, halfway up, then awake: glancing one way, then the other
  const frame = up < 0.3 ? (Math.sin(t * 1.4) > 0 ? 'r1' : 'r0') : up < 0.85 ? 'r2' : e > 0.35 && e < 0.85 ? 'r4' : 'r3';
  cast(ctx, frame, p.sx + SEAT, p.gy, { shadow: 0 });
  if (e > 0 && e < 0.6) {
    // startle marks either side of his head
    ctx.globalAlpha = 1 - e / 0.6;
    const [hx, hy] = HEAD;
    p.L([[hx - 16, hy - 14, hx - 20, hy - 19], [hx + 17, hy - 14, hx + 21, hy - 19], [hx, hy - 20, hx, hy - 26]]);
    ctx.globalAlpha = 1;
  }

  // the z's, only while he's asleep
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8 * (1 - Math.min(1, up * 3));
    p.text('z', k * 18, -64 - k * 28, 11 + i * 3, C.mute, 600);
  }
  ctx.globalAlpha = 1;
  p.below(o.title, o.meta);
  p.story(92, near(sim, o, 40), o.story, o.story2);
};
