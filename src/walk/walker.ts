// Him, the two corgis and the camera: everything that moves, and nothing that draws. Slow and
// weighty on purpose: no springs or bounces, and the ground covered matches the stride, so feet never slip.
import people from './data/people.json' with { type: 'json' };
import { clamp, END, lerp, LENGTH, RINGS, soft, START } from './places.ts';

/** His height on the stage. */
export const TALL = 142;
export const PACE = { WALK: 215, RUN: 400, SPRINT: 640, GRIP: 7, JUMP: 430, FALL: 1250 } as const;
/** Ground covered by one full stride. */
const CYCLE = ((2 * people.stride) / 0.58) * TALL;
/** After this many seconds standing still he turns to look at the view, then sits down. */
export const REST = { LOOK: 7, SIT: 13 } as const;
/** At a door: he turns to it as the light comes up; the page changes after LEAVE s. Coming back takes OUT s. */
export const DOOR = { LEAVE: 1.5, OUT: 0.9 } as const;

export interface Screen {
  W: number;
  H: number;
  /** Screen px to a stage unit. */
  U: number;
  /** Stage units across the screen. */
  view: number;
  /** The camera's opening position. */
  cam0: number;
  wide: boolean;
}

export interface Dog { name: 'red' | 'sable'; x: number; v: number; gap: number; face: number; phase: number; rest: number; up: boolean }
export interface Entering { id: string; x: number; stage: 'walking' | 'inside'; t: number; gone: boolean }

export interface Walker {
  t: number;
  x: number; y: number; v: number; vy: number;
  /** Which way he faces, and how far round he has turned to it. */
  face: number; turn: number;
  phase: number; idle: number;
  /** 1 when he has his back to us, and when he is sitting. */
  back: number; sit: number;
  /** False on the opening picture, until the walk begins. */
  on: boolean; since: number;
  goal: number | null;
  then: (() => void) | null;
  enter: Entering | null;
  /** Coming back out of a door: 1 (all light) to 0, and that door's x. */
  out: number; from: number;
  cam: number; lead: number;
  keys: Record<string, boolean>;
  wheel: number;
  /** Running on after a swipe: units a second, easing off by itself. */
  dash: number;
  /** Has he jumped up to the rings? */
  found: boolean;
  dogs: Dog[];
  /** Reduced motion. */
  still: boolean;
}

export function createWalker(still: boolean): Walker {
  const dog = (name: Dog['name'], ahead: number, gap: number, phase: number): Dog =>
    ({ name, x: START + ahead, v: 0, gap, face: 1, phase, rest: 9, up: false });
  return {
    t: 0, x: START, y: 0, v: 0, vy: 0, face: 1, turn: 1, phase: 0, idle: 0, back: 1, sit: 0,
    on: false, since: 0, goal: null, then: null, enter: null, out: 0, from: 0, cam: 0, lead: 0,
    keys: {}, wheel: 0, dash: 0, found: false, dogs: [dog('red', 52, 62, 0), dog('sable', 88, 104, 0.4)], still,
  };
}

/** Where on the screen he likes to be: a little behind the middle, so there's more ahead of him. */
const ahead = (s: Screen) => (s.wide ? 0.42 : 0.44);

/** From the opening picture into the walk: a few steps, to the first stop. */
export function begin(w: Walker, s: Screen, to: number): void {
  if (w.on) return;
  w.on = true; w.since = w.t; w.idle = 0;
  w.lead = (START - w.cam) / s.view;
  w.goal = to;
}

/** Put him somewhere at once, dogs and camera with him. */
export function standHim(w: Walker, s: Screen, x: number): void {
  w.on = true; w.since = w.t - 9;
  w.x = x; w.y = w.v = w.vy = w.wheel = w.dash = w.idle = w.sit = 0;
  w.goal = w.then = w.enter = null;
  w.lead = ahead(s);
  w.cam = clamp(x - w.lead * s.view, s.cam0, LENGTH - s.view);
  w.dogs.forEach((d, i) => { d.x = x + (i ? 98 : -70); d.v = 0; d.up = true; });
}

/** Out of a door: he stands in front of it with the lamplight still around him. */
export function comeOut(w: Walker, s: Screen, x: number): void {
  standHim(w, s, x);
  w.back = 1; w.from = x; w.out = w.still ? 0 : 1;
}

export function jump(w: Walker): void {
  if (w.on && !w.y && !w.enter) { w.vy = PACE.JUMP; w.y = 0.1; }
}

/** A swipe sets him running, faster for a faster finger; swiping again before he slows adds to it. */
export function swipe(w: Walker, dir: number, fast: number): void {
  if (!w.on || w.enter) return;
  w.goal = w.then = null;
  const on = w.dash * dir > 0 ? Math.abs(w.dash) * 0.6 : 0;
  w.dash = dir * clamp(fast + on, PACE.RUN * 0.85, PACE.SPRINT);
}

export function goIn(w: Walker, id: string, x: number): void {
  if (w.enter) return;
  w.goal = w.then = null;
  w.dash = 0;
  w.enter = { id, x, stage: 'walking', t: 0, gone: false };
}

/** One frame. `limits`: how far he can go, never into a stretch whose pictures haven't arrived.
 * Returns true once, when he has gone in at a door and it is time to change page. */
