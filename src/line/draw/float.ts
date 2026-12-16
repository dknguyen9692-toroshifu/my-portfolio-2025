// Hidden moments: two rings floating above the line. Jump into them to find them;
// found rings turn orange and reveal their caption. On a wedding float, finding the rings
// also brings in the bride beside them and puts the walking figure in a tuxedo (figure.ts);
// the bride hops for joy and tosses her bouquet, little hearts popping up as she catches it.
import { heart, near, SW, type Drawer, type Scene } from './kit.ts';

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

/** The bride: long hair, a veil, a full-length gown, and a bouquet (accent). `e` is seconds
 * into the current toss (negative: standing still). */
function bride({ ctx, C }: Scene, x: number, gy: number, e: number): void {
  // pose: crouch before the hop, a hop with arms up, a bounce on the catch
  const dip = e >= 0 && e < TOSS.UP ? Math.sin(Math.min(1, e / TOSS.UP) * Math.PI) * (e < TOSS.DIP ? 2.5 : -2) : 0;
  const hopQ = (e - TOSS.DIP) / 0.5;
  const hop = hopQ > 0 && hopQ < 1 ? Math.sin(hopQ * Math.PI) * 9 : 0;
  const bounceQ = (e - TOSS.CATCH) / 0.25;
  const bounce = bounceQ > 0 && bounceQ < 1 ? Math.sin(bounceQ * Math.PI) * 2.5 : 0;
  const arms = e < TOSS.DIP ? 0 : e < TOSS.UP ? ease((e - TOSS.DIP) / (TOSS.UP - TOSS.DIP)) : e < TOSS.CATCH ? 1 : 1 - ease((e - TOSS.CATCH) / (TOSS.REST - TOSS.CATCH));
  const lift = hop + bounce - Math.max(0, dip);
  const Y = (dy: number) => gy + dy - lift;
  const mix = (a: number, b: number) => a + (b - a) * arms;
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
  // arms: at rest one at the side and one holding the bouquet in front; both thrown up for the toss
  ctx.moveTo(x, Y(-44)); ctx.lineTo(x + mix(-6, -9), Y(mix(-36, -53))); ctx.lineTo(x + mix(-7, -17), Y(mix(-28, -64)));
  ctx.moveTo(x, Y(-44)); ctx.lineTo(x + mix(7, 9), Y(mix(-37, -53))); ctx.lineTo(x + mix(11, 17), Y(mix(-33, -64)));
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
  // bouquet: in her hand, or spinning up and back down between the throw and the catch
  let bx = x + mix(12, 18), by = Y(mix(-33, -67)), spin = 0;
  if (e > TOSS.UP && e < TOSS.CATCH) {
    const q = (e - TOSS.UP) / (TOSS.CATCH - TOSS.UP);
    by = Y(-67) - Math.sin(q * Math.PI) * TOSS.HIGH;
    bx = x + 18 - Math.sin(q * Math.PI) * 6;
    spin = q * Math.PI * 4;
  }
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  for (const [ox, oy] of [[0, -2], [3, 2], [-2, 2.5]]) {
    const rx = bx + ox * Math.cos(spin) - oy * Math.sin(spin), ry = by + ox * Math.sin(spin) + oy * Math.cos(spin);
    ctx.moveTo(rx + 2.6, ry);
    ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
  }
  ctx.stroke();
  // hearts popping up from her as she catches it
  const h = (e - TOSS.CATCH) / TOSS.HEARTS;
  if (h > 0 && h < 1) {
    ctx.fillStyle = C.acc;
    const base = ctx.globalAlpha;
    for (const [dx, delay, r] of [[-10, 0, 4], [0, 0.12, 5], [11, 0.24, 3.8]]) {
      const k = (h - delay) / (1 - 0.24);
      if (k <= 0 || k >= 1) continue;
      ctx.globalAlpha = base * Math.sin(k * Math.PI);
      heart(ctx, x + dx + Math.sin(k * 8 + dx) * 2, Y(-70) - k * 26, r * (0.6 + 0.4 * Math.min(1, k * 4)));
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
    p.text(touchy ? ui.tapJump : ui.jump, 0, fy + 34, 12, C.mute);
    ctx.globalAlpha = 1;
  }
};
