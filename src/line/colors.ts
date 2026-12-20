// Canvas can't use CSS light-dark(), so read the resolved colours from hidden probe
// elements styled with the theme variables. Re-read whenever the theme can change.
export interface Palette {
  ink: string;
  mute: string;
  bg: string;
  acc: string;
  /** Orange for text: darker in light mode for contrast. */
  accText: string;
}

export const ACCENT = '#b85c3c';

/** A computed colour as rgb(): colours mixed in CSS (the era's paper) come back as
 *  color(srgb r g b) with 0–1 channels, which the canvas code doesn't parse. */
function rgbOf(c: string): string {
  const m = /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(c);
  if (!m) return c;
  const ch = (v: string) => Math.round(Math.min(1, Math.max(0, +v)) * 255);
  return `rgb(${ch(m[1])}, ${ch(m[2])}, ${ch(m[3])})`;
}
const colorOf = (el: HTMLElement) => rgbOf(getComputedStyle(el).color);

export function watchPalette(
  probes: { ink: HTMLElement; mute: HTMLElement; bg: HTMLElement; accText: HTMLElement; acc?: HTMLElement | null },
  onChange?: () => void,
) {
  const palette: Palette = { ink: '#1e2427', mute: '#5e6466', bg: '#ecebe6', acc: ACCENT, accText: '#9c4a2e' };
  const read = () => {
    palette.ink = colorOf(probes.ink);
    palette.mute = colorOf(probes.mute);
    palette.bg = colorOf(probes.bg);
    palette.accText = colorOf(probes.accText);
    if (probes.acc) palette.acc = colorOf(probes.acc);
    onChange?.();
  };
  read();
  const ac = new AbortController();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', read, { signal: ac.signal });
  // A data-theme / class toggle on <html> also changes the variables.
  const mo = new MutationObserver(read);
  mo.observe(document.documentElement, { attributes: true });
  return { palette, read, stop: () => { ac.abort(); mo.disconnect(); } };
}
