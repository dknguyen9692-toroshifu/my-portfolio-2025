// Case studies are slide decks (Deck.astro, BUILD_BRIEF.md §10f). This turns the rendered
// article into slides, so copy stays in the MDX:
//   title     meta, title, hook, hero image (and anything else before the first ##)
//   per ## section, by what it holds:
//     At a glance box  → one slide; it draws in and its numbers count up when shown (so do
//                        Results wherever it sits)
//     NetworkStory     → one slide per step; the diagram itself moves into the deck and
//                        animates from step to step (network-story.ts, data-present)
//     ProductTour      → one slide per screen, with its move's heading and text
//     figures          → each figure beside the text that comes before it (alone, full width,
//                        when there is none)
//     text             → one slide (text after the last figure gets its own)
//     blockquote       → a slide of its own
// Images are not links in the deck. ?slide=N links to a slide (the first has a clean URL).
import { mountGlance } from './glance';

/** A horizontal swipe at least this long (px) changes slide. */
const SWIPE = 50;
/** Callout labels stay at least this far inside their screenshot's edge (px). */
const INSET = 6;
/** On larger screens, text shrinks to fit its slide, down to this size (px). Phones scroll. */
const MIN_TEXT = 14;
const LARGE = '(min-width: 761px)';

interface Slide { el: HTMLElement; story?: number }

/** Nudge each callout label in a slide back inside its screenshot. */
function fitLabels(root: Element): void {
  for (const el of root.querySelectorAll<HTMLElement>('.label')) {
    el.style.marginLeft = '';
    const box = el.parentElement!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const over = Math.max(0, r.right - (box.right - INSET)) - Math.max(0, box.left + INSET - r.left);
    if (over) el.style.marginLeft = `${-over}px`;
  }
}

/** Shrink a slide's text until the slide fits (larger screens only), then fit its callout labels. */
function fit(el: HTMLElement): void {
  const body = el.querySelector<HTMLElement>('.body')!;
  body.style.fontSize = '';
  if (matchMedia(LARGE).matches) {
    let f = parseFloat(getComputedStyle(body).fontSize);
    while (el.scrollHeight > el.clientHeight + 1 && f > MIN_TEXT) {
      f = Math.max(MIN_TEXT, f * 0.94);
      body.style.fontSize = `${f}px`;
    }
  }
  fitLabels(el);
}

