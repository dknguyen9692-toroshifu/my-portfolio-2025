// HUD: controls hint (focus prompt + idle pulse), progress map, and the contact link
// (a real DOM link that rides along with the canvas drawing).
import { dip, type Sim } from './physics.ts';
import { plain, type LineStop, type World } from './world.ts';
import { CULL, near, type UiCopy } from './draw/kit.ts';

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

/** The contact stop's links (`el` holds them): follow the stop on screen, fade in on approach. */
export function createContactLink(el: HTMLElement, world: World) {
  const stop = world.stops.find((s) => s.type === 'contact');
  const links = [...el.querySelectorAll('a')];
  const reach = (on: boolean) => { el.classList.toggle('on', on); for (const a of links) a.tabIndex = on ? 0 : -1; };
  let visible = true;
  return {
    /** W and by are in world units; scale maps them to CSS px. */
    update(sim: Sim, W: number, by: number, scale: number) {
      if (!stop) return;
      const sx = stop.x - sim.camX;
      if (sx < -CULL || sx > W + CULL) {
        if (visible) { el.style.opacity = '0'; reach(false); visible = false; }
        return;
      }
      visible = true;
      const a = near(sim, stop, 60);
      el.style.left = `${sx * scale}px`;
      el.style.top = `${(by + dip(sim, stop.x) + 26) * scale}px`;
      el.style.opacity = String(a);
      reach(a > 0.3 && sim.mode === 'walk');
    },
  };
}

/** Within this many px of a stop, screen readers hear about it. */
const SAY_REACH = 60;

/**
 * Screen-reader companion to the canvas: a polite live region that describes the
 * stop the figure has reached (the same copy the canvas draws).
 */
export function createAnnouncer(el: HTMLElement, world: World, ui: UiCopy, touchy: boolean) {
  const describe = (o: LineStop, sim: Sim): string => {
    if (o.type === 'float') {
      return sim.found.has(o.id)
        ? `${ui.sayFound} ${[o.title, o.meta].filter(Boolean).join(' · ')}`
        : touchy ? ui.sayFloatTouch : ui.sayFloat;
    }
    const parts = [o.title, plain(o.headline), o.tagline, o.meta, o.story, o.story2, o.prompt];
    if (o.type === 'door') parts.push(touchy ? ui.sayDoorTouch : ui.sayDoor);
    return parts.filter(Boolean).map((p) => (/[.!?…→)]$/.test(p!) ? p : `${p}.`)).join(' ');
  };
  let last = '';
  return {
    update(sim: Sim) {
      if (sim.mode !== 'walk') return;
      let best: LineStop | undefined;
      let bd = SAY_REACH;
      for (const o of world.stops) {
        const d = Math.abs(o.x - sim.fig.x);
        if (d < bd) { bd = d; best = o; }
      }
      const msg = best ? describe(best, sim) : '';
      if (msg && msg !== last) el.textContent = msg;
      last = msg; // walking away and back announces the stop again
    },
  };
}
