// Mounts The Line on `/`. Framework-free: the page passes the stops and UI copy as
// JSON and this owns the canvas, the loop, input and the HUD.
import { createWorld, type LineStop } from './world.ts';
import { createSim, step, stepFlex, stepInk } from './physics.ts';
import { drawAtmosphere } from './atmosphere.ts';
import { attachInput, goTo } from './input.ts';
import { watchPalette } from './colors.ts';
import { drawLine } from './draw/line.ts';
import { drawDust } from './draw/dust.ts';
import { drawObjects } from './draw/objects.ts';
import type { Scene, UiCopy } from './draw/kit.ts';
import { drawFigure } from './figure.ts';
import { createAnnouncer, createContactLink, createHint, createMap } from './hud.ts';
import { applyZoom, enterDoor, saveReturn, standAtDoor, stepDoor, takeReturn } from './doors.ts';

/** The line sits at 60% of the stage height (prototype baseY). */
const BASE = 0.6;
/** Longest frame step; avoids tunnelling after a stall. */
const MAX_DT = 0.033;
/** "Go there" lands this far before the stop, so it's in view ahead of the figure. */
const GO_THERE_OFFSET = 50;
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

  const { palette: C } = watchPalette({
    ink: el(root, '[data-probe=ink]'), mute: el(root, '[data-probe=mute]'),
    bg: el(root, '[data-probe=bg]'), accText: el(root, '[data-probe=acc-text]'),
  });

  const sim = createSim({ reduce, viewWidth: VW });
  // Back from a case study: start in its doorway and zoom out.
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

  // Index overlay: a modal <dialog>. Without JS the Index button is a plain link to /index/.
  const index = el<HTMLDialogElement>(root, '[data-line-index]');
  el(root, '[data-open-index]').addEventListener('click', (e) => { e.preventDefault(); index.showModal(); });
  index.addEventListener('close', () => stage.focus());
  index.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-go], [data-close]');
    if (!b) return;
    index.close();
    if (b.dataset.go) travel(Number(b.dataset.go) - GO_THERE_OFFSET);
  });

  attachInput(stage, sim, world, {
    poke: hint.poke,
    busy: () => sim.mode !== 'walk' || index.open,
    enter: (door) => {
      hint.poke();
      enterDoor(sim, door);
      if (sim.mode === 'leaving') leave(door); // reduced motion: no zoom
    },
  });

  // The stage's focus ring shows only when it was reached with Tab, not on click or load.
  addEventListener('keydown', (e) => { if (e.key === 'Tab') root.classList.add('kbd'); });
  addEventListener('pointerdown', () => root.classList.remove('kbd'));

  const scene: Scene = { ctx, C, sim, world, W: VW, t: 0, dt: 0, touchy, ui: data.ui };
  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (sim.mode === 'walk') step(sim, world, dt, VW);
    else {
      stepFlex(sim, dt);
      if (stepDoor(sim, dt) && sim.door) leave(sim.door);
    }
    stepInk(sim, world, dt);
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
    drawAtmosphere(ctx, sim, C, VW, by, scene.t);
    drawLine(ctx, sim, world, C, VW, by);
    drawObjects(scene, by);
    drawFigure(ctx, sim, world, C, by, reduce ? 0 : now);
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
