// Figure physics, ported from the prototype's step(). Constants are the prototype's
// (BUILD_BRIEF.md §4 "Physics and controls"); order of operations is kept identical
// so the feel matches. tests/line-parity.test.ts checks this against the prototype.

import type { LineStop, World } from './world.ts';
import { updateCamera } from './camera.ts';

export const PHYS = {
  WALK: 250,
  RUN: 460,
  AUTOPILOT: 700,
  INTRO_SPEED: 130,
  MAX_SPEED: 750,
  ACCEL_GROUND: 10,
  ACCEL_AIR: 4,
  GRAVITY: 2200,
  JUMP_V: 760,
  SHORT_HOP_V: 320,
  JUMP_BUFFER: 0.14,
  CROUCH_TIME: 0.07,
  FLEX_K: 200,
  FLEX_C: 11,
  FLEX_IMPULSE: 0.09,
  WHEEL_MAX: 900,
  RUN_DUST_SPEED: 380,
} as const;

/** A float is found when the figure is this high and this close (px). */
export const FLOAT_REACH = { y: 45, x: 28 } as const;

/**
 * The UW archway (BUILD_BRIEF.md §4 "Signature moment"): the figure's ink eases to 1
 * on the design side and 0 past it; every crossing sends a ripple along the line.
 */
export const ARCH = {
  INK_RATE: 3.5,
  RIPPLE_SPEED: 650,
  RIPPLE_AMP: 5,
  RIPPLE_DECAY: 1.3,
  RIPPLE_WIDTH: 36,
  /** The crossing effect (ripple, flash, ring) ends after this many seconds. */
  LIFE: 1.6,
  /** Dust burst when crossing back toward the present. */
  DUST: 8,
  DUST_SPEED: 140,
} as const;

export interface Figure {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Facing: -1 left, 1 right. */
  face: number;
  /** Smoothed facing, passes through 0 (front view) when turning. */
  fs: number;
  /** Seconds standing still on the ground. */
  idle: number;
  /** Walk-cycle phase. */
  phase: number;
  /** 0..1 squash: anticipation and landing. */
  crouch: number;
  ground: boolean;
}

export interface Dust {
  x: number;
  vx: number;
  r: number;
  t: number;
  life: number;
}

/** walk: input drives the figure. zoomIn/zoomOut: door transitions. leaving: navigating away. */
export type Mode = 'walk' | 'zoomIn' | 'zoomOut' | 'leaving';

export interface Sim {
  fig: Figure;
  /** Held keys, lower-cased `KeyboardEvent.key` values, plus `shift`. */
  keys: Record<string, boolean>;
  /** Autopilot target x, or null. */
  auto: number | null;
  autoSpeed: number;
  /** Velocity contributed by wheel / trackpad / swipe; decays. */
  wheelV: number;
  /** Jump buffer: seconds left in which a pressed jump still fires on landing. */
  jbuf: number;
  /** Anticipation countdown before take-off; -1 when not jumping. */
  jumpT: number;
  /** Line flex (damped spring) under the figure. */
  flex: number;
  flexV: number;
  dust: Dust[];
  lastStep: number;
  /** Camera look-ahead, follow and vertical offset (see camera.ts). */
  lead: number;
  camX: number;
  camY: number;
  /** Figure ink: 1 in the design era, 0 past the archway. */
  ink: number;
  /** Which side of the archway the figure is on: -1 the present side, 1 the past. */
  gateSide: number;
  /** Seconds since the last archway crossing, or null when no effect is running. */
  rip: number | null;
  /** World x the ripple spreads from (the archway). */
  ripX: number;
  mode: Mode;
  /** The door being entered or left, and zoom progress (0 = line, 1 = doorway). */
  door: LineStop | null;
  zoomT: number;
  /** Floats found by jumping into them, and their caption fade (0..1). */
  found: Set<string>;
  seen: Map<string, number>;
  reduce: boolean;
  random: () => number;
}

/** The opening: the figure starts at FROM and walks itself to TO (reduced motion: stands at STILL). */
export const OPENING = { FROM: 70, TO: 190, STILL: 140 } as const;

export function createSim(opts: { reduce: boolean; viewWidth: number; random?: () => number }): Sim {
  const { reduce, viewWidth: W } = opts;
  const fig: Figure = {
    x: reduce ? OPENING.STILL : OPENING.FROM, y: 0, vx: 0, vy: 0, face: 1, fs: 1, idle: 0, phase: 0, crouch: 0, ground: true,
  };
  return {
    fig,
    keys: {},
    // First load: the figure walks itself ~120px in, slowly.
    auto: reduce ? null : OPENING.TO,
    autoSpeed: PHYS.INTRO_SPEED,
    wheelV: 0,
    jbuf: 0,
    jumpT: -1,
    flex: 0,
    flexV: 0,
    dust: [],
    lastStep: 0,
    lead: W * 0.13,
    camX: fig.x - W * 0.5 + W * 0.13,
    camY: 0,
    ink: 1,
    gateSide: -1,
    rip: null,
    ripX: 0,
    mode: 'walk',
    door: null,
    zoomT: 0,
    found: new Set(),
    seen: new Map(),
    reduce,
    random: opts.random ?? Math.random,
  };
}

