// Present mode (Deck.astro): turns the rendered case study into slides, so copy stays in
// the MDX. Loaded only when the deck opens; opened by a `deck:open` event (below).
//   title     meta, title, hook and the hero image
//   per ## section, by what it holds:
//     At a glance box  → one slide (the box draws in each time it's shown)
//     NetworkStory     → one slide per step; the diagram itself moves into the deck and
//                        animates from step to step (network-story.ts, data-present)
//     ProductTour      → one slide per screen, with its move's heading and text
//     a figure         → text beside the figure; further figures get slides of their own
//     text             → one slide; each blockquote gets its own
// Images are not links in the deck. The URL keeps ?present=N, so a slide can be shared.
// Self-contained on purpose: importing the page's own modules would split them out of the
// page's scripts and add Vite's preload helper to the loader, raising every visit's JS.

/** A horizontal swipe at least this long (px) changes slide. */
const SWIPE = 50;
/** Callout labels stay at least this far inside their screenshot's edge (px), as on the page. */
const INSET = 6;

/** Nudge each callout label in a slide back inside its screenshot (as product-tour.ts). */
function fitLabels(root: Element): void {
  for (const el of root.querySelectorAll<HTMLElement>('.label')) {
    el.style.marginLeft = '';
    const box = el.parentElement!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const over = Math.max(0, r.right - (box.right - INSET)) - Math.max(0, box.left + INSET - r.left);
    if (over) el.style.marginLeft = `${-over}px`;
  }
}

interface Slide { el: HTMLElement; story?: number }
let api: { open: (n: number) => void } | null = null;

function openDeck(n: number): void {
  api ??= mount();
  api?.open(n);
}
// Deck.astro loads this file as a standalone bundle (no exports survive), then asks for a
// slide with a `deck:open` event whose detail is the slide index.
addEventListener('deck:open', (e) => openDeck((e as CustomEvent<number>).detail));

