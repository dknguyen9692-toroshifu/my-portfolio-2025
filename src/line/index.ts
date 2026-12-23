// Mounts The Line on `/`. Framework-free: the page passes the stops and UI copy as
// JSON and this owns the canvas, the loop, input and the HUD.
import { createWorld, doorAt, type LineStop } from './world.ts';
import { createSim, step, stepFlex, stepInk } from './physics.ts';
import { ATMOS, drawAtmosphere, drawFar, drawNear } from './atmosphere.ts';
import { halation, isDark } from './halation.ts';
import { paper } from './paper.ts';
import { attachInput, goTo } from './input.ts';
import { watchPalette } from './colors.ts';
import { drawLine } from './draw/line.ts';
import { drawDust } from './draw/dust.ts';
import { drawObjects } from './draw/objects.ts';
import { SERIF, STAMP_FONT, type Scene, type UiCopy } from './draw/kit.ts';
import { drawFigure } from './figure.ts';
import { drawDogs } from './draw/dogs.ts';
import { createAnnouncer, createContactLink, createHint, createMap } from './hud.ts';
import { applyZoom, enterDoor, saveReturn, standAtDoor, stepDoor, takeReturn } from './doors.ts';

/** The line sits at 60% of the stage height (prototype baseY). */
const BASE = 0.6;
/** Longest frame step; avoids tunnelling after a stall. */
const MAX_DT = 0.033;
/** A click or tap on a door runs there and goes in: within TAP.X world px of the door,
 * from TAP.ABOVE px above the line (covers the preview card and its two lines) to TAP.BELOW px under it (its title). */
const TAP = { X: 44, ABOVE: 230, BELOW: 45 };
/** Touch: a swipe that coasts to a stop within SETTLE.REACH px of a door glides into it
 * (once the figure is slower than SETTLE.SPEED), at SETTLE.GLIDE px/s. */
const SETTLE = { REACH: 90, SPEED: 140, GLIDE: 220 };
/** Narrow screens (phones in portrait) see the world at 0.8x so text and objects fit. */
export const NARROW = { BELOW: 600, SCALE: 0.8 } as const;

export interface LineData {
  stops: LineStop[];
  ui: UiCopy;
}

function el<T extends HTMLElement>(root: ParentNode, sel: string): T {
  const e = root.querySelector<T>(sel);
  if (!e) throw new Error(`The Line: missing ${sel}`);
  return e;
}

