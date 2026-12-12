// "At a glance": the box draws in and its numbers count up, once, when it enters view
// (reference/salesforce-network-prototype.html). Reduced motion: nothing moves.

const COUNT_MS = 1100;
const THRESHOLD = 0.4;

export function mountGlance(box: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nums = [...box.querySelectorAll<HTMLElement>('b[data-to]')].map((b) => {
    const d = b.dataset;
    const to = Number(d.to);
    const from = Number(d.from ?? 0);
    const dec = Number(d.dec ?? 0);
    const show = (v: number) => { b.textContent = `${d.pre ?? ''}${v.toFixed(dec)}${d.suf ?? ''}`; };
    show(from);
    return { to, from, show };
  });
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    box.classList.add('draw');
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / COUNT_MS);
      const e = 1 - (1 - k) ** 3;
      for (const n of nums) n.show(n.from + (n.to - n.from) * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: THRESHOLD });
  io.observe(box);
}
