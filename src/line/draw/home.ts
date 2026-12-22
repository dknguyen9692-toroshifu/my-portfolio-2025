// Family: a partner cradling the baby (blowing the walker a kiss, a heart flying to him, as he
// comes near, so the walker completes the family) and a paper house about the figure's height. The two
// corgis beside it are drawn by dogs.ts, since they come along. The partner is also at the end (contact.ts).
import { waving } from '../figure.ts';
import { TONE, box, disc, heart, near, type Drawer, type Scene } from './kit.ts';
import { wool } from '../wool.ts';

/** The partner blows the walker a kiss when he comes near: her free hand goes to her lips
 * (TO_LIPS of the way through), holds, flings out toward him (FLING), then a heart flies from
 * her hand to his head over FLY s and pops. One kiss per CYCLE s while he's within NEAR px of her. */
const KISS = { NEAR: 170, CYCLE: 3, TO_LIPS: 0.3, HOLD: 0.7, FLING: 0.84, BACK: 1.3, FLY: 1.25 };
let kiss: { t0: number; dir: number } | null = null;

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

/** The partner holding the baby, standing at world x `at`. When he waves goodbye, so does she. */
export function partner(s: Scene, at: number, gy: number): void {
  const { ctx, C, sim, t } = s;
  const px = at - sim.camX;
  const toFig = sim.fig.x - at;
  if (waving() && Math.abs(toFig) < KISS.NEAR) {
    kiss = null;
    wool(ctx, sim.reduce || Math.floor(t * 4) % 2 ? 'pw1' : 'pw2', px, gy);
    return;
  }
  const dir = toFig < 0 ? -1 : 1;
  const kissable = Math.abs(toFig) < KISS.NEAR;
  if (sim.reduce) kiss = kissable ? { t0: 0, dir } : null;
  else if (kissable && (!kiss || t - kiss.t0 > KISS.CYCLE)) kiss = { t0: t, dir };
  else if (kiss && t - kiss.t0 > KISS.CYCLE) kiss = null;
  const e = kiss ? (sim.reduce ? KISS.FLING : t - kiss.t0) : -1;
  // Poses: hand halfway up (1), at her lips (2), flung toward him (3), then back down past halfway.
  const step = e < 0 || e >= KISS.BACK ? 0
    : e < KISS.TO_LIPS / 2 ? 1 : e < KISS.HOLD ? 2 : e < (KISS.FLING + KISS.BACK) / 2 ? 3 : 1;
  // Otherwise both arms cradle the baby while she rocks it.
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

/** She stands this far from the house's middle. */
const PARTNER = -60;

export const drawHome: Drawer = (s, o, p) => {
  partner(s, o.x + PARTNER, p.gy);
  p.cut(TONE.DEEP, [box(13, -66, 7, 20)]); // chimney
  p.cut(TONE.SOFT, [[-27, 0, -27, -42, 0, -66, 27, -42, 27, 0]]);
  p.cut(TONE.DEEP, [[-34, -39, 0, -70, 34, -39, 29.5, -35, 0, -61.5, -29.5, -35]]);
  p.cut(TONE.HOLE, [box(-7, -22, 14, 22), disc(0, -41, 5)], { rough: 0.3 });
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
