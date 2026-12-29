// A stack of three paper books, and a younger Khiem beside it on graduation day, cut from torn paper:
// cap and gown, diploma held up. As the
// walker comes by, the graduate jumps and clicks their heels, twice.
import { TONE, box, near, SW, type Drawer, type Scene } from './kit.ts';
import { cast } from '../cast.ts';

/** When the walker comes within NEAR px the graduate does HOPS heel-click jumps, each HOP s,
 * pumping the diploma, the mortarboard bouncing; once per pass (re-armed past RESET px). */
const CHEER = { NEAR: 150, RESET: 300, HOPS: 2, HOP: 0.55, HIGH: 11 };
let cheerAt = -1;
let armed = true;

/** His size beside the walker, a little smaller, and where the mortarboard sits (before scaling). */
const GRAD = { SCALE: 0.92, CAP: 82 };

/** The graduate in gown and mortarboard, diploma raised.
 * `e` is seconds into the cheer (negative: standing). */
function graduate({ ctx, C }: Scene, x: number, gy: number, e: number): void {
  const n = e >= 0 ? Math.floor(e / CHEER.HOP) : -1;
  const q = n >= 0 && n < CHEER.HOPS ? (e - n * CHEER.HOP) / CHEER.HOP : -1; // 0..1 through this hop
  const air = q >= 0 ? Math.sin(q * Math.PI) : 0;
  const hop = air * CHEER.HIGH;
  const kick = q >= 0 ? Math.sin(Math.min(1, q * 1.4) * Math.PI) : 0; // heels out and together, landing a beat early
  const cap = q >= 0 ? Math.max(0, Math.sin((q - 0.15) / 0.85 * Math.PI)) * 6 : 0; // the cap lags the hop
  const k = GRAD.SCALE;
  cast(ctx, `g${kick < 0.3 ? 0 : kick < 0.75 ? 1 : 2}`, x, gy - hop, { scale: k, drop: hop });
  // the mortarboard bounces up off his head and settles back
  cast(ctx, 'gc', x, gy - hop - GRAD.CAP * k - cap, { scale: k, rot: -cap * 0.03, shadow: 0 });
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineCap = 'round';
  // the click: short marks at the heels as they meet
  if (kick > 0.85) {
    ctx.globalAlpha *= (kick - 0.85) / 0.15;
    ctx.beginPath();
    const cx = x + 18, cy = gy - hop - 9;
    for (const a of [-0.9, -0.1, 0.7]) { ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); ctx.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); }
    ctx.lineWidth = SW / 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

export const drawBooks: Drawer = (s, o, p) => {
  const d = Math.abs(s.sim.fig.x - (o.x - 58));
  if (d > CHEER.RESET) armed = true;
  if (armed && d < CHEER.NEAR && !s.sim.reduce) { armed = false; cheerAt = s.t; }
  const e = cheerAt >= 0 ? s.t - cheerAt : -1;
  if (e > CHEER.HOPS * CHEER.HOP) cheerAt = -1;
  graduate(s, p.sx - 58, p.gy, e);
  // each a cover with its pages showing at one end
  for (const [x, y, w, k, end] of [[-20, -10.5, 40, TONE.DEEP, 1], [-16, -20.5, 34, TONE.SOFT, -1], [-22, -30.5, 38, TONE.MID, 1]]) {
    p.cut(k, [box(x, y, w, 10.5)]);
    p.cut(TONE.HOLE, [box(end > 0 ? x + w - 9 : x - 1, y + 2.8, 10, 5)], { rough: 0.2 });
  }
  p.below(o.title, o.meta);
  p.story(40, near(s.sim, o, 40), o.story, o.story2);
};