export function mountLine(root: HTMLElement): void {
  const stage = el<HTMLElement>(root, '[data-line-stage]');
  const cv = el<HTMLCanvasElement>(stage, 'canvas');
  const ctx = cv.getContext('2d');
  if (!ctx) return; // no canvas: the hidden stop list and the Index remain

  const data = JSON.parse(el(root, '[data-line-data]').textContent ?? '{}') as LineData;
  const world = createWorld(data.stops);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchy = matchMedia('(pointer: coarse)').matches;

  // Canvas size in CSS px, the world scale, and the viewport in world units (VW × VH).
  let S = 1;
  let VW = 0;
  let VH = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    const d = devicePixelRatio || 1;
    S = r.width < NARROW.BELOW ? NARROW.SCALE : 1;
    VW = r.width / S; VH = r.height / S;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    ctx.setTransform(d * S, 0, 0, d * S, 0, 0);
  };
  resize();
  new ResizeObserver(resize).observe(stage);

  const { palette: C, read: readPalette } = watchPalette({
    ink: el(root, '[data-probe=ink]'), mute: el(root, '[data-probe=mute]'),
    bg: el(root, '[data-probe=bg]'), accText: el(root, '[data-probe=acc-text]'), acc: root.querySelector<HTMLElement>('[data-probe=acc]'),
  });

  const sim = createSim({ reduce, viewWidth: VW });
  // Back from a case study: start in its doorway and zoom out.
  // The years' date-stamp font: load it now, so the canvas draws with it from the first frames.
  document.fonts?.load(`15px ${STAMP_FONT}`).catch(() => {});
  document.fonts?.load(`600 36px ${SERIF}`).catch(() => {});
  const back = takeReturn(world);
  if (back) standAtDoor(sim, back, VW);

  const leave = (door: LineStop) => {
    saveReturn(door);
    location.assign(`/work/${door.slug}/`);
  };
  // Bfcache restore after leaving through a door: zoom back out instead of staying zoomed in.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    takeReturn(world);
    if (sim.door && sim.mode === 'leaving') standAtDoor(sim, sim.door, VW);
  });
  // Any other link to a case study (Index overlay, stop list) also returns to its door.
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/work/"]');
    const door = a && world.doors.find((d) => a.pathname === `/work/${d.slug}/`);
    if (door) saveReturn(door);
  });

  const hintEl = el<HTMLElement>(root, '[data-line-hint]');
  const hint = createHint(hintEl, {
    keys: hintEl.innerHTML,
    touch: hintEl.dataset.touch ?? '',
    focus: hintEl.dataset.focus ?? '',
  }, touchy);

  const travel = (x: number) => { hint.poke(); goTo(sim, world, x); stage.focus(); };
  const map = createMap(el(root, '[data-line-map]'), world, travel);
  const contact = createContactLink(el(root, '[data-line-contact]'), world);
  const announcer = createAnnouncer(el(root, '[data-line-say]'), world, data.ui, touchy);

  // Quick menu overlay: a modal <dialog>. Without JS its button is a plain link to /index/.
  const index = el<HTMLDialogElement>(root, '[data-line-index]');
  el(root, '[data-open-index]').addEventListener('click', (e) => { e.preventDefault(); index.showModal(); });
  index.addEventListener('close', () => stage.focus());
  index.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-close]')) index.close();
  });

  const enter = (door: LineStop) => {
    hint.poke();
    enterDoor(sim, door);
    if (sim.mode === 'leaving') leave(door); // reduced motion: no zoom
  };
  /** The door drawn under a stage point (CSS px), if any. */
  const doorUnder = (px: number, py: number): LineStop | undefined => {
    const wx = px / S + sim.camX;
    const dy = py / S - sim.camY - VH * BASE;
    if (dy < -TAP.ABOVE || dy > TAP.BELOW) return undefined;
    return world.doors.find((d) => Math.abs(d.x - wx) < TAP.X);
  };
  // Click/tap helpers: a door the figure is running to (to go in on arrival), and a swipe
  // that may settle into a nearby door once it slows down.
  let heading: LineStop | null = null;
  /** Last mouse position over the stage (desktop), re-tested every frame as the camera moves. */
  let pointer: { x: number; y: number } | null = null;
  let settling = false;
  attachInput(stage, sim, world, {
    poke: hint.poke,
    busy: () => sim.mode !== 'walk' || index.open,
    enter,
    over: (px, py) => { pointer = px === null ? null : { x: px, y: py ?? 0 }; },
    tap: (px, py) => {
      const door = doorUnder(px, py);
      if (!door) return false;
      settling = false;
      if (doorAt(world, sim.fig.x) === door) { enter(door); return true; }
      heading = door;
      sim.wheelV = 0;
      goTo(sim, world, door.x);
      return true;
    },
    released: () => { heading = null; settling = true; },
  });

  /** Runs each frame while walking: arrive at a clicked/tapped door, or settle a swipe into a near one. */
  const touchAssist = () => {
    if (heading) {
      if (sim.auto !== null) return; // still on the way
      const door = heading;
      heading = null;
      if (doorAt(world, sim.fig.x) === door) enter(door);
      return;
    }
    if (!settling || sim.auto !== null || !sim.fig.ground || Math.abs(sim.fig.vx) > SETTLE.SPEED) return;
    settling = false;
    if (doorAt(world, sim.fig.x)) return; // already at one
    const near = world.doors.find((d) => Math.abs(d.x - sim.fig.x) < SETTLE.REACH);
    if (!near) return;
    sim.wheelV = 0;
    goTo(sim, world, near.x);
    sim.autoSpeed = SETTLE.GLIDE;
  };

  // The stage's focus ring shows only when it was reached with Tab, not on click or load.
  addEventListener('keydown', (e) => { if (e.key === 'Tab') root.classList.add('kbd'); });
  addEventListener('pointerdown', () => root.classList.remove('kbd'));

  // Paper colour by era: the page warms and fades as the figure walks back in time. Stepped,
  // so the palette (and the paper tones made from it) is re-read only now and then.
  const ERA_STEPS = 40;
  let era = -1;
  const updateEra = () => {
    const f = Math.min(1, Math.max(0, (sim.fig.x - world.minX) / (world.maxX - world.minX || 1)));
    const q = Math.round(f * ERA_STEPS) / ERA_STEPS;
    if (q === era) return;
    era = q;
    root.style.setProperty('--era', String(q));
    readPalette();
  };

  // Paper wraps the context first, so halation (wrapping it after) still sees the accent colour.
  const print = paper(ctx, () => devicePixelRatio || 1);
  const halo = halation(ctx, () => devicePixelRatio || 1);
  const scene: Scene = { ctx, C, sim, world, W: VW, t: 0, dt: 0, touchy, ui: data.ui, hover: null, sheet: print.sheet };
  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (sim.mode === 'walk') { touchAssist(); step(sim, world, dt, VW); }
    else {
      stepFlex(sim, dt);
      if (stepDoor(sim, dt) && sim.door) leave(sim.door);
    }
    stepInk(sim, world, dt);
    const hovered = pointer && sim.mode === 'walk' && !index.open ? doorUnder(pointer.x, pointer.y) : undefined;
    scene.hover = hovered?.id ?? null;
    stage.style.cursor = hovered ? 'pointer' : '';
    updateEra();
    hint.update(dt, sim);
    map.update(sim);
    announcer.update(sim);

    const by = VH * BASE;
    contact.update(sim, VW, by, S);
    scene.W = VW;
    // Reduced motion: objects hold still (no bobbing, hammering, wagging or drifting).
    scene.t = reduce ? 0 : now / 1000;
    scene.dt = dt;
    ctx.clearRect(0, 0, VW, VH);
    ctx.save();
    applyZoom(ctx, sim, by);
    ctx.translate(0, sim.camY);
    halo.update(C);
    print.inks(C.ink, C.acc, C.bg, isDark(C));
    // Layered paper: far ridge, the scenery, then the near mounds, each pinned to its own depth.
    print.anchor(sim.camX * ATMOS.FAR.PARALLAX);
    drawFar(ctx, sim, C, VW, by, print.sheet);
    print.anchor(sim.camX * ATMOS.PARALLAX);
    drawAtmosphere(ctx, sim, C, VW, by, scene.t, print.sheet);
    print.anchor(sim.camX * ATMOS.NEAR.PARALLAX);
    drawNear(ctx, sim, C, VW, by, print.sheet);
    print.anchor(sim.camX);
    drawLine(ctx, sim, world, C, VW, by, print.strip);
    drawObjects(scene, by);
    drawDogs(scene, by);
    drawFigure(ctx, sim, world, by, reduce ? 0 : now);
    drawDust(ctx, sim, C, by);
    ctx.restore();
    raf = requestAnimationFrame(frame);
  };
  const start = () => { last = performance.now(); raf = requestAnimationFrame(frame); };
  // Pause while the tab is hidden; resume without a time jump.
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) start();
  });

  root.classList.add('live');
  // Reduced motion lands on the Index (unless coming back from a case study).
  if (reduce && !back) {
    el(root, '[data-rm-note]').hidden = false;
    index.showModal();
  } else stage.focus();
  start();
}
