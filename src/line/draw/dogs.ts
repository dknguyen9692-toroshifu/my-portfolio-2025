// The two corgis, one red and one sable. They wait by the house, barking as the walker comes up; once
// he has walked past they come along: trotting behind him, turning when he does, sitting when he
// stops. At the wedding they wait outside the picture. Drawing only, outside the tested physics.
import { dip } from '../physics.ts';
import { CULL, SW, type Scene } from './kit.ts';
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

/** A knee-high corgi waiting by the house, tail wagging. Barking: it rears back, jaw open, and orange sound arcs ripple out. */
function waiting({ ctx, C, sim }: Scene, which: number, x: number, gy: number, f: number, t: number, b: { open: number; k: number }): void {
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

/** Following: a dog joins once he is PAST px beyond it, keeps its own gap behind him, closes in at
 * CHASE px/s per px (up to MAX), sits after SIT s at rest, and shuffles clear when he stops within
 * ROOM px short of its gap. STEP px of ground to each of the trot's four frames. */
const FOLLOW = { PAST: 24, CHASE: 7, MAX: 820, GRIP: 9, SIT: 0.7, ROOM: 12, STEP: 9, MOVING: 24 };
/** Once the bride is there they keep out of the picture, this far either side of the rings. */
const WEDDING = { LEFT: 96, RIGHT: 58 };
/** Coming back out of a door further along than this past the house, they're already with him. */
const BEYOND = 140;

interface Dog { which: number; home: number; face: number; lag: number; gap: number; x: number; v: number; f: number; walked: number; rest: number; joined: boolean }
const dogs: Dog[] = [
  { which: 1, home: 54, face: 1, lag: 0, gap: 48 },
  { which: 2, home: 100, face: -1, lag: 0.4, gap: 88 },
].map((d) => ({ ...d, x: NaN, v: 0, f: d.face, walked: 0, rest: 0, joined: false }));

/** Where a dog that has joined wants to be. */
function spot(s: Scene, d: Dog): number {
  const { fig, found } = s.sim;
  const off = fig.x - d.x;
  const side = Math.sign(off) || 1;
  // close enough already: stay put, unless he has stopped on top of it
  const near = Math.abs(off) < d.gap;
  let to = near && (Math.abs(off) > d.gap - FOLLOW.ROOM || fig.idle < 0.5) ? d.x : fig.x - side * d.gap;
  const wed = s.world.floats.find((o) => o.wedding);
  if (wed && found.has(wed.id)) {
    const more = d.gap - dogs[0].gap;
    const lo = wed.x - WEDDING.LEFT - more, hi = wed.x + WEDDING.RIGHT + more;
    if (to > lo && to < hi) to = d.x < wed.x ? lo : hi;
  }
  return Math.max(s.world.minX - 20, to);
}

export function drawDogs(s: Scene, by: number): void {
  const { ctx, sim, world, t, dt, W } = s;
  const house = world.stops.find((o) => o.type === 'home');
  if (!house) return;
  ctx.setLineDash([]);
  for (const d of dogs.slice().reverse()) {
    if (Number.isNaN(d.x)) {
      d.joined = sim.fig.x > house.x + BEYOND;
      d.x = d.joined ? sim.fig.x - d.gap : house.x + d.home;
    }
    if (!d.joined && sim.fig.x > d.x + FOLLOW.PAST) d.joined = true;
    if (d.joined) {
      const want = Math.max(-FOLLOW.MAX, Math.min(FOLLOW.MAX, (spot(s, d) - d.x) * FOLLOW.CHASE));
      d.v += (want - d.v) * Math.min(1, dt * FOLLOW.GRIP);
      d.x += d.v * dt;
      d.walked += Math.abs(d.v) * dt;
    }
    const moving = Math.abs(d.v) > FOLLOW.MOVING;
    d.rest = moving ? 0 : d.rest + dt;
    const x = d.x - sim.camX;
    if (x < -CULL || x > W + CULL) continue;
    const gy = by + dip(sim, d.x);
    const toFig = sim.fig.x - d.x;
    if (!d.joined) {
      // barks at him when he's close, turning to face him
      const close = Math.abs(toFig) < BARK.NEAR;
      const f = close && Math.abs(toFig) > 4 ? Math.sign(toFig) : d.face;
      waiting(s, d.which, x, gy, f, t + d.lag, close ? barkAt(t + d.lag, sim.reduce) : { open: 0, k: 0 });
      continue;
    }
    if (moving) d.f = Math.sign(d.v);
    else if (Math.abs(toFig) > 4) d.f = Math.sign(toFig);
    const step = Math.floor(d.walked / FOLLOW.STEP);
    const wag = sim.reduce ? 0 : Math.floor((t + d.lag) * 5) % 2;
    const pose = moving ? `t${step % 4}` : d.rest > FOLLOW.SIT ? `s${wag}` : wag;
    const hop = moving && step % 2 ? 1.2 : 0;
    wool(ctx, `c${d.which}${pose}`, x, gy - hop, { flip: d.f < 0, scale: DOG.SCALE, drop: hop });
  }
}
