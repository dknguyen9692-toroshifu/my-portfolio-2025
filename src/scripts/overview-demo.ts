// OverviewDemo's steps (data-s 0–3). The deck works on copies of the article, so this listens on
// the document instead of binding to elements. A hint click moves on (the last one replays);
// on the slide being shown, a step also moves on by itself after its pause, and each time the
// slide comes into view the demo starts again from step 0. The article's own copy keeps its last step.
const PAUSE = [2600, 3800, 2600];
const TICK = 250;

export function mountDemos(): void {
  const set = (d: HTMLElement, s: number) => { d.dataset.s = String(s); d.dataset.t = '0'; };
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('[data-demo-go]');
    const d = b?.closest<HTMLElement>('[data-demo]');
    if (d) set(d, (Number(d.dataset.s) + 1) % 4);
  });
  setInterval(() => {
    for (const d of document.querySelectorAll<HTMLElement>('.slide [data-demo]')) {
      if (!d.closest('.slide.on')) { delete d.dataset.on; continue; }
      if (!d.dataset.on) { d.dataset.on = '1'; set(d, 0); }
      const s = Number(d.dataset.s);
      const t = Number(d.dataset.t ?? 0) + TICK;
      d.dataset.t = String(t);
      if (s < 3 && t >= PAUSE[s]) set(d, s + 1);
    }
  }, TICK);
}
