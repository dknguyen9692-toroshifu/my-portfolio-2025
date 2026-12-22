// The sales desk: desk at ~0.45x height, chair at seat height, and a younger Khiem as the
// sleepy sales rep, a crochet doll in headset and tie. When the walker comes by he jolts awake, looks around,
// and nods back off.
import { near, type Drawer } from './kit.ts';
import { wool } from '../wool.ts';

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
  p.L([[-24, -30, 42, -30], [-18, -30, -18, 0], [36, -30, 36, 0]]);
  p.R(14, -45, 20, 13);
  p.L([[10, -32, 38, -32]]);
  p.L([[-58, -20, -38, -20], [-56, -20, -56, 0], [-40, -20, -40, 0], [-58, -20, -60, -46]]);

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
  wool(ctx, frame, p.sx + SEAT, p.gy, { shadow: 0 });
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