export function openDeck(start: number): void {
  const deck = document.querySelector<HTMLElement>('[data-deck]');
  const main = document.querySelector<HTMLElement>('[data-case]');
  if (!deck || !main) return;
  const $ = <T extends Element>(sel: string) => deck.querySelector<T>(sel)!;
  const host = $<HTMLElement>('[data-deck-slides]');
  const count = $<HTMLElement>('[data-deck-count]');
  const prog = $<HTMLElement>('[data-deck-prog]');
  const prev = $<HTMLButtonElement>('[data-deck-prev]');
  const next = $<HTMLButtonElement>('[data-deck-next]');
  const story = main.querySelector<HTMLElement>('[data-story]');
  const slides: Slide[] = [];

  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', kids: Node[] = []) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.append(...kids);
    return el;
  };
  /** A copy for the deck: images stay, their zoom links go. Images load eagerly unless marked
   *  data-lazy (product demo screens), which then load when their slide is shown. */
  const copy = (el: Element) => {
    const c = el.cloneNode(true) as HTMLElement;
    for (const a of c.querySelectorAll('a[data-zoom]')) a.replaceWith(...a.childNodes);
    for (const img of c.querySelectorAll('img')) if (!img.hasAttribute('data-lazy')) img.loading = 'eager';
    return c;
  };
  const add = (kind: string, title: string | null, body: Node[], step?: number) => {
    const el = h('section', `slide s-${kind}`);
    el.setAttribute('aria-roledescription', 'slide');
    if (title) el.append(h('h2', '', [document.createTextNode(title)]));
    el.append(h('div', 'body', body));
    host.append(el);
    slides.push({ el, story: step });
  };
  const text = (nodes: Element[]) => h('div', 'text', nodes.map(copy));
  const media = (fig: Element) => h('div', 'media', [copy(fig)]);

  const kids = [...main.children].filter((e) => e.tagName !== 'SCRIPT' && !e.matches('.case-top, .end'));
  let i = kids.findIndex((e) => e.tagName === 'H2');
  if (i < 0) i = kids.length;

  // Title slide: everything before the first section, the hero beside it.
  const hero = kids.find((e) => e.matches('.hero'));
  add('title', null, [text(kids.slice(0, i).filter((e) => e !== hero)), ...(hero ? [media(hero)] : [])]);

  // Sections
  while (i < kids.length) {
    const title = kids[i].textContent ?? '';
    const nodes: Element[] = [];
    for (i++; i < kids.length && kids[i].tagName !== 'H2'; i++) nodes.push(kids[i]);
    const glance = nodes.find((e) => e.matches('[data-glance]'));
    const tour = nodes.find((e) => e.matches('[data-tour]'));
    if (glance) {
      add('glance', title, [copy(glance)]);
    } else if (story && nodes.includes(story)) {
      // The section's intro, if any, leads into the story on its own slide, beside its figure if it has one.
      const lead = nodes.filter((e) => e !== story);
      const fig = lead.find((e) => e.tagName === 'FIGURE');
      const words = lead.filter((e) => e !== fig);
      if (fig) add(words.length ? 'split' : 'figure', title, words.length ? [text(words), media(fig)] : [media(fig)]);
      else if (lead.length) add('text', title, [text(lead)]);
      story.querySelectorAll('[data-step]').forEach((_, k) => add('story', title, [h('div', 'hold')], k));
    } else if (tour) {
      for (const g of tour.querySelectorAll('.group')) {
        const head = [...g.children].filter((e) => !e.matches('[data-tshot]'));
        for (const shot of g.querySelectorAll('[data-tshot]')) add('shot', title, [text(head), media(shot)]);
      }
    } else {
      // In order: each figure with the text before it; quotes alone; leftover text alone.
      let buf: Element[] = [];
      const flush = () => { if (buf.length) add('text', title, [text(buf)]); buf = []; };
      for (const e of nodes) {
        if (e.tagName === 'FIGURE') { add(buf.length ? 'split' : 'figure', title, buf.length ? [text(buf), media(e)] : [media(e)]); buf = []; }
        else if (e.tagName === 'BLOCKQUOTE') { flush(); add('quote', title, [copy(e)]); }
        else buf.push(e);
      }
      flush();
    }
  }

  // The At a glance box and results animate in when their slide is shown (draw in, count up).
  for (const el of host.querySelectorAll<HTMLElement>('[data-glance], [data-results]')) mountGlance(el);

  let cur = -1;
  const go = (n: number) => {
    const to = Math.max(0, Math.min(slides.length - 1, n));
    const s = slides[to];
    s.el.style.setProperty('--dir', to < cur ? '-1' : '1');
    slides.forEach((x, k) => x.el.classList.toggle('on', k === to));
    if (story && s.story !== undefined) {
      s.el.querySelector('.hold')!.append(story);
      story.dataset.present = String(s.story);
    }
    cur = to;
    count.textContent = `${to + 1} / ${slides.length}`;
    prog.style.width = `${((to + 1) / slides.length) * 100}%`;
    prev.disabled = to === 0;
    next.disabled = to === slides.length - 1;
    history.replaceState(history.state, '', (to ? `?slide=${to + 1}` : location.pathname) + location.hash);
    fit(s.el);
  };
  new ResizeObserver(() => fit(slides[cur].el)).observe(host);

  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === ' ' && (e.target as Element).closest('button, a')) return; // Space presses buttons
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

  go(start);
}
