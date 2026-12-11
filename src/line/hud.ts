// HUD: controls hint (focus prompt + idle pulse), progress map, and the contact link
// (a real DOM link that rides along with the canvas drawing).
import { dip, type Sim } from './physics.ts';
import type { World } from './world.ts';
import { CULL, near } from './draw/kit.ts';

export interface HintCopy {
  /** Default hint (already rendered in the element by the page). */
  keys: string;
  touch: string;
  /** Shown while the page can't hear keys yet. */
  focus: string;
}

const PULSE_AFTER = 3.5; // seconds idle

export function createHint(el: HTMLElement, copy: HintCopy, touchy: boolean) {
  const base = touchy ? copy.touch : copy.keys;
  let shown = '';
  let touched = false;
  let idle = 0;
  const show = (html: string) => {
    if (html !== shown) { el.innerHTML = html; shown = html; }
  };
  show(base);
  return {
    poke() {
      touched = true;
      idle = 0;
      el.classList.remove('pulse');
    },
    update(dt: number, sim: Sim) {
      if (!touched && sim.mode === 'walk') {
        idle += dt;
        show(!document.hasFocus() && !touchy ? copy.focus : base);
        if (idle > PULSE_AFTER && sim.auto === null && !sim.reduce) el.classList.add('pulse');
      } else if (touched) show(base);
    },
  };
}

/** Progress map: markers are server-rendered; this moves the "you are here" dot and handles clicks. */
export function createMap(el: HTMLElement, world: World, travel: (x: number) => void) {
  const me = el.querySelector<HTMLElement>('[data-me]');
  el.addEventListener('click', (e) => {
    const r = el.getBoundingClientRect();
    travel(((e.clientX - r.left) / r.width) * world.len);
  });
  let last = -1;
  return {
    update(sim: Sim) {
      const pct = Math.round((sim.fig.x / world.len) * 1000) / 10;
      if (me && pct !== last) { me.style.left = `${pct}%`; last = pct; }
    },
  };
}

/** The contact stop's link: follows the stop on screen, fades in on approach. */
export function createContactLink(el: HTMLElement, world: World) {
  const stop = world.stops.find((s) => s.type === 'contact');
  let visible = true;
  return {
    update(sim: Sim, W: number, by: number) {
      if (!stop) return;
      const sx = stop.x - sim.camX;
      if (sx < -CULL || sx > W + CULL) {
        if (visible) { el.style.opacity = '0'; el.classList.remove('on'); el.tabIndex = -1; visible = false; }
        return;
      }
      visible = true;
      const a = near(sim, stop, 60);
      const on = a > 0.3 && sim.mode === 'walk';
      el.style.left = `${sx}px`;
      el.style.top = `${by + dip(sim, stop.x) + 26}px`;
      el.style.opacity = String(a);
      el.classList.toggle('on', on);
      el.tabIndex = on ? 0 : -1;
    },
  };
}
