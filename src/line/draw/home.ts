// Family: two parents holding hands (one cradling the baby, one waving as the figure
// comes near), a house about the figure's height, then two knee-high corgis.
import { near, SW, type Drawer, type Scene } from './kit.ts';

function corgi({ ctx, C }: Scene, x: number, gy: number, f: number, ms: number): void {
  // Long low body, short legs, big ears, wagging tail.
  const wag = Math.sin(ms / 120) * 3;
  const hop = Math.max(0, Math.sin(ms / 380)) * 1.5;
  ctx.save();
  ctx.translate(x, gy - hop);
  ctx.scale(f * 1.1, 1.1);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(7, -12); ctx.lineTo(9, -17); ctx.lineTo(11, -13); ctx.lineTo(13, -18);
  ctx.lineTo(14, -12); ctx.lineTo(18, -9); ctx.lineTo(9, -8); ctx.lineTo(8, -5); ctx.lineTo(-10, -5); ctx.closePath();
  ctx.moveTo(-7, -5); ctx.lineTo(-7, 0); ctx.moveTo(5, -5); ctx.lineTo(5, 0);
  ctx.moveTo(-10, -11); ctx.lineTo(-14, -15 + wag);
  ctx.stroke();
  ctx.restore();
}

/** A still stick person; arms are given as polylines from the shoulder, in object space. */
function person(s: Scene, x: number, gy: number, k: number, arms: number[][]): void {
  const { ctx, C } = s;
  const hip = gy - 25 * k, sh = gy - 44 * k, neck = gy - 49 * k;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6 * k, gy); ctx.lineTo(x, hip); ctx.lineTo(x + 6 * k, gy);
  ctx.moveTo(x, hip); ctx.lineTo(x, neck);
  for (const a of arms) {
    ctx.moveTo(x, sh);
    for (let i = 0; i < a.length; i += 2) ctx.lineTo(x + a[i], gy + a[i + 1]);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, neck - 7 * k, 7 * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The two parents and the baby, left of the house. */
function parents(s: Scene, sx: number, gy: number, o: Parameters<Drawer>[1]): void {
  const { ctx, C, sim, t } = s;
  const a = -94, b = -60, k = 0.94;
  const hands = (a + b) / 2;
  // Parent A waves once the figure is close; otherwise the free arm hangs.
  const wave = near(sim, o, 40);
  const sway = sim.reduce ? 0 : Math.sin(t * 7) * 3;
  const free = wave > 0.5 ? [-10, -50 * k, -12 + sway, -66 * k] : [-6, -36, -8, -27];
  person(s, sx + a, gy, k, [free, [hands - a, -28]]);
  // Parent B: one hand in A's, the other arm cradling the baby against the chest.
  person(s, sx + b, gy, 1, [[hands - b, -28], [6, -33, 21, -35]]);
  const rock = sim.reduce ? 0 : Math.sin(t * 2) * 0.6;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.2;
  ctx.beginPath();
  // Swaddled baby lying along the forearm, head toward the parent's shoulder.
  ctx.ellipse(sx + b + 17, gy - 40 + rock, 8, 4.5, -0.15, 0, Math.PI * 2);
  ctx.moveTo(sx + b + 12.5, gy - 45 + rock);
  ctx.arc(sx + b + 8, gy - 45 + rock, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export const drawHome: Drawer = (s, o, p) => {
  parents(s, p.sx, p.gy, o);
  p.L([[-28, 0, -28, -42, 0, -68, 28, -42, 28, 0], [-7, 0, -7, -20, 7, -20, 7, 0]]);
  const ms = s.t * 1000;
  corgi(s, p.sx + 54, p.gy, 1, ms);
  corgi(s, p.sx + 100, p.gy, -1, ms + 400);
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
