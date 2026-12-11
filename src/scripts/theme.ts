// Light/dark switch. The choice is kept in localStorage and set as data-theme on <html>
// (base.css maps it to color-scheme, so every light-dark() token follows). With no stored
// choice the site follows the system. The stored choice is applied before first paint by
// the inline script in Base.astro, so pages never flash the wrong theme.

export const THEME_KEY = 'theme';
type Theme = 'light' | 'dark';

const root = document.documentElement;
const system = (): Theme => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const current = (): Theme => (root.dataset.theme === 'light' || root.dataset.theme === 'dark' ? root.dataset.theme : system());

function label(btn: HTMLButtonElement): void {
  btn.setAttribute('aria-label', current() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

export function mountThemeSwitch(): void {
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-theme-switch]')) {
    label(btn);
    btn.addEventListener('click', () => {
      const next: Theme = current() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch { /* private mode: still switches for this page */ }
      document.querySelectorAll<HTMLButtonElement>('[data-theme-switch]').forEach(label);
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => label(btn));
  }
}