export function step(w: Walker, dt: number, s: Screen, limits: [number, number]): boolean {
  w.t += dt;
  let leave = false;
  if (w.out > 0) w.out = Math.max(0, w.out - dt / DOOR.OUT);
  if (w.enter) {
    const e = w.enter;
    e.t += dt;
    if (e.stage === 'walking') {
      const d = e.x - w.x;
      w.v = Math.abs(d) < 2 ? 0 : Math.sign(d) * Math.min(PACE.WALK, Math.abs(d) * 6 + 30);
      w.x += clamp(w.v * dt, -Math.abs(d), Math.abs(d));
      w.face = d >= 0 ? 1 : -1;
      if (Math.abs(d) < 2) { e.stage = 'inside'; e.t = 0; w.v = 0; }
    } else if (e.t > DOOR.LEAVE && !e.gone) { e.gone = true; leave = true; }
  } else if (w.on) walk(w, dt, limits);

  const moving = Math.abs(w.v) > 12;
  w.idle = moving || w.y ? 0 : w.idle + dt;
  w.phase += (Math.abs(w.v) * dt) / (CYCLE * stretch(w.v));
  if (!moving) w.phase = lerp(w.phase, Math.round(w.phase * 2) / 2 + 0.23, Math.min(1, dt * 3));
  const inside = w.enter?.stage === 'inside';
  const away = !w.on || w.idle > REST.LOOK || inside ? 1 : 0;
  w.back += clamp(away - w.back, -dt * 4.6, dt * 4.6);
  const down = w.on && !w.enter && w.idle > REST.SIT && !(w.found && Math.abs(w.x - RINGS.X) < 560) ? 1 : 0;
  w.sit = w.still ? down : w.sit + clamp(down - w.sit, -dt * 5, dt * 1.3);
  w.turn += clamp(w.face - w.turn, -dt * 9, dt * 9);
  if (!w.found && w.y > RINGS.JUMPED && Math.abs(w.x - RINGS.X) < RINGS.REACH) w.found = true;

  w.dogs.forEach((d, i) => follow(w, d, i, dt, inside));
  if (w.on) look(w, dt, s);
  return leave;
}

/** Running, both feet leave the ground, so each stride covers more of it. */
export const stretch = (v: number) => 1 + Math.max(0, Math.abs(v) - 260) / 260;

function walk(w: Walker, dt: number, limits: [number, number]): void {
  const k = w.keys;
  const top = k.Shift ? PACE.RUN : PACE.WALK;
  let want = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0);
  if (want) { w.goal = w.then = null; w.dash = 0; }
  else if (w.goal !== null) {
    const d = w.goal - w.x;
    if (Math.abs(d) < 5) { const { then } = w; w.goal = w.then = null; then?.(); }
    else want = Math.sign(d) * Math.min(1, Math.abs(d) / 60 + 0.25);
  }
  w.wheel *= Math.exp(-dt * 4);
  if (!want && Math.abs(w.wheel) > 25) want = clamp(w.wheel / 300, -2.6, 2.6);
  w.dash *= Math.exp(-dt * 0.8);
  if (Math.abs(w.dash) < 150) w.dash = 0;
  if (!want && w.dash) want = w.dash / top;
  w.v += (want * top - w.v) * Math.min(1, dt * PACE.GRIP);
  if (Math.abs(w.v) < 3 && !want) w.v = 0;
  w.x = clamp(w.x + w.v * dt, limits[0], limits[1]);
  if (want) w.face = want > 0 ? 1 : -1;
  if (w.y > 0 || w.vy) {
    w.vy -= PACE.FALL * dt;
    w.y = Math.max(0, w.y + w.vy * dt);
    if (w.y === 0) w.vy = 0;
  }
}

/** The dogs set off a moment after him and settle just behind; at a door they wait on either side. */
function follow(w: Walker, d: Dog, i: number, dt: number, inside: boolean): void {
  const go = w.on && w.t > w.since + 0.25 + i * 0.22;
  const to = inside && w.enter ? w.enter.x + (i ? 96 : -70) : w.x - w.face * d.gap;
  const dx = to - d.x;
  const most = Math.max(430, Math.abs(w.v) * 1.25);
  const want = go && Math.abs(dx) > (d.v ? 6 : 26) ? clamp(dx * 3.2, -most, most) : 0;
  d.v += (want - d.v) * Math.min(1, dt * 8);
  if (Math.abs(d.v) < 8) d.v = want ? d.v : 0;
  d.x += d.v * dt;
  if (Math.abs(d.v) > 14) { d.face = Math.sign(d.v); d.rest = 0; d.up = true; } else d.rest += dt;
  d.phase += (Math.abs(d.v) * dt) / (74 * stretch(d.v));
}

function look(w: Walker, dt: number, s: Screen): void {
  const f = ahead(s);
  w.lead += ((w.face > 0 ? f : 1 - f) - w.lead) * Math.min(1, dt * 1.5);
  // on a phone the camera moves on at the very end, to show the paper running out
  const last = s.wide ? 0 : 0.19 * soft((w.x - (END - 335)) / 300);
  const to = clamp(w.x - (w.lead - last) * s.view, s.cam0 - 120, LENGTH - s.view);
  w.cam += (to - w.cam) * Math.min(1, dt * (w.t - w.since < 2.2 ? 1.7 : 4));
}
