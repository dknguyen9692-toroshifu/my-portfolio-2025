// Family: a partner cradling the baby (waving as the figure comes near, so the walker
// completes the family), a house about the figure's height, then two knee-high corgis that bark at the walker.
import { near, SW, type Drawer, type Scene } from './kit.ts';

/** Corgis bark at the walker within NEAR px: two quick barks, then a breath (CYCLE s). */
const BARK = { NEAR: 60, CYCLE: 1.1, ONE: 0.16, GAP: 0.3 };

/** 0..1: how far a bark is open at time t (two barks per cycle); held open with reduced motion. */
function barkAt(t: number, reduce: boolean): number {
  if (reduce) return 1;
  const c = t % BARK.CYCLE;
  for (const at of [0, BARK.GAP]) {
    const k = (c - at) / BARK.ONE;
    if (k >= 0 && k <= 1) return Math.sin(k * Math.PI);
  }
  return 0;
}

function corgi({ ctx, C }: Scene, x: number, gy: number, f: number, ms: number, bark: number): void {
  // Long low body, short legs, big ears, wagging tail; barking opens the mouth and throws lines.
  const wag = Math.sin(ms / (bark > 0 ? 60 : 120)) * 3;
  const hop = Math.max(0, Math.sin(ms / 380)) * 1.5 + bark * 1.5;
  ctx.save();
  ctx.translate(x, gy - hop);
  ctx.scale(f * 1.1, 1.1);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.1;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(7, -12); ctx.lineTo(9, -17); ctx.lineTo(11, -13); ctx.lineTo(13, -18);
  if (bark > 0) {
    // open jaw: upper snout tilts up, lower jaw drops
    ctx.lineTo(14, -12.5); ctx.lineTo(18, -10.5 - bark); ctx.lineTo(12, -8.5); ctx.lineTo(17, -5.5 + bark); ctx.lineTo(9, -7);
  } else {
    ctx.lineTo(14, -12); ctx.lineTo(18, -9); ctx.lineTo(9, -8);
  }
  ctx.lineTo(8, -5); ctx.lineTo(-10, -5); ctx.closePath();
  ctx.moveTo(-7, -5); ctx.lineTo(-7, 0); ctx.moveTo(5, -5); ctx.lineTo(5, 0);
  ctx.moveTo(-10, -11); ctx.lineTo(-14, -15 + wag);
  ctx.stroke();
  if (bark > 0.05) {
    // bark lines fanning out from the mouth
    ctx.lineWidth = SW / 1.4;
    ctx.globalAlpha *= bark;
    ctx.beginPath();
    for (const a of [-0.7, -0.05, 0.6]) {
      const r0 = 4 + bark * 2, r1 = 10 + bark * 4;
      ctx.moveTo(19 + Math.cos(a) * r0, -8 + Math.sin(a) * r0);
      ctx.lineTo(19 + Math.cos(a) * r1, -8 + Math.sin(a) * r1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A still stick person; arms are given as polylines from the shoulder, in object space. */
function person(s: Scene, x: number, gy: number, k: number, arms: number[][], look: { dress?: boolean; hair?: boolean } = {}): void {
  const { ctx, C } = s;
  const hip = gy - 25 * k, sh = gy - 44 * k, neck = gy - 49 * k;
  const head = { x, y: neck - 7 * k, r: 7 * k };
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (look.dress) {
    // A-line dress from the waist to just below the knee, legs beneath it.
    const waist = gy - 30 * k, hem = gy - 11 * k;
    ctx.moveTo(x, neck); ctx.lineTo(x, waist);
    ctx.moveTo(x - 2 * k, waist); ctx.lineTo(x - 10 * k, hem); ctx.lineTo(x + 10 * k, hem); ctx.lineTo(x + 2 * k, waist); ctx.closePath();
    ctx.moveTo(x - 4 * k, hem); ctx.lineTo(x - 5 * k, gy);
    ctx.moveTo(x + 4 * k, hem); ctx.lineTo(x + 5 * k, gy);
  } else {
    ctx.moveTo(x - 6 * k, gy); ctx.lineTo(x, hip); ctx.lineTo(x + 6 * k, gy);
    ctx.moveTo(x, hip); ctx.lineTo(x, neck);
  }
  for (const a of arms) {
    ctx.moveTo(x, sh);
    for (let i = 0; i < a.length; i += 2) ctx.lineTo(x + a[i], gy + a[i + 1]);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2);
  if (look.hair) {
    // Shoulder-length hair: falls from the crown past each side of the face.
    for (const side of [-1, 1]) {
      ctx.moveTo(head.x, head.y - head.r);
      ctx.quadraticCurveTo(head.x + side * (head.r + 5 * k), head.y - head.r, head.x + side * (head.r + 2.5 * k), head.y + 9 * k);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** The partner holding the baby, left of the house. */
function partner(s: Scene, sx: number, gy: number, o: Parameters<Drawer>[1]): void {
  const { ctx, C, sim, t } = s;
  const b = -60;
  // Waves once the figure is close; otherwise the free arm hangs.
  const sway = sim.reduce ? 0 : Math.sin(t * 7) * 3;
  const free = near(sim, o, 40) > 0.5 ? [-10, -50, -12 + sway, -66] : [-6, -36, -8, -27];
  person(s, sx + b, gy, 1, [free, [6, -33, 21, -35]], { dress: true, hair: true });
  const rock = sim.reduce ? 0 : Math.sin(t * 2) * 0.6;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.2;
  ctx.beginPath();
  // Swaddled baby lying along the forearm, head toward the partner's shoulder.
  ctx.ellipse(sx + b + 17, gy - 40 + rock, 8, 4.5, -0.15, 0, Math.PI * 2);
  ctx.moveTo(sx + b + 12.5, gy - 45 + rock);
  ctx.arc(sx + b + 8, gy - 45 + rock, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export const drawHome: Drawer = (s, o, p) => {
  partner(s, p.sx, p.gy, o);
  p.L([[-28, 0, -28, -42, 0, -68, 28, -42, 28, 0], [-7, 0, -7, -20, 7, -20, 7, 0]]);
  const ms = s.t * 1000;
  for (const [dx, face, lag] of [[54, 1, 0], [100, -1, 0.4]]) {
    // each corgi barks at the walker when close, turning to face him
    const toFig = s.sim.fig.x - (o.x + dx);
    const close = Math.abs(toFig) < BARK.NEAR;
    const f = close && Math.abs(toFig) > 4 ? Math.sign(toFig) : face;
    corgi(s, p.sx + dx, p.gy, f, ms + lag * 1000, close ? barkAt(s.t + lag, s.sim.reduce) : 0);
  }
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