function mount(): { open: (n: number) => void } | null {
  const dlg = document.querySelector<HTMLDialogElement>('[data-deck]');
  const main = document.querySelector<HTMLElement>('[data-case]');
  if (!dlg || !main) return null;
  const $ = <T extends Element>(sel: string) => dlg.querySelector<T>(sel)!;
  const host = $<HTMLElement>('[data-deck-slides]');
  const count = $<HTMLElement>('[data-deck-count]');
  const prog = $<HTMLElement>('[data-deck-prog]');
  const story = main.querySelector<HTMLElement>('[data-story]');
  const slides: Slide[] = [];

  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', kids: Node[] = []) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.append(...kids);
    return el;
  };
  /** A copy for the deck: images stay, their zoom links go. */
  const copy = (el: Element) => {
    const c = el.cloneNode(true) as HTMLElement;
    for (const a of c.querySelectorAll('a[data-zoom]')) a.replaceWith(...a.childNodes);
    for (const img of c.querySelectorAll('img')) img.loading = 'eager';
    return c;
  };
  const add = (kind: string, title: string | null, body: Node[], story?: number) => {
    const el = h('section', `slide s-${kind}`);
    el.setAttribute('aria-roledescription', 'slide');
    if (title) el.append(h('h2', '', [document.createTextNode(title)]));
    el.append(h('div', 'body', body));
    host.append(el);
    slides.push({ el, story });
  };
  const text = (nodes: Element[]) => h('div', 'text', nodes.map(copy));
  const media = (fig: Element) => h('div', 'media', [copy(fig)]);

  // Title slide
  const top = ['.meta', 'h1', '.hook'].map((s) => main.querySelector(`:scope > ${s}`)).filter((e): e is Element => !!e);
  const hero = main.querySelector(':scope > .hero');
  add('title', null, [text(top), ...(hero ? [media(hero)] : [])]);

  // Sections
  const kids = [...main.children].filter((e) => e.tagName !== 'SCRIPT' && !e.matches('.end'));
  let i = kids.findIndex((e) => e.tagName === 'H2');
  while (i >= 0 && i < kids.length) {
    const title = kids[i].textContent ?? '';
    const nodes: Element[] = [];
    for (i++; i < kids.length && kids[i].tagName !== 'H2'; i++) nodes.push(kids[i]);
    const glance = nodes.find((e) => e.matches('[data-glance]'));
    const tour = nodes.find((e) => e.matches('[data-tour]'));
    if (glance) {
      // Final numbers (the page may still be counting); the box draws in when shown.
      const g = copy(glance);
      for (const b of g.querySelectorAll<HTMLElement>('b[data-to]')) {
        const d = b.dataset;
        b.textContent = `${d.pre ?? ''}${Number(d.to).toFixed(Number(d.dec ?? 0))}${d.suf ?? ''}`;
      }
      g.classList.add('draw');
      add('glance', title, [g]);
    } else if (nodes.some((e) => e.matches('[data-story]')) && story) {
      story.querySelectorAll('[data-step]').forEach((_, k) => add('story', title, [h('div', 'hold')], k));
    } else if (tour) {
      for (const g of tour.querySelectorAll('.group')) {
        const head = [...g.children].filter((e) => !e.matches('[data-tshot]'));
        for (const shot of g.querySelectorAll('[data-tshot]')) add('shot', title, [text(head), media(shot)]);
      }
    } else {
      const figs = nodes.filter((e) => e.tagName === 'FIGURE');
      const quotes = nodes.filter((e) => e.tagName === 'BLOCKQUOTE');
      const prose = nodes.filter((e) => !figs.includes(e) && !quotes.includes(e));
      if (figs.length) add('split', title, [text(prose), media(figs[0])]);
      else if (prose.length) add('text', title, [text(prose)]);
      for (const f of figs.slice(1)) add('split', title, [h('div'), media(f)]);
      for (const q of quotes) add('quote', title, [copy(q)]);
    }
  }

  // The diagram lives in the page; while the deck is open it moves into the current story slide.
  const home = document.createComment('story');
  let cur = 0;
  const go = (n: number) => {
    const to = Math.max(0, Math.min(slides.length - 1, n));
    const s = slides[to];
    s.el.style.setProperty('--dir', to < cur ? '-1' : '1');
    slides.forEach((x, k) => x.el.classList.toggle('on', k === to));
    if (story && s.story !== undefined) {
      if (!home.parentNode) story.before(home);
      s.el.querySelector('.hold')!.append(story);
      story.dataset.present = String(s.story);
    }
    cur = to;
    count.textContent = `${to + 1} / ${slides.length}`;
    prog.style.width = `${((to + 1) / slides.length) * 100}%`;
    $<HTMLButtonElement>('[data-deck-prev]').disabled = to === 0;
    $<HTMLButtonElement>('[data-deck-next]').disabled = to === slides.length - 1;
    history.replaceState(history.state, '', `?present=${to + 1}${location.hash}`);
    fitLabels(s.el);
  };
  new ResizeObserver(() => fitLabels(slides[cur].el)).observe(host);

  $('[data-deck-prev]').addEventListener('click', () => go(cur - 1));
  $('[data-deck-next]').addEventListener('click', () => go(cur + 1));
  $('[data-deck-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' '].includes(k)) go(cur + 1);
    else if (['ArrowLeft', 'PageUp'].includes(k)) go(cur - 1);
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else return;
    e.preventDefault();
  });
  let x0: number | null = null;
  host.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  host.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) >= SWIPE) go(cur + (dx < 0 ? 1 : -1));
  });
  dlg.addEventListener('close', () => {
    if (story && home.parentNode) {
      home.replaceWith(story);
      delete story.dataset.present;
    }
    history.replaceState(history.state, '', location.pathname + location.hash);
    document.querySelector<HTMLElement>('[data-present-open]')?.focus();
  });

  return {
    open: (n) => {
      if (!dlg.open) dlg.showModal();
      go(n);
      dlg.focus();
    },
  };
}
