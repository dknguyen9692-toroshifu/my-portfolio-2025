// Input: keyboard, wheel/trackpad, touch, autopilot. Pure handlers mutate the Sim
// (used directly by tests); attachInput wires them to the DOM.
import { PHYS, type Sim } from './physics.ts';
import { doorAt, type LineStop, type World } from './world.ts';

const WALK_KEYS = ['arrowleft', 'arrowright', 'a', 'd'];
const ENTER_KEYS = ['arrowup', 'enter', 'w'];
const clampWheel = (v: number) => Math.max(-PHYS.WHEEL_MAX, Math.min(PHYS.WHEEL_MAX, v));

/** Returns true if the key was consumed (caller should preventDefault). */
export function keyDown(sim: Sim, key: string, repeat: boolean, shift = false): boolean {
  const k = key.toLowerCase();
  sim.keys.shift = shift;
  if (WALK_KEYS.includes(k)) { sim.keys[k] = true; sim.auto = null; return true; }
  if (k === ' ') { if (!repeat) sim.jbuf = PHYS.JUMP_BUFFER; return true; }
  return false;
}

/** Under a float not yet found (within this many px), every jump is a full one. */
export const FLOAT_ASSIST = 60;

/** Is the figure under a float it hasn't found yet? There a quick tap of Space must still reach it. */
export function underFloat(sim: Sim, world: World): boolean {
  return world.floats.some((f) => !sim.found.has(f.id) && Math.abs(f.x - sim.fig.x) < FLOAT_ASSIST);
}

export function keyUp(sim: Sim, key: string, shift = false, world?: World): void {
  sim.keys[key.toLowerCase()] = false;
  sim.keys.shift = shift;
  // Short hop: letting go of Space while rising caps the jump, except under an unfound float
  // (a short hop peaks below FLOAT_REACH.y, so a quick tap there used to miss the rings).
  if (key === ' ' && !sim.fig.ground && sim.fig.vy > PHYS.SHORT_HOP_V && !(world && underFloat(sim, world))) sim.fig.vy = PHYS.SHORT_HOP_V;
}

/** Wheel / trackpad: whichever axis moved more walks the figure. */
export function wheel(sim: Sim, dx: number, dy: number): void {
  sim.auto = null;
  sim.wheelV = clampWheel(sim.wheelV + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 6);
}

/** Touch swipe: d is the finger travel since the last move (up/left = forward). */
export function swipe(sim: Sim, d: number): void {
  sim.auto = null;
  sim.wheelV = clampWheel(sim.wheelV + d * 14);
}

export function tapJump(sim: Sim): void {
  sim.jbuf = PHYS.JUMP_BUFFER;
}

/** Autopilot to world x (progress map clicks). */
export function goTo(sim: Sim, world: World, x: number): void {
  sim.autoSpeed = PHYS.AUTOPILOT;
  sim.auto = Math.max(world.minX, Math.min(world.maxX, x));
}

export interface InputHooks {
  /** Any user input: hides the idle hint. */
  poke(): void;
  /** True while an overlay or a door transition owns the input. */
  busy(): boolean;
  /** Enter a door (↑ / W / Enter at a door, or a tap next to one). */
  enter(door: LineStop): void;
  /** A tap or click at a stage point (CSS px from its top-left); return true if it was handled. */
  tap?(x: number, y: number): boolean;
  /** The mouse moved to a stage point, or left the stage (null). */
  over?(x: number | null, y?: number): void;
  /** The finger lifted after a swipe. */
  released?(): void;
}

/** Elements that keep their own keyboard behaviour (Space/Enter activate them). */
const isControl = (t: EventTarget | null) =>
  t instanceof Element && !!t.closest('a, button, input, select, textarea, [contenteditable]');

export function attachInput(stage: HTMLElement, sim: Sim, world: World, hooks: InputHooks): () => void {
  const ac = new AbortController();
  const { signal } = ac;
  const passive = { passive: true, signal };
  const active = { passive: false, signal };

  addEventListener('keydown', (e) => {
    if (hooks.busy() || isControl(e.target)) return;
    hooks.poke();
    if (ENTER_KEYS.includes(e.key.toLowerCase())) {
      const door = doorAt(world, sim.fig.x);
      if (door) { e.preventDefault(); hooks.enter(door); }
      return;
    }
    if (keyDown(sim, e.key, e.repeat, e.shiftKey)) e.preventDefault();
  }, { signal });
  addEventListener('keyup', (e) => keyUp(sim, e.key, e.shiftKey, world), { signal });
  // Losing focus mid-press would otherwise leave the figure walking forever.
  addEventListener('blur', () => { sim.keys = {}; }, { signal });

  document.addEventListener('pointerdown', (e) => {
    if (!isControl(e.target)) stage.focus();
  }, { signal });

  stage.addEventListener('wheel', (e) => {
    if (hooks.busy()) return;
    e.preventDefault();
    hooks.poke();
    wheel(sim, e.deltaX, e.deltaY);
  }, active);

  let tX: number | null = null;
  let tY: number | null = null;
  let moved = false;
  stage.addEventListener('touchstart', (e) => {
    hooks.poke();
    const t = e.touches[0];
    tX = t.clientX; tY = t.clientY; moved = false;
  }, passive);
  stage.addEventListener('touchmove', (e) => {
    if (hooks.busy() || tX === null || tY === null) return;
    const t = e.touches[0];
    const d = (tY - t.clientY) + (tX - t.clientX);
    if (Math.abs(d) > 4) moved = true;
    swipe(sim, d);
    tX = t.clientX; tY = t.clientY;
    e.preventDefault();
  }, active);
  stage.addEventListener('touchend', (e) => {
    if (!moved && !hooks.busy()) {
      const r = stage.getBoundingClientRect();
      const t = e.changedTouches[0];
      if (!hooks.tap?.(t.clientX - r.left, t.clientY - r.top)) {
        const door = doorAt(world, sim.fig.x);
        if (door) hooks.enter(door); else tapJump(sim);
      }
    } else if (moved) hooks.released?.();
    tX = tY = null;
  }, passive);

  // Mouse / pen: click a door to go in; the cursor shows which spots are clickable.
  // (Touch is handled above; browsers also send a click after a tap, so skip those.)
  stage.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' || hooks.busy()) return;
    const r = stage.getBoundingClientRect();
    if (hooks.tap?.(e.clientX - r.left, e.clientY - r.top)) hooks.poke();
  }, { signal });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = stage.getBoundingClientRect();
    hooks.over?.(e.clientX - r.left, e.clientY - r.top);
  }, passive);
  stage.addEventListener('pointerleave', () => hooks.over?.(null), passive);

  return () => ac.abort();
}
