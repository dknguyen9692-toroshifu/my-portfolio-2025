// Family: a partner cradling the baby (blowing the walker a kiss, a heart flying to him, as he
// comes near, so the walker completes the family), a house about the figure's height, then two knee-high corgis that bark at the walker.
import { heart, near, SW, type Drawer, type Scene } from './kit.ts';
import { wool } from '../wool.ts';

/** Corgis bark at the walker within NEAR px (so they start as he comes up, not once he's on
 * top of them): two barks, then a breath (CYCLE s). Each bark is ONE s long. */
const BARK = { NEAR: 150, CYCLE: 1.0, ONE: 0.26, GAP: 0.34 };

/** How far a bark is open (0..1) and how far through it we are (0..1), at time t;
 * held open with reduced motion. */
function barkAt(t: number, reduce: boolean): { open: number; k: number } {
  if (reduce) return { open: 1, k: 0.5 };
  const c = t % BARK.CYCLE;
  for (const at of [0, BARK.GAP]) {
    const k = (c - at) / BARK.ONE;
    if (k >= 0 && k <= 1) return { open: Math.sin(Math.min(1, k * 2) * Math.PI / 2) * (1 - Math.max(0, k - 0.6) / 0.4), k };
  }
  return { open: 0, k: 0 };
}

/** The corgis' size, and where a bark leaves the mouth (world px, from the paws). */
const DOG = { SCALE: 0.86, MOUTH: [17, 17], OPEN: 0.4 };

/** A knee-high corgi, tail wagging. Barking: it rears back, jaw open, and orange sound arcs ripple out. */
function corgi({ ctx, C, sim }: Scene, which: number, x: number, gy: number, f: number, t: number, b: { open: number; k: number }): void {
  const bark = b.open;
  const hop = sim.reduce ? 0 : Math.max(0, Math.sin(t / 0.38)) * 0.8 + bark * 2;
  const wag = sim.reduce ? 0 : Math.floor(t * 5) % 2;
  wool(ctx, `c${which}${bark > DOG.OPEN ? 'b' : wag}`, x, gy - hop, { flip: f < 0, rot: -0.1 * bark * f, scale: DOG.SCALE, drop: hop });
  if (bark <= 0.02) return;
  // each bark sends two arcs out, fading as they go
  ctx.save();
  ctx.translate(x + DOG.MOUTH[0] * f, gy - hop - DOG.MOUTH[1]);
  ctx.scale(f, 1);
  ctx.strokeStyle = C.acc;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const lag of [0, 0.3]) {
    const q = Math.max(0, Math.min(1, (b.k - lag) / 0.7));
    if (q <= 0 || q >= 1) continue;
    const r = 5 + q * 12;
    ctx.moveTo(Math.cos(-0.7) * r, Math.sin(-0.7) * r);
    ctx.arc(0, 0, r, -0.7, 0.7);
  }
  ctx.globalAlpha *= Math.min(1, bark * 1.6);
  ctx.stroke();
  ctx.restore();
}

/** The partner blows the walker a kiss when he comes near: her free hand goes to her lips
 * (TO_LIPS of the way through), holds, flings out toward him (FLING), then a heart flies from
 * her hand to his head over FLY s and pops. One kiss per CYCLE s while he's within NEAR px of her. */
const KISS = { NEAR: 170, CYCLE: 3, TO_LIPS: 0.3, HOLD: 0.7, FLING: 0.84, BACK: 1.3, FLY: 1.25 };
let kiss: { t0: number; dir: number } | null = null;

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

/** The partner holding the baby, left of the house. */
function partner(s: Scene, sx: number, gy: number, o: Parameters<Drawer>[1]): void {
  const { ctx, C, sim, t } = s;
  const b = -60;
  const px = sx + b; // her x on screen
  const toFig = sim.fig.x - (o.x + b);
  const dir = toFig < 0 ? -1 : 1;
  const kissable = Math.abs(toFig) < KISS.NEAR;
  if (sim.reduce) kiss = kissable ? { t0: 0, dir } : null;
  else if (kissable && (!kiss || t - kiss.t0 > KISS.CYCLE)) kiss = { t0: t, dir };
  else if (kiss && t - kiss.t0 > KISS.CYCLE) kiss = null;
  const e = kiss ? (sim.reduce ? KISS.FLING : t - kiss.t0) : -1;
  // Poses: hand halfway up (1), at her lips (2), flung toward him (3), then back down past halfway.
  const step = e < 0 || e >= KISS.BACK ? 0
    : e < KISS.TO_LIPS / 2 ? 1 : e < KISS.HOLD ? 2 : e < (KISS.FLING + KISS.BACK) / 2 ? 3 : 1;
  // Otherwise the arm hangs at her side while she rocks the baby.
  wool(ctx, kiss && step ? `p${kiss.dir < 0 ? 'l' : 'r'}${step}` : `p${!sim.reduce && Math.sin(t * 2) > 0 ? 1 : 0}`, px, gy);
  ctx.save();
  // The heart: from her hand at the fling to the walker's head, homing in as he moves, then a pop.
  const f = kiss ? (sim.reduce ? 0.5 : (e - KISS.FLING + 0.04) / KISS.FLY) : -1;
  if (kiss && f > 0 && f < 1.25) {
    const d = kiss.dir;
    const from = { x: px + (d < 0 ? -22 : 9), y: gy - (d < 0 ? 54 : 52) };
    const to = { x: px + toFig, y: gy - 70 - sim.fig.y };
    const q = ease(Math.min(1, f));
    const lift = Math.sin(Math.min(1, f) * Math.PI) * 26; // rises in an arc
    const x = from.x + (to.x - from.x) * q + Math.sin(f * 9) * 2 * (1 - q);
    const y = from.y + (to.y - from.y) * q - lift;
    const pop = Math.max(0, (f - 1) / 0.25); // 0..1 after it arrives
    ctx.fillStyle = C.acc;
    ctx.globalAlpha *= 1 - pop;
    heart(ctx, x, y, 3.5 + Math.min(1, f * 3) * 3 + pop * 6 + Math.sin(f * 14) * 0.4 * (1 - pop));
  }
  ctx.restore();
}

export const drawHome: Drawer = (s, o, p) => {
  partner(s, p.sx, p.gy, o);
  p.L([[-28, 0, -28, -42, 0, -68, 28, -42, 28, 0], [-7, 0, -7, -20, 7, -20, 7, 0]]);
  for (const [which, dx, face, lag] of [[1, 54, 1, 0], [2, 100, -1, 0.4]]) {
    // each corgi barks at the walker when close, turning to face him
    const toFig = s.sim.fig.x - (o.x + dx);
    const close = Math.abs(toFig) < BARK.NEAR;
    const f = close && Math.abs(toFig) > 4 ? Math.sign(toFig) : face;
    corgi(s, which, p.sx + dx, p.gy, f, s.t + lag, close ? barkAt(s.t + lag, s.sim.reduce) : { open: 0, k: 0 });
  }
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
