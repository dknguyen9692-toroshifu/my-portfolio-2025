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
import { createContactLink, createHint, createMap } from './hud.ts';
import { applyZoom, enterDoor, saveReturn, standAtDoor, stepDoor, takeReturn } from './doors.ts';

/** The line sits at 60% of the stage height (prototype baseY). */
const BASE = 0.6;
/** Longest frame step; avoids tunnelling after a stall. */
const MAX_DT = 0.033;
/** "Go there" lands this far before the stop, so it's in view ahead of the figure. */
const GO_THERE_OFFSET = 50;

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

  let W = 0;
  let H = 0;
  const resize = () => {
    const r = stage.getBoundingClientRect();
    const d = devicePixelRatio || 1;
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  resize();
  new ResizeObserver(resize).observe(stage);

  const { palette: C } = watchPalette({
    ink: el(root, '[data-probe=ink]'), mute: el(root, '[data-probe=mute]'), bg: el(root, '[data-probe=bg]'),
  });

  const sim = createSim({ reduce, viewWidth: W });
  // Back from a case study: start in its doorway and zoom out.
  const back = takeReturn(world);
  if (back) standAtDoor(sim, back, W);

  const leave = (door: LineStop) => {
    saveReturn(door);
    location.assign(`/work/${door.slug}/`);
  };
  // Bfcache restore after leaving through a door: zoom back out instead of staying zoomed in.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    takeReturn(world);
    if (sim.door && sim.mode === 'leaving') standAtDoor(sim, sim.door, W);
  });
  // Any other link to a case study (Index overlay, hidden stop list) also returns to its door.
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

  const scene: Scene = { ctx, C, sim, world, W, t: 0, dt: 0, touchy, ui: data.ui };
  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (sim.mode === 'walk') step(sim, world, dt, W);
    else {
      stepFlex(sim, dt);
      if (stepDoor(sim, dt) && sim.door) leave(sim.door);
    }
    stepInk(sim, world, dt);
    hint.update(dt, sim);
    map.update(sim);

    const by = H * BASE;
    contact.update(sim, W, by);
    scene.W = W; scene.t = now / 1000; scene.dt = dt;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    applyZoom(ctx, sim, by);
    ctx.translate(0, sim.camY);
    drawAtmosphere(ctx, sim, C, W, by, scene.t);
    drawLine(ctx, sim, world, C, W, by);
    drawObjects(scene, by);
    drawFigure(ctx, sim, world, C, by, now);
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
  stage.focus();
  start();
}
