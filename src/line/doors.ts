// Entering and leaving doors (BUILD_BRIEF.md §4 "Doors"). Entering: the figure steps
// to the door centre and turns to face it while the camera zooms into the doorway
// (0.6 s, ease-in-out cubic); then the page navigates. Coming back: the camera zooms
// out of the same door (0.5 s). The spot is kept in sessionStorage between pages.
import type { Sim } from './physics.ts';
import type { LineStop, World } from './world.ts';

export const ZOOM = {
  IN: 0.6,
  OUT: 0.5,
  /** Scale at the end of the zoom: the doorway fills the screen. */
  SCALE: 14,
  /** How much the world fades as it zooms. */
  FADE: 0.2,
  /** Rate the figure steps to the door centre and turns to face it. */
  STEP_RATE: 9,
  /** Zoom centre: the middle of the doorway, above the line. */
  DOOR_MID: 37,
} as const;

const KEY = 'line:return';

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function enterDoor(sim: Sim, door: LineStop): void {
  sim.door = door;
  sim.auto = null;
  sim.zoomT = 0;
  sim.mode = sim.reduce ? 'leaving' : 'zoomIn';
}

/** Advances the zoom. Returns true once, when the zoom-in has finished. */
export function stepDoor(sim: Sim, dt: number): boolean {
  const { fig, door } = sim;
  if (sim.mode === 'zoomIn' && door) {
    const k = Math.min(1, dt * ZOOM.STEP_RATE);
    fig.x += (door.x - fig.x) * k;
    fig.fs += (0 - fig.fs) * k;
    fig.phase += dt * 6;
    sim.zoomT = Math.min(1, sim.zoomT + dt / ZOOM.IN);
    if (sim.zoomT >= 1) { sim.mode = 'leaving'; return true; }
  } else if (sim.mode === 'zoomOut') {
    sim.zoomT = Math.max(0, sim.zoomT - dt / ZOOM.OUT);
    if (sim.zoomT <= 0) { sim.mode = 'walk'; sim.door = null; }
  }
  return false;
}

/** Zoom transform around the doorway; call before drawing the world. */
export function applyZoom(ctx: CanvasRenderingContext2D, sim: Sim, by: number): void {
  if (!sim.door || sim.mode === 'walk') return;
  const e = easeInOutCubic(sim.zoomT);
  const s = 1 + e * ZOOM.SCALE;
  const px = sim.door.x - sim.camX;
  const py = by - ZOOM.DOOR_MID;
  ctx.translate(px, py);
  ctx.scale(s, s);
  ctx.translate(-px, -py);
  ctx.globalAlpha = 1 - e * ZOOM.FADE;
}

/** Stand in front of the door, zoomed in, ready to zoom out (on return to `/`). */
export function standAtDoor(sim: Sim, door: LineStop, W: number): void {
  const { fig } = sim;
  fig.x = door.x;
  fig.vx = 0; fig.y = 0; fig.vy = 0; fig.ground = true;
  fig.fs = 0;
  sim.auto = null;
  sim.wheelV = 0;
  sim.keys = {};
  sim.lead = W * 0.13;
  sim.camX = fig.x - W * 0.5 + sim.lead;
  sim.camY = 0;
  sim.door = door;
  sim.zoomT = sim.reduce ? 0 : 1;
  sim.mode = sim.reduce ? 'walk' : 'zoomOut';
}

export function saveReturn(door: LineStop): void {
  try { sessionStorage.setItem(KEY, door.id); } catch { /* storage off: start at the beginning */ }
}

/** The door to come back out of, if the visitor left `/` through one. Consumed once. */
export function takeReturn(world: World): LineStop | undefined {
  try {
    const id = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return world.doors.find((d) => d.id === id);
  } catch {
    return undefined;
  }
}
