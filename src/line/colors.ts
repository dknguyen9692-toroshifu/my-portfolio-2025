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

export function watchPalette(
  probes: { ink: HTMLElement; mute: HTMLElement; bg: HTMLElement; accText: HTMLElement; acc?: HTMLElement | null },
  onChange?: () => void,
) {
  const palette: Palette = { ink: '#1e2427', mute: '#5e6466', bg: '#ecebe6', acc: ACCENT, accText: '#9c4a2e' };
  const read = () => {
    palette.ink = getComputedStyle(probes.ink).color;
    palette.mute = getComputedStyle(probes.mute).color;
    palette.bg = getComputedStyle(probes.bg).color;
    palette.accText = getComputedStyle(probes.accText).color;
    if (probes.acc) palette.acc = getComputedStyle(probes.acc).color;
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
