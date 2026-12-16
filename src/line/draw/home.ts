// Family: a partner cradling the baby (blowing the walker a kiss, a heart flying to him, as he
// comes near, so the walker completes the family), a house about the figure's height, then two knee-high corgis that bark at the walker.
import { near, SW, type Drawer, type Scene } from './kit.ts';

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

function corgi({ ctx, C }: Scene, x: number, gy: number, f: number, ms: number, b: { open: number; k: number }): void {
  // Long low body, short legs, big ears, wagging tail. Barking: the dog rears up on its back
  // legs, the head tips up, the jaw opens wide and orange sound arcs ripple out of the mouth.
  const bark = b.open;
  const wag = Math.sin(ms / (bark > 0 ? 50 : 120)) * 3;
  const hop = Math.max(0, Math.sin(ms / 380)) * 1.5 + bark * 2.5;
  ctx.save();
  ctx.translate(x, gy - hop);
  ctx.scale(f * 1.1, 1.1);
  ctx.translate(-7, 0); ctx.rotate(-0.12 * bark); ctx.translate(7, 0); // rear up, pivoting on the back legs
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.1;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(7, -12); ctx.lineTo(9, -17); ctx.lineTo(11, -13); ctx.lineTo(13, -18);
  if (bark > 0.02) {
    // open jaw: the snout tips up, the lower jaw drops
    ctx.lineTo(14, -12.5); ctx.lineTo(19, -11 - bark * 3); ctx.lineTo(12, -8.5); ctx.lineTo(18, -5 + bark * 2.5); ctx.lineTo(9, -7);
  } else {
    ctx.lineTo(14, -12); ctx.lineTo(18, -9); ctx.lineTo(9, -8);
  }
  ctx.lineTo(8, -5); ctx.lineTo(-10, -5); ctx.closePath();
  ctx.moveTo(-7, -5); ctx.lineTo(-7, 0);
  ctx.moveTo(5, -5); ctx.lineTo(5 + bark * 2, -bark * 2); // front paws lift
  ctx.moveTo(-10, -11); ctx.lineTo(-14, -15 + wag);
  ctx.stroke();
  if (bark > 0.02) {
    // sound arcs rippling out of the mouth: each bark sends two out, fading as they go
    ctx.strokeStyle = C.acc;
    ctx.lineWidth = SW / 1.2;
    ctx.beginPath();
    for (const lag of [0, 0.3]) {
      const q = Math.max(0, Math.min(1, (b.k - lag) / 0.7));
      if (q <= 0 || q >= 1) continue;
      const r = 5 + q * 12;
      ctx.moveTo(19 + Math.cos(-0.7) * r, -9 + Math.sin(-0.7) * r);
      ctx.arc(19, -9, r, -0.7, 0.7);
    }
    ctx.globalAlpha *= Math.min(1, bark * 1.6);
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

/** The partner blows the walker a kiss when he comes near: her free hand goes to her lips
 * (TO_LIPS of the way through), holds, flings out toward him (FLING), then a heart flies from
 * her hand to his head over FLY s and pops. One kiss per CYCLE s while he's within NEAR px of her. */
const KISS = { NEAR: 170, CYCLE: 3, TO_LIPS: 0.3, HOLD: 0.7, FLING: 0.84, BACK: 1.3, FLY: 1.25 };
let kiss: { t0: number; dir: number } | null = null;

const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
const lerp = (a: number[], b: number[], q: number) => a.map((v, i) => v + (b[i] - v) * q);

/** A small filled heart centred at (x, y), r about half its width. */
function heart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.75, y - r * 1.45, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.75, y - r * 1.45, x + r * 1.7, y - r * 0.15, x, y + r * 0.95);
  ctx.fill();
}

/** The partner holding the baby, left of the house. */
function partner(s: Scene, sx: number, gy: number, o: Parameters<Drawer>[1]): void {
  const { ctx, C, sim, t } = s;
  const b = -60;
  const px = sx + b; // her x on screen
  const close = near(sim, o, 40) > 0.5;
  const toFig = sim.fig.x - (o.x + b);
  const dir = toFig < 0 ? -1 : 1;
  const kissable = Math.abs(toFig) < KISS.NEAR;
  // Without a kiss on, she waves once the figure is close; otherwise the free arm hangs.
  const sway = sim.reduce ? 0 : Math.sin(t * 7) * 3;
  const rest = close ? [-10, -50, -12 + sway, -66] : [-6, -36, -8, -27];
  if (sim.reduce) kiss = kissable ? { t0: 0, dir } : null;
  else if (kissable && (!kiss || t - kiss.t0 > KISS.CYCLE)) kiss = { t0: t, dir };
  else if (kiss && t - kiss.t0 > KISS.CYCLE) kiss = null;
  const e = kiss ? (sim.reduce ? KISS.FLING : t - kiss.t0) : -1;
  let free = rest;
  if (kiss && e >= 0 && e < KISS.BACK) {
    const d = kiss.dir;
    const lips = [d * 6 - 6, -38, d * 9, -53]; // elbow, then fingertips just in front of her mouth
    const out = d < 0 ? [-13, -50, -24, -61] : [0, -52, 12, -64]; // flung toward him
    if (e < KISS.TO_LIPS) free = lerp(rest, lips, ease(e / KISS.TO_LIPS));
    else if (e < KISS.HOLD) free = lips;
    else if (e < KISS.FLING) free = lerp(lips, out, ease((e - KISS.HOLD) / (KISS.FLING - KISS.HOLD)));
    else free = lerp(out, rest, ease((e - KISS.FLING) / (KISS.BACK - KISS.FLING)));
  }
  person(s, px, gy, 1, [free, [6, -33, 21, -35]], { dress: true, hair: true });
  const rock = sim.reduce ? 0 : Math.sin(t * 2) * 0.6;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.2;
  ctx.beginPath();
  // Swaddled baby lying along the forearm, head toward the partner's shoulder.
  ctx.ellipse(px + 17, gy - 40 + rock, 8, 4.5, -0.15, 0, Math.PI * 2);
  ctx.moveTo(px + 12.5, gy - 45 + rock);
  ctx.arc(px + 8, gy - 45 + rock, 4.5, 0, Math.PI * 2);
  ctx.stroke();
  // The heart: from her hand at the fling to the walker's head, homing in as he moves, then a pop.
  const f = kiss ? (sim.reduce ? 0.5 : (e - KISS.FLING + 0.04) / KISS.FLY) : -1;
  if (kiss && f > 0 && f < 1.25) {
    const d = kiss.dir;
    const from = { x: px + (d < 0 ? -24 : 12), y: gy - (d < 0 ? 61 : 64) };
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
  const ms = s.t * 1000;
  for (const [dx, face, lag] of [[54, 1, 0], [100, -1, 0.4]]) {
    // each corgi barks at the walker when close, turning to face him
    const toFig = s.sim.fig.x - (o.x + dx);
    const close = Math.abs(toFig) < BARK.NEAR;
    const f = close && Math.abs(toFig) > 4 ? Math.sign(toFig) : face;
    corgi(s, p.sx + dx, p.gy, f, ms + lag * 1000, close ? barkAt(s.t + lag, s.sim.reduce) : { open: 0, k: 0 });
  }
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
