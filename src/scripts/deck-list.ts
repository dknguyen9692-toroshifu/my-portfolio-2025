// The slide list (Deck.astro's <dialog>), opened from the "12 / 19" counter or with O. Loaded the
// first time it's opened, so it costs case pages nothing up front (JavaScript budget, brief §7).
// Every slide is a numbered row with its section's title. When a section runs over several slides,
// the later ones sit under it by what they show: a product screen's heading (its caption when
// screens share a heading), a story step's title, a quote, or the slide's first sentence.
interface Slide { el: HTMLElement; story?: number }

const words = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const h3 = (s: Slide) => words(s.el.querySelector('.s-shot h3'));

/** What a slide shows, within its section. */
function label(s: Slide, group: Slide[]): string {
  if (s.story !== undefined) return words(document.querySelectorAll('[data-step] h3')[s.story]);
  const title = h3(s);
  if (title) return group.filter((g) => h3(g) === title).length > 1 ? words(s.el.querySelector('figcaption')) || title : title;
  const quote = s.el.querySelector('blockquote p');
  if (quote) return words(quote);
  const text = words(s.el.querySelector('.text p'));
  return /^.+?[.!?](?=\s|$)/.exec(text)?.[0] ?? text;
}

function build(list: HTMLElement, slides: Slide[], pick: (n: number) => void): void {
  const name = (s: Slide) => words(s.el.querySelector('h1, h2'));
  const row = (n: number, text: string, sub: boolean) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = sub ? 'sub' : '';
    const num = document.createElement('i');
    num.textContent = String(n + 1);
    const t = document.createElement('span');
    t.textContent = text;
    b.append(num, t);
    b.addEventListener('click', () => pick(n));
    const li = document.createElement('li');
    li.append(b);
    list.append(li);
  };
  for (let i = 0; i < slides.length;) {
    const title = name(slides[i]);
    let end = i + 1;
    while (end < slides.length && name(slides[end]) === title) end++;
    const group = slides.slice(i, end);
    // A tour's section has no slide of its own: its title is a heading over its screens.
    const tour = group.length > 1 && !!h3(group[0]);
    if (tour) {
      const li = document.createElement('li');
      li.className = 'head';
      li.textContent = title;
      list.append(li);
    }
    group.forEach((s, k) => row(i + k, k || tour ? label(s, group) : title, k > 0 || tour));
    i = end;
  }
}

export function openList(dlg: HTMLDialogElement, slides: Slide[], cur: number, go: (n: number) => void, next: HTMLElement): void {
  if (dlg.open) return;
  const list = dlg.querySelector<HTMLElement>('ol')!;
  if (!list.children.length) {
    build(list, slides, (n) => {
      dlg.close();
      go(n);
      next.focus(); // so Space and Enter carry on from the chosen slide
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      const all = [...list.querySelectorAll('button')];
      const at = all.indexOf(document.activeElement as HTMLButtonElement);
      const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      all[(to + all.length) % all.length].focus();
    });
  }
  list.querySelectorAll('button').forEach((b, k) => {
    if (k === cur) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  });
  dlg.showModal();
  const now = list.querySelector<HTMLElement>('[aria-current]')!;
  now.focus({ preventScroll: true });
  now.scrollIntoView({ block: 'center' });
}
