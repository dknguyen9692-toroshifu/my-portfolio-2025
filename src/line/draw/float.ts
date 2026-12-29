// Hidden moments: two rings floating above the line. Jump into them to find them;
// found rings turn orange and reveal their caption. On a wedding float, finding the rings
// also brings in the bride beside them and puts the walking figure in a tuxedo (figure.ts);
// the bride hops for joy and tosses her bouquet, little hearts popping up as she catches it.
import { heart, near, type Drawer, type Scene } from './kit.ts';
import { cast } from '../cast.ts';

/** Caption fade-in rate once found (prototype: 0.04 per 60 Hz frame). */
const SEEN_RATE = 2.4;
/** The bride stands this far left of the rings. */
const BRIDE_X = -46;

/** The bride's toss, every CYCLE s from when the rings are found: she dips (to DIP s), hops with
 * both arms up and throws the bouquet (UP), it spins up and falls back into her hands (CATCH),
 * hearts pop up from her (HEARTS s long), and her arms come down by REST. */
const TOSS = { CYCLE: 3.4, DIP: 0.22, UP: 0.42, CATCH: 1.25, REST: 1.6, HEARTS: 1.1, HIGH: 46 };
const foundAt = new Map<string, number>();

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

/** The bride: a torn-paper figure in a veil and full-length gown, with a bouquet. `e` is seconds
 * into the current toss (negative: standing still). */
function bride({ ctx, C }: Scene, x: number, gy: number, e: number): void {
  // pose: crouch before the hop, a hop with arms up, a bounce on the catch
  const dip = e >= 0 && e < TOSS.UP ? Math.sin(Math.min(1, e / TOSS.UP) * Math.PI) * (e < TOSS.DIP ? 2.5 : -2) : 0;
  const hopQ = (e - TOSS.DIP) / 0.5;
  const hop = hopQ > 0 && hopQ < 1 ? Math.sin(hopQ * Math.PI) * 9 : 0;
  const bounceQ = (e - TOSS.CATCH) / 0.25;
  const bounce = bounceQ > 0 && bounceQ < 1 ? Math.sin(bounceQ * Math.PI) * 2.5 : 0;
  const arms = e < TOSS.DIP ? 0 : e < TOSS.UP ? ease((e - TOSS.DIP) / (TOSS.UP - TOSS.DIP)) : e < TOSS.CATCH ? 1 : 1 - ease((e - TOSS.CATCH) / (TOSS.REST - TOSS.CATCH));
  const lift = hop + bounce;
  const Y = (dy: number) => gy + dy - lift;
  const mix = (a: number, b: number) => a + (b - a) * arms;
  ctx.save();
  cast(ctx, `b${arms < 0.3 ? 0 : arms < 0.8 ? 1 : 2}`, x, Y(0), { drop: lift, tall: 1 - Math.max(0, dip) * 0.02 });
  // bouquet: in her hand, or spinning up and back down between the throw and the catch
  let bx = x + mix(9.5, 19.5), by = Y(mix(-33, -58)), spin = 0;
  if (e > TOSS.UP && e < TOSS.CATCH) {
    const q = (e - TOSS.UP) / (TOSS.CATCH - TOSS.UP);
    by = Y(-58) - Math.sin(q * Math.PI) * TOSS.HIGH;
    bx = x + 19.5 - Math.sin(q * Math.PI) * 6;
    spin = q * Math.PI * 4;
  }
  cast(ctx, 'bq', bx, by, { rot: spin, shadow: 0 });
  // hearts popping up from her as she catches it
  const h = (e - TOSS.CATCH) / TOSS.HEARTS;
  if (h > 0 && h < 1) {
    ctx.fillStyle = C.acc;
    const base = ctx.globalAlpha;
    for (const [dx, delay, r] of [[-10, 0, 4], [0, 0.12, 5], [11, 0.24, 3.8]]) {
      const k = (h - delay) / (1 - 0.24);
      if (k <= 0 || k >= 1) continue;
      ctx.globalAlpha = base * Math.sin(k * Math.PI);
      heart(ctx, x + dx + Math.sin(k * 8 + dx) * 2, Y(-78) - k * 26, r * (0.6 + 0.4 * Math.min(1, k * 4)));
    }
  }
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
      if (!foundAt.has(o.id)) foundAt.set(o.id, t);
      // the first toss starts as she fades in, then one every TOSS.CYCLE s (still with reduced motion)
      const since = t - (foundAt.get(o.id) ?? t) - 0.25;
      bride(s, p.sx + BRIDE_X, p.gy, sim.reduce || since < 0 ? -1 : since % TOSS.CYCLE);
      ctx.restore();
    }
    p.story(-fy + 9, seen, [o.title, o.meta].filter(Boolean).join(' · '));
  } else {
    ctx.globalAlpha = near(sim, o, 40) * 0.7;
    p.text(touchy ? ui.tapJump : ui.jump, 0, fy + 34, 14, C.mute);
    ctx.globalAlpha = 1;
  }
};
