// A stack of three books, and the graduate beside it: cap and gown, diploma held up. As the
// walker comes by, the graduate jumps and clicks their heels, twice.
import { near, SW, type Drawer, type Scene } from './kit.ts';

/** When the walker comes within NEAR px the graduate does HOPS heel-click jumps, each HOP s,
 * pumping the diploma, the mortarboard bouncing; once per pass (re-armed past RESET px). */
const CHEER = { NEAR: 150, RESET: 300, HOPS: 2, HOP: 0.55, HIGH: 11 };
let cheerAt = -1;
let armed = true;

/** Graduation day: a stick figure in gown and mortarboard, diploma raised (tassel in the accent).
 * `e` is seconds into the cheer (negative: standing). */
function graduate({ ctx, C }: Scene, x: number, gy: number, e: number): void {
  const n = e >= 0 ? Math.floor(e / CHEER.HOP) : -1;
  const q = n >= 0 && n < CHEER.HOPS ? (e - n * CHEER.HOP) / CHEER.HOP : -1; // 0..1 through this hop
  const air = q >= 0 ? Math.sin(q * Math.PI) : 0;
  const hop = air * CHEER.HIGH;
  const kick = q >= 0 ? Math.sin(Math.min(1, q * 1.4) * Math.PI) : 0; // heels out and together, landing a beat early
  const pump = q >= 0 ? air : 0;
  const cap = q >= 0 ? Math.max(0, Math.sin((q - 0.15) / 0.85 * Math.PI)) * 6 : 0; // the cap lags the hop
  const y = (dy: number) => gy + dy - hop;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // gown: narrow at the shoulders, flared to mid-shin; legs below the hem, kicked out to the
  // side for the heel click
  ctx.moveTo(x - 5, y(-44)); ctx.lineTo(x - 12, y(-9)); ctx.lineTo(x + 12, y(-9)); ctx.lineTo(x + 5, y(-44)); ctx.closePath();
  ctx.moveTo(x - 4, y(-9)); ctx.lineTo(x - 5 + kick * 14, y(0 - kick * 4));
  ctx.moveTo(x + 4, y(-9)); ctx.lineTo(x + 5 + kick * 6, y(0 - kick * 4));
  // neck, the arm at the side, and the arm holding the diploma up (pumped higher in the air)
  ctx.moveTo(x, y(-44)); ctx.lineTo(x, y(-49));
  ctx.moveTo(x - 4, y(-42)); ctx.lineTo(x - 12 - pump * 3, y(-33 - pump * 8)); ctx.lineTo(x - 16 - pump * 4, y(-25 - pump * 20));
  const hx = x + 21 + pump * 2, hy = -56 - pump * 9;
  ctx.moveTo(x + 4, y(-42)); ctx.lineTo(x + 14, y(-47 - pump * 6)); ctx.lineTo(hx, y(hy));
  // rolled diploma, held out and up
  const dx = hx - (x + 21), dy = hy + 56;
  ctx.moveTo(x + 17 + dx, y(-63 + dy)); ctx.lineTo(x + 27 + dx, y(-55 + dy));
  ctx.moveTo(x + 19 + dx, y(-65 + dy)); ctx.lineTo(x + 29 + dx, y(-57 + dy));
  ctx.moveTo(x + 17 + dx, y(-63 + dy)); ctx.lineTo(x + 19 + dx, y(-65 + dy));
  ctx.moveTo(x + 27 + dx, y(-55 + dy)); ctx.lineTo(x + 29 + dx, y(-57 + dy));
  ctx.stroke();
  // head and mortarboard (bouncing up off the head and settling back)
  ctx.beginPath();
  ctx.arc(x, y(-56), 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y(-63 - cap));
  ctx.rotate(-cap * 0.03);
  ctx.beginPath();
  ctx.moveTo(-7, 2); ctx.lineTo(-6, -2); ctx.lineTo(6, -2); ctx.lineTo(7, 2);
  ctx.moveTo(-13, -3); ctx.lineTo(0, -7); ctx.lineTo(13, -3); ctx.lineTo(0, 0); ctx.closePath();
  ctx.stroke();
  // tassel
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  ctx.moveTo(0, -3.5); ctx.lineTo(-11, -2); ctx.lineTo(-11 - cap * 0.4, 7 - cap * 0.6);
  ctx.stroke();
  ctx.restore();
  // the click: short marks at the heels as they meet
  if (kick > 0.85) {
    ctx.globalAlpha *= (kick - 0.85) / 0.15;
    ctx.beginPath();
    const cx = x + 10, cy = y(-4);
    for (const a of [-2.4, -1.57, -0.7]) { ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); ctx.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); }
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
  p.R(-20, -10, 40, 10);
  p.R(-16, -20, 34, 10);
  p.R(-22, -30, 38, 10);
  p.below(o.title, o.meta);
  p.story(40, near(s.sim, o, 40), o.story, o.story2);
};
