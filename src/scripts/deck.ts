// Case studies are slide decks (Deck.astro, BUILD_BRIEF.md §10f). This turns the rendered
// article into slides, so copy stays in the MDX:
//   title     meta, title, hook, hero image (and anything else before the first ##)
//   per ## section, by what it holds:
//     At a glance box  → one slide; it draws in and its numbers count up when shown (so do
//                        Results wherever it sits)
//     NetworkStory     → one slide per step; the diagram itself moves into the deck and
//                        animates from step to step (network-story.ts, data-present)
//     ProductTour      → one slide per screen, with its move's heading and text (after a Storyboard's
//                        slide, if the section has one)
//     DayTabs          → one slide: its text and tabs, with the chosen tab's demo beside them
//     figures          → each figure beside the text that comes before it (alone, full width,
//                        when there is none)
//     text             → one slide (text after the last figure gets its own)
//     blockquote       → a slide of its own
// Images are not links in the deck. ?slide=N links to a slide (the first has a clean URL).
// The counter, or O, opens the list of slides (deck-list.ts). The pause button, or P, shows on slides
// with something that loops and freezes it (Deck.astro's `.paused`); the next slide plays again.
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
  const pause = $<HTMLButtonElement>('[data-deck-pause]');
  const list = $<HTMLDialogElement>('[data-deck-list]');
  const story = main.querySelector<HTMLElement>('[data-story]');
  const slides: Slide[] = [];

  const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', kids: Node[] = []) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.append(...kids);
    return el;
  };
  /** Moves an image's address between `from` and `to` (e.g. src ↔ data-src). */
  const swap = (img: Element, from: string, to: string) => {
    for (const a of ['srcset', 'src']) {
      const v = img.getAttribute(from + a);
      if (v !== null) { img.setAttribute(to + a, v); img.removeAttribute(from + a); }
    }
  };
  /** A copy for the deck: images stay, their zoom links go. A copied image starts loading the
   *  moment it's made, lazy or not, so the original's address is moved to data-src/data-srcset
   *  for the copy and put back (the original is hidden and lazy, so it stays unloaded); the copy
   *  loads when `warm` reaches its slide. */
  const copy = (el: Element) => {
    const imgs = el.querySelectorAll('img');
    imgs.forEach((i) => swap(i, '', 'data-'));
    const c = el.cloneNode(true) as HTMLElement;
    imgs.forEach((i) => swap(i, 'data-', ''));
    for (const a of c.querySelectorAll('a[data-zoom]')) a.replaceWith(...a.childNodes);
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

  const kids = [...main.children].filter((e) => e.tagName !== 'SCRIPT' && !e.matches('.case-top,.end'));
  let i = kids.findIndex((e) => e.tagName === 'H2');
  if (i < 0) i = kids.length;

  // Title slide: everything before the first section, the hero beside it.
  const hero = kids.find((e) => e.matches('.hero'));
  add('title', null, [text(kids.slice(0, i).filter((e) => e !== hero)), ...(hero ? [media(hero)] : [])]);

  // A section's nodes, in order: each figure with the text before it; quotes alone; leftover text alone.
  const plain = (title: string, nodes: Element[]) => {
    let buf: Element[] = [];
    const flush = () => { if (buf.length) add('text', title, [text(buf)]); buf = []; };
    for (const e of nodes) {
      if (e.tagName === 'FIGURE') { add(buf.length ? 'split' : 'figure', title, buf.length ? [text(buf), media(e)] : [media(e)]); buf = []; }
      else if (e.tagName === 'BLOCKQUOTE') { flush(); add('quote', title, [copy(e)]); }
      else buf.push(e);
    }
    flush();
  };
  // Sections
  while (i < kids.length) {
    const title = kids[i].textContent!;
    const nodes: Element[] = [];
    for (i++; i < kids.length && kids[i].tagName !== 'H2'; i++) nodes.push(kids[i]);
    const glance = nodes.find((e) => e.matches('[data-glance]'));
    const tour = nodes.find((e) => e.matches('[data-tour]'));
    const day = nodes.find((e) => e.matches('[data-day]'));
    if (glance) {
      add('glance', title, [copy(glance)]);
    } else if (day) {
      const c = copy(day);
      c.querySelector('[data-day-lead]')!.append(...nodes.filter((e) => e !== day).map(copy));
      add('day', title, [c]);
    } else if (story && nodes.includes(story)) {
      // The section's intro, if any, leads into the story on its own slides, laid out like any section.
      plain(title, nodes.filter((e) => e !== story));
      story.querySelectorAll('[data-step]').forEach((_, k) => add('story', title, [h('div', 'hold')], k));
    } else if (tour) {
      if (nodes.some((e) => e.matches('[data-board]'))) plain(title, nodes.filter((e) => e !== tour));
      for (const g of tour.querySelectorAll('.group')) {
        const head = [...g.children].filter((e) => !e.matches('[data-tshot]'));
        for (const shot of g.querySelectorAll('[data-tshot]')) add('shot', title, [text(head), media(shot)]);
      }
    } else plain(title, nodes);
  }

  // The At a glance box and results animate in when their slide is shown (draw in, count up).
  for (const el of host.querySelectorAll<HTMLElement>('[data-glance],[data-results]')) mountGlance(el);

  // On touch devices the film is a recording: drawn live, its layers are more than a phone has memory for.
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) {
    for (const f of host.querySelectorAll<HTMLElement>('[data-film]')) {
      const v = Object.assign(h('video'), { muted: true, loop: true, playsInline: true, preload: 'none', poster: `${f.dataset.film}.webp`, src: `${f.dataset.film}.mp4` });
      f.replaceChildren(v);
      f.parentElement!.querySelector('style')!.remove();
    }
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  /** Plays a slide's film; where the phone won't start it by itself (Low Power Mode), it gets a play button. */
  const play = (v: HTMLVideoElement): Promise<void> => v.play().catch(async (e) => {
    if (e.name === 'NotAllowedError') v.controls = true;
    // Safari only streams from a host that sends parts of a file (the v2 preview doesn't): fetch it whole
    if (e.name === 'NotSupportedError' && !v.src.startsWith('blob:')) {
      v.src = URL.createObjectURL(new Blob([await (await fetch(v.src)).arrayBuffer()], { type: 'video/mp4' }));
      if (v.closest('.on') && !deck.matches('.paused')) return play(v);
    }
  });

  // Images load for the slide shown and its neighbours (WARM behind, WARM_AHEAD ahead), so a
  // demo is ready when you reach it but opening a case study doesn't fetch every slide's screens.
  const WARM = 1;
  const WARM_AHEAD = 2;
  const warm = (to: number) => {
    for (let k = Math.max(0, to - WARM); k <= Math.min(slides.length - 1, to + WARM_AHEAD); k++) {
      for (const img of slides[k].el.querySelectorAll('img[data-src]')) {
        (img as HTMLImageElement).loading = 'eager';
        swap(img, 'data-', '');
      }
    }
  };

  const hold = (on: boolean) => {
    deck.classList.toggle('paused', on);
    pause.ariaPressed = String(on);
    const v = slides[cur]?.el.querySelector('video');
    if (v && on) v.pause();
    else if (v && !still.matches) play(v);
  };
  let cur = -1;
  const go = (n: number) => {
    const to = Math.max(0, Math.min(slides.length - 1, n));
    const s = slides[to];
    const was = slides[cur]?.el.querySelector('video');
    hold(false);
    if (was) { was.pause(); was.currentTime = 0; }
    s.el.style.setProperty('--dir', to < cur ? '-1' : '1');
    slides.forEach((x, k) => x.el.classList.toggle('on', k === to));
    warm(to);
    if (story && s.story !== undefined) {
      s.el.querySelector('.hold')!.append(story);
      story.dataset.present = String(s.story);
      story.querySelectorAll('[data-step]').forEach((x, k) => x.classList.toggle('on', k === s.story));
    }
    // A screen's landing motion waits until the screen is in view: on phones it sits below the text.
    const land = s.el.querySelector('[data-landing]');
    if (land) {
      s.el.classList.add('landing-hold');
      new IntersectionObserver(([e], io) => {
        if (e.isIntersecting) { s.el.classList.remove('landing-hold'); io.disconnect(); }
      }, { threshold: 0.6 }).observe(land.parentElement!);
    }
    cur = to;
    count.textContent = `${to + 1} / ${slides.length}`;
    prog.style.width = `${((to + 1) / slides.length) * 100}%`;
    prev.disabled = to === 0;
    next.disabled = to === slides.length - 1;
    history.replaceState(history.state, '', (to ? `?slide=${to + 1}` : location.pathname) + location.hash);
    fit(s.el);
    const film = s.el.querySelector('video');
    if (film && !still.matches) play(film);
    // loops in CSS, a film, or the network diagram, which draws itself on a canvas
    pause.hidden = !s.el.querySelector('canvas') && (!film || still.matches) && !s.el.getAnimations({ subtree: true }).some((a) => a.effect!.getTiming().iterations === Infinity);
  };
  new ResizeObserver(() => fit(slides[cur].el)).observe(host);

  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  const toggle = () => hold(!deck.matches('.paused'));
  pause.addEventListener('click', toggle);
  // The slide list's code loads the first time it's opened.
  const open = async () => (await import('./deck-list')).openList(list, slides, cur, go, next);
  $('[data-deck-open]').addEventListener('click', open);
  document.addEventListener('keydown', (e) => {
    if (list.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === ' ' && (e.target as Element).closest('button,a')) return; // Space presses buttons
    if (['ArrowRight', 'PageDown', ' '].includes(k)) go(cur + 1);
    else if (['ArrowLeft', 'PageUp'].includes(k)) go(cur - 1);
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'p' || k === 'P') { if (!pause.hidden) toggle(); }
    else if (k === 'o' || k === 'O') open();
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
