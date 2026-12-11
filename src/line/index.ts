// Mounts The Line on `/`. Framework-free: the page passes the stops as JSON and
// this owns the canvas, the loop and input. Milestone 2: line, figure, physics.
import { createWorld, type LineStop } from './world.ts';
import { createSim, step, stepFlex } from './physics.ts';
import { attachInput } from './input.ts';
import { watchPalette } from './colors.ts';
import { drawLine } from './draw/line.ts';
import { drawDust } from './draw/dust.ts';
import { drawFigure } from './figure.ts';
import { createHint } from './hud.ts';

/** The line sits at 60% of the stage height (prototype baseY). */
const BASE = 0.6;
/** Longest frame step; avoids tunnelling after a stall. */
const MAX_DT = 0.033;

function el<T extends HTMLElement>(root: ParentNode, sel: string): T {
  const e = root.querySelector<T>(sel);
  if (!e) throw new Error(`The Line: missing ${sel}`);
  return e;
}

export function mountLine(root: HTMLElement): void {
  const stage = el<HTMLElement>(root, '[data-line-stage]');
  const cv = el<HTMLCanvasElement>(stage, 'canvas');
  const ctx = cv.getContext('2d');
  if (!ctx) return; // no canvas: the hidden stop list remains

  const stops = JSON.parse(el(root, '[data-line-stops]').textContent ?? '[]') as LineStop[];
  const world = createWorld(stops);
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
  const hintEl = el<HTMLElement>(root, '[data-line-hint]');
  const hint = createHint(hintEl, {
    keys: hintEl.innerHTML,
    touch: hintEl.dataset.touch ?? '',
    focus: hintEl.dataset.focus ?? '',
  }, touchy);

  attachInput(stage, sim, { poke: hint.poke, busy: () => sim.mode !== 'walk' });

  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min(MAX_DT, (now - last) / 1000);
    last = now;
    if (sim.mode === 'walk') step(sim, world, dt, W);
    else stepFlex(sim, dt);
    hint.update(dt, sim);

    const by = H * BASE;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(0, sim.camY);
    drawLine(ctx, sim, world, C, W, by);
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
