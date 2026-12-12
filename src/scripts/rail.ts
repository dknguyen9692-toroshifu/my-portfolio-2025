// Reading rail behaviour (prototype buildTicks/updateRail), on the window's scroll.

/** Top/bottom inset of the ticks and the figure's travel on the rail (px). */
const TICK_INSET = 20;
const FIG_INSET = 34;
/** A section counts as current once its heading is this close below the top. */
const AHEAD = 120;
const HEAD_GAP = 40;
/** Scroll distance per walk-pose swap, and how long the pose holds after scrolling stops. */
const STRIDE = 40;
const STOP_MS = 160;

export function mountRail(rail: HTMLElement, heads: HTMLElement[]): void {
  const fig = rail.querySelector<SVGElement>('svg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight || 1;
  let ticks: HTMLElement[] = [];
  let tops: number[] = [];

  const build = () => {
    for (const t of ticks) t.remove();
    const rh = rail.clientHeight;
    const max = maxScroll();
    tops = heads.map(docTop);
    ticks = heads.map((h, i) => {
      const t = document.createElement('i');
      t.className = 'tk';
      const y = ((tops[i] - HEAD_GAP) / max) * (rh - 2 * TICK_INSET) + TICK_INSET;
      t.style.top = `${Math.min(rh - TICK_INSET, Math.max(TICK_INSET, y))}px`;
      t.title = h.textContent ?? '';
      t.addEventListener('click', () => scrollTo({ top: tops[i] - HEAD_GAP, behavior: reduce ? 'auto' : 'smooth' }));
      rail.appendChild(t);
      return t;
    });
  };

  const update = () => {
    const p = Math.min(1, scrollY / maxScroll());
    if (fig) fig.style.top = `${FIG_INSET + p * (rail.clientHeight - 2 * FIG_INSET)}px`;
    let cur = 0;
    tops.forEach((top, i) => { if (scrollY + AHEAD >= top - HEAD_GAP) cur = i; });
    ticks.forEach((t, i) => t.classList.toggle('cur', i === cur));
  };

  let timer = 0;
  addEventListener('scroll', () => {
    update();
    if (reduce) return;
    rail.classList.toggle('walking', Math.floor(scrollY / STRIDE) % 2 === 1);
    clearTimeout(timer);
    timer = window.setTimeout(() => rail.classList.remove('walking'), STOP_MS);
  }, { passive: true });

  // Re-measure when the page changes height (images, fonts, resize).
  new ResizeObserver(() => { build(); update(); }).observe(document.body);
  build();
  update();
}
