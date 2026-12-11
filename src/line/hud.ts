// HUD. Milestone 2: the controls hint (focus prompt + idle pulse).
// Milestone 3 adds the progress map.
import type { Sim } from './physics.ts';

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
