// Case-study image viewer: click an image (a[data-zoom]) to see it full screen.
// ← → keys, the buttons or a swipe step through the page's images; Esc, Close,
// clicking the empty space or clicking the image closes it.

/** A horizontal swipe at least this long (px) changes image. */
const SWIPE = 50;

export function mountZoom(): void {
  const dlg = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-zoom]')];
  if (!dlg || !links.length) return;
  const $ = <T extends Element>(sel: string) => dlg.querySelector<T>(sel)!;
  const img = $<HTMLImageElement>('[data-lb-img]');
  const cap = $<HTMLElement>('[data-lb-cap]');
  const count = $<HTMLElement>('[data-lb-count]');
  const prev = $<HTMLButtonElement>('[data-lb-prev]');
  const next = $<HTMLButtonElement>('[data-lb-next]');
  let i = 0;
  let opener: HTMLElement | null = null;

  const show = (n: number) => {
    i = (n + links.length) % links.length;
    const a = links[i];
    const thumb = a.querySelector('img');
    // Show the already-loaded version at once, then swap in the full-size one.
    img.src = thumb?.currentSrc || a.href;
    img.alt = thumb?.alt ?? '';
    const full = new Image();
    full.onload = () => { if (links[i] === a) img.src = a.href; };
    full.src = a.href;
    cap.textContent = a.dataset.caption || '';
    cap.hidden = !cap.textContent;
    count.textContent = links.length > 1 ? `${i + 1} / ${links.length}` : '';
  };
  prev.hidden = next.hidden = links.length < 2;

  links.forEach((a, n) => a.addEventListener('click', (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc.
    e.preventDefault();
    opener = a;
    show(n);
    dlg.showModal();
  }));
  prev.addEventListener('click', () => show(i - 1));
  next.addEventListener('click', () => show(i + 1));
  $<HTMLButtonElement>('[data-lb-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === 'ArrowRight') show(i + 1);
  });

  // Swipe to change image; a tap on the image or the empty space closes.
  let x0 = 0;
  let swiped = false;
  dlg.addEventListener('pointerdown', (e) => { x0 = e.clientX; swiped = false; });
  dlg.addEventListener('pointerup', (e) => {
    const dx = e.clientX - x0;
    if (links.length > 1 && Math.abs(dx) > SWIPE) { swiped = true; show(i + (dx < 0 ? 1 : -1)); }
  });
  dlg.addEventListener('click', (e) => {
    if (!swiped && (e.target === dlg || e.target === img)) dlg.close();
  });
  dlg.addEventListener('close', () => opener?.focus());
}
