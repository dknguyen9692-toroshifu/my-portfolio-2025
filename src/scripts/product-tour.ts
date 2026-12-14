// "In the product" (ProductTour.astro): each screen's callout draws itself once, when the
// screen is well into view, and callout labels are kept inside their screenshot (they are
// long next to a phone-sized image). With reduced motion the callouts are simply there.

/** Share of a screen that must be visible before its callout draws. */
const SEEN = 0.45;
/** Callout labels stay at least this far inside their screenshot's edge (px). */
const INSET = 6;

/** Nudge each callout label under `root` back inside its screenshot. */
export function fitLabels(root: Element): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-tshot] .label')) {
    el.style.marginLeft = '';
    const box = el.parentElement!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const over = Math.max(0, r.right - (box.right - INSET)) - Math.max(0, box.left + INSET - r.left);
    if (over) el.style.marginLeft = `${-over}px`;
  }
}

export function mountProductTour(root: HTMLElement): void {
  new ResizeObserver(() => fitLabels(root)).observe(root);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.dataset.live = '';
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }, { threshold: SEEN });
  for (const el of root.querySelectorAll('[data-tshot]')) io.observe(el);
}
