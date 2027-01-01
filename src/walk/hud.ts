// The words over the painting, all real HTML: a caption at each stop, the progress map, the hint,
// and a live region that tells screen readers where he is.
import { clamp, fromMap, groundAt, placeOf, toMap, type Place, type Stop } from './places.ts';
import type { Screen, Walker } from './walker.ts';

/** Phrases that aren't a stop's own copy, from the page. */
export interface Phrases {
  sayDoor: string;
  sayDoorTouch: string;
}

interface Caption { el: HTMLElement; stop: Stop; place: Place; near: boolean; w: number; h: number }

/** Captions ride along with the painting and dissolve in as he comes near. */
export function createCaptions(root: HTMLElement, stops: Stop[]) {
  const list: Caption[] = [...root.querySelectorAll<HTMLElement>('[data-stop]')].map((el) => {
    const stop = stops.find((s) => s.id === el.dataset.stop)!;
    return { el, stop, place: placeOf(stop.id), near: false, w: 0, h: 0 };
  });
  const measure = () => { for (const c of list) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; } };
  measure();
  document.fonts?.ready.then(measure);
  return {
    measure,
    update(w: Walker, s: Screen): void {
      const low = s.H < 480; // a phone on its side: words stand beside a building, not on it
      for (const c of list) {
        const { el, stop, place } = c;
        const near = w.on && !w.enter && w.t - w.since > 0.7 && Math.abs(w.x - stop.x) < place.reach;
        if (near !== c.near) { c.near = near; el.classList.toggle('near', near); }
        const half = c.w / 2;
        const left = clamp((stop.x - w.cam) * s.U + (low && place.beside ? 240 * s.U + half : 0), half + (low ? 190 : 20), Math.max(half + 20, s.W - half - 20));
        const top = Math.max(s.W < 700 ? 104 : low ? 60 : 88, s.H - (1080 - place.y) * s.U - c.h);
        el.style.transform = `translate(${(left - half).toFixed(1)}px,${top.toFixed(1)}px)`;
      }
    },
    /** The door he is standing near, if any. */
    door: (): Stop | undefined => list.find((c) => c.near && c.stop.type === 'door')?.stop,
    /** The doorway itself at a point on the screen, if any: for fingers, which also tap to run past. */
    doorwayAt(px: number, py: number, w: Walker, s: Screen): Stop | undefined {
      const x = px / s.U + w.cam;
      const up = groundAt(x) - (py - (s.H - 1080 * s.U)) / s.U;
      return list.find((c) => c.stop.type === 'door' && Math.abs(x - c.place.door!) < 55 && up > -30 && up < 200)?.stop;
    },
    /** The building with a door painted at a point on the screen, if any: for the mouse. */
    doorAt(px: number, py: number, w: Walker, s: Screen): Stop | undefined {
      const x = px / s.U + w.cam;
      const y = (py - (s.H - 1080 * s.U)) / s.U;
      return list.find((c) => c.stop.type === 'door' && Math.abs(x - c.place.door!) < 230 && y > c.place.y + 30 && y < groundAt(x) + 45)?.stop;
    },
  };
}

/** The progress map: a dot per stop (server-rendered) and a lamp for him. A click travels there. */
export function createMap(el: HTMLElement, stops: Stop[], travel: (x: number) => void) {
  const me = el.querySelector<HTMLElement>('[data-me]')!;
  let last = '';
  el.addEventListener('click', (e) => {
    const r = el.getBoundingClientRect();
    const pct = ((e.clientX - r.left) / r.width) * 100;
    // a click near a dot means that stop
    const dot = stops.map((s) => placeOf(s.id).map).sort((a, b) => Math.abs(a - pct) - Math.abs(b - pct))[0];
    travel(fromMap(Math.abs(dot - pct) * r.width < 1200 ? dot : pct, stops));
  });
  return {
    update(w: Walker): void {
      const left = `${toMap(w.x, stops).toFixed(2)}%`;
      if (left !== last) me.style.left = last = left;
    },
  };
}

export function createHint(el: HTMLElement) {
  let timer = 0;
  const hide = () => { clearTimeout(timer); el.classList.remove('show'); };
  return { hide, show(): void { clearTimeout(timer); el.classList.add('show'); timer = window.setTimeout(hide, 7000); } };
}

/** Describes the stop he has reached, in the same words as its caption. */
export function createAnnouncer(el: HTMLElement, stops: Stop[], say: Phrases, touch: boolean) {
  const describe = (s: Stop): string => {
    const words = [s.title, s.meta, s.story, s.story2].filter(Boolean).map((p) => (/[.!?…)]$/.test(p!) ? p : `${p}.`)).join(' ');
    return s.type === 'door' ? `${words} ${touch ? say.sayDoorTouch : say.sayDoor}` : words;
  };
  let last = '';
  return {
    update(w: Walker): void {
      if (!w.on || w.enter) return;
      const s = stops.find((o) => Math.abs(w.x - o.x) < placeOf(o.id).reach);
      const msg = s ? describe(s) : '';
      if (msg && msg !== last) el.textContent = msg;
      last = msg; // walking away and back says it again
    },
  };
}
