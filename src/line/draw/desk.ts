// The sales desk: desk at ~0.45x height, chair at seat height, and a sleepy rep with
// the main figure's proportions. When the walker comes by he jolts awake, looks around,
// and nods back off.
import { near, type Drawer } from './kit.ts';

/** The rep wakes when the walker is within NEAR px (once per pass; re-armed past RESET px):
 * jolts upright by UP s, looks left and right, starts slumping at DOWN s, asleep by END s. */
const WAKE = { NEAR: 150, RESET: 300, UP: 0.12, DOWN: 1.5, END: 2.2 };
let wokeAt = -1;
let armed = true;

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
const mix = (a: number[], b: number[], q: number) => a.map((v, i) => v + (b[i] - v) * q);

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
  // awake: glance one way, then the other
  const glance = e > 0.35 && e < WAKE.DOWN ? (e < 0.85 ? -2.5 : 2.5) : 0;

  const br = Math.sin(t * 1.4) * 1.2 * (1 - up);
  const torso = mix([-48, -23, -28, -40 + br], [-48, -23, -45, -47], up);
  const arm = mix([-28, -39 + br, -18, -32, 6, -32], [-45, -43, -34, -35, -14, -32], up);
  const head = mix([-18, -42 + br * 0.6], [-44 + glance, -56], up);
  p.L([[-48, -23, -32, -23, -30, 0], torso, arm]);
  p.circle(head[0], head[1], 8);
  if (e > 0 && e < 0.6) {
    // startle marks either side of his head
    ctx.globalAlpha = 1 - e / 0.6;
    p.L([[head[0] - 12, head[1] - 9, head[0] - 15, head[1] - 13], [head[0] + 12, head[1] - 9, head[0] + 15, head[1] - 13], [head[0], head[1] - 13, head[0], head[1] - 18]]);
    ctx.globalAlpha = 1;
  }

  // the z's, only while he's asleep
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8 * (1 - Math.min(1, up * 3));
    p.text('z', -8 + k * 18, -56 - k * 34, 11 + i * 3, C.mute, 600);
  }
  ctx.globalAlpha = 1;
  p.below(o.title, o.meta);
  p.story(92, near(sim, o, 40), o.story, o.story2);
};