/** Kick up dust: n puffs at world x, spreading both ways at speed sp. */
export function puff(sim: Sim, x: number, n: number, sp: number): void {
  if (sim.reduce) return;
  for (let i = 0; i < n; i++) {
    const dir = i % 2 ? 1 : -1;
    sim.dust.push({
      x,
      vx: dir * (sp * (0.5 + sim.random() * 0.7)),
      r: 1.5 + sim.random() * 1.5,
      t: 0,
      life: 0.35 + sim.random() * 0.2,
    });
  }
}

function jump(sim: Sim): void {
  if (sim.fig.ground && sim.jumpT < 0) {
    sim.jumpT = PHYS.CROUCH_TIME;
    sim.fig.crouch = 1;
  }
}

/** Damped spring for the line's flex; runs every frame, even when not walking. */
export function stepFlex(sim: Sim, dt: number): void {
  sim.flexV += (-PHYS.FLEX_K * sim.flex - PHYS.FLEX_C * sim.flexV) * dt;
  sim.flex += sim.flexV * dt;
}

/** How far the line dips at world x: the figure's weight, the landing flex, and the archway ripple. */
export function dip(sim: Sim, wx: number): number {
  const g = Math.exp(-((wx - sim.fig.x) ** 2) / (2 * 42 * 42));
  let d = (sim.flex + (sim.fig.ground ? 1.5 : 0)) * g;
  if (sim.rip !== null) {
    const r = Math.abs(wx - sim.ripX) - sim.rip * ARCH.RIPPLE_SPEED;
    d += ARCH.RIPPLE_AMP * Math.max(0, 1 - sim.rip / ARCH.RIPPLE_DECAY) * Math.exp(-(r * r) / (2 * ARCH.RIPPLE_WIDTH ** 2));
  }
  return d;
}

/** Ink and the crossing effect; runs every frame, in every mode. */
export function stepInk(sim: Sim, world: World, dt: number): void {
  const target = sim.fig.x < world.gate ? 1 : 0;
  sim.ink += (target - sim.ink) * (sim.reduce ? 1 : Math.min(1, dt * ARCH.INK_RATE));
  if (sim.rip !== null) {
    sim.rip += dt;
    if (sim.rip > ARCH.LIFE) sim.rip = null;
  }
}

/** One simulation step while walking. `W` is the viewport width in CSS px. */
export function step(sim: Sim, world: World, dt: number, W: number): void {
  const { fig, keys } = sim;
  let dir = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
  let speed: number = keys.shift ? PHYS.RUN : PHYS.WALK;
  if (sim.auto !== null) {
    const dx = sim.auto - fig.x;
    if (Math.abs(dx) < 6) { sim.auto = null; dir = 0; }
    else { dir = Math.sign(dx); speed = sim.autoSpeed; }
  }
  let target = dir * speed + sim.wheelV;
  sim.wheelV *= Math.pow(0.02, dt);
  if (Math.abs(sim.wheelV) < 4) sim.wheelV = 0;
  target = Math.max(-PHYS.MAX_SPEED, Math.min(PHYS.MAX_SPEED, target));
  fig.vx += (target - fig.vx) * Math.min(1, dt * (fig.ground ? PHYS.ACCEL_GROUND : PHYS.ACCEL_AIR));
  fig.x = Math.max(world.minX, Math.min(world.maxX, fig.x + fig.vx * dt));
  if (Math.abs(fig.vx) > 8) fig.face = Math.sign(fig.vx);
  fig.fs += (fig.face - fig.fs) * Math.min(1, dt * 12);
  fig.idle = Math.abs(fig.vx) < 8 && fig.ground ? fig.idle + dt : 0;
  if (fig.ground) fig.phase += fig.vx * dt * 0.055;
  // footstep dust when running
  if (fig.ground && Math.abs(fig.vx) > PHYS.RUN_DUST_SPEED) {
    const st = Math.floor(fig.phase / Math.PI);
    if (st !== sim.lastStep) { sim.lastStep = st; puff(sim, fig.x - fig.face * 6, 2, 50); }
  }
  sim.dust = sim.dust.filter((d) => (d.t += dt) < d.life);
  if (sim.jbuf > 0) {
    sim.jbuf -= dt;
    if (fig.ground && sim.jumpT < 0) { jump(sim); sim.jbuf = 0; }
  }
  if (sim.jumpT >= 0) {
    sim.jumpT -= dt;
    if (sim.jumpT < 0) { fig.vy = PHYS.JUMP_V; fig.ground = false; fig.crouch = 0; sim.jumpT = -1; }
  }
  if (!fig.ground) {
    fig.vy -= PHYS.GRAVITY * dt;
    fig.y += fig.vy * dt;
    if (fig.y <= 0) {
      const v = -fig.vy;
      fig.y = 0; fig.vy = 0; fig.ground = true;
      sim.flexV = v * PHYS.FLEX_IMPULSE;
      fig.crouch = 0.6;
      puff(sim, fig.x, 6, v / 6);
    }
  }
  fig.crouch *= Math.pow(0.0005, dt);
  stepFlex(sim, dt);
  updateCamera(sim, world, dt, W);
  for (const o of world.floats) {
    if (!sim.found.has(o.id) && fig.y > FLOAT_REACH.y && Math.abs(o.x - fig.x) < FLOAT_REACH.x) sim.found.add(o.id);
  }
  const side = fig.x < world.gate ? -1 : 1;
  if (side !== sim.gateSide) {
    sim.gateSide = side;
    if (!sim.reduce) { sim.rip = 0; sim.ripX = world.gate; }
    if (side < 0) puff(sim, world.gate, ARCH.DUST, ARCH.DUST_SPEED);
  }
}
