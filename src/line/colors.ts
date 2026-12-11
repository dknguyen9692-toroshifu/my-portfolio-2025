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

export const ACCENT = '#ff5a1f';

export function watchPalette(
  probes: { ink: HTMLElement; mute: HTMLElement; bg: HTMLElement; accText: HTMLElement },
  onChange?: () => void,
) {
  const palette: Palette = { ink: '#151515', mute: '#71716d', bg: '#f6f6f4', acc: ACCENT, accText: '#c64618' };
  const read = () => {
    palette.ink = getComputedStyle(probes.ink).color;
    palette.mute = getComputedStyle(probes.mute).color;
    palette.bg = getComputedStyle(probes.bg).color;
    palette.accText = getComputedStyle(probes.accText).color;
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
