// Mounts the painted walk on `/`. The page server-renders all the words and passes the stops as
// JSON; this owns the canvas, the loop, input, and going in and out of doors.
import { createPainter } from './draw.ts';
import { createAnnouncer, createCaptions, createHint, createMap, type Phrases } from './hud.ts';
import { createPictures } from './pictures.ts';
import { clamp, groundAt, standAt, START, type Stop } from './places.ts';
import { begin, comeOut, createWalker, goIn, jump, standHim, step, type Screen } from './walker.ts';

export interface WalkData { stops: Stop[]; say: Phrases }

/** Longest frame step; avoids a leap after a stall. */
const MAX_DT = 0.04;
/** Farther than this, the map takes him there with a dissolve rather than on foot. */
const FAR_AWAY = 1300;
/** sessionStorage: the door he left through, and that the next page opens in its lamplight. */
const LEFT_BY = 'walk:at';
const LAMP = 'walk:lamp';

const store = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* storage off */ } };
const take = (k: string): string | null => {
  try { const v = sessionStorage.getItem(k); sessionStorage.removeItem(k); return v; } catch { return null; }
};
const isControl = (t: EventTarget | null) => t instanceof Element && !!t.closest('a, button');

export function mountWalk(root: HTMLElement): void {
  const el = <T extends HTMLElement>(sel: string): T => {
    const e = root.querySelector<T>(sel);
    if (!e) throw new Error(`The walk: missing ${sel}`);
    return e;
  };
  const cv = el<HTMLCanvasElement>('canvas');
  const ctx = cv.getContext('2d', { alpha: false });
  if (!ctx) return; // the words, the stop list and the Quick menu remain
  const { stops, say } = JSON.parse(el('[data-walk-data]').textContent ?? '{}') as WalkData;
  const doors = stops.filter((s) => s.type === 'door');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;

  const w = createWalker(still);
  const pics = createPictures(ctx);
  const painter = createPainter(ctx, pics, w);
  const captions = createCaptions(root, stops);
  const announcer = createAnnouncer(el('[data-say]'), stops, say, touch);
  const hint = createHint(el('[data-hint]'));
  const menu = el<HTMLDialogElement>('[data-menu]');
  const glow = el('[data-glow]');
  const veil = el('[data-veil]');

  let s!: Screen;
  let dpr = 1;
  const size = () => {
    const W = innerWidth;
    const H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    const U = Math.max(H / 1080, W / 2000, 0.5);
    const wide = W > H;
    s = { W, H, U, view: W / U, wide, cam0: START - ((wide ? 0.7 : 0.64) * W) / U };
    if (!w.on) w.cam = s.cam0;
    captions.measure();
  };
  size();
  addEventListener('resize', size);

  // --- going places ---
  const start = () => {
    if (w.on) return;
    if (still) { void dissolve(standAt(stops[1])); return; }
    root.classList.add('on');
    begin(w, s, stops[1].x);
    cv.focus({ preventScroll: true });
    hint.show();
  };
  const leave = (d: Stop) => { store(LEFT_BY, d.id); store(LAMP, '1'); location.assign(`/work/${d.slug}/`); };
  const enter = (d: Stop) => {
    hint.hide();
    if (still) leave(d);
    else goIn(w, d.id, standAt(d));
  };

  /** Dissolves to somewhere far off (and, with reduced motion, to every stop), waiting for its pictures. */
  let travelling = false;
  const fade = (to: number, ms: number) => new Promise<void>((ok) => {
    const from = Number(veil.style.opacity) || 0;
    const t0 = performance.now();
    const tick = () => {
      const k = clamp((performance.now() - t0) / ms);
      veil.style.opacity = String(from + (to - from) * k * k * (3 - 2 * k));
      if (k < 1) requestAnimationFrame(tick); else ok();
    };
    tick();
  });
  const dissolve = async (x: number) => {
    if (travelling || w.enter) return;
    travelling = true;
    w.goal = w.then = null;
    w.wheel = 0;
    try {
      await fade(1, 420);
      await pics.arrive(x);
      root.classList.add('on');
      standHim(w, s, x);
      w.back = 0;
    } catch { /* the pictures didn't arrive: he stays where he was */ }
    await fade(0, 620);
    travelling = false;
  };
  const travel = (x: number) => {
    hint.hide();
    cv.focus({ preventScroll: true });
    if (still || Math.abs(x - w.x) > FAR_AWAY || !w.on) void dissolve(x);
    else { w.then = null; w.goal = x; }
  };
  /** Reduced motion: from stop to stop, with no scrolling in between. */
  const hop = (dir: number) => {
    const ahead = stops.map(standAt).filter((x) => (x - w.x) * dir > 40).sort((a, b) => (a - b) * dir)[0];
    if (ahead !== undefined && !(ahead === START && dir < 0)) void dissolve(ahead);
  };

  // --- keyboard ---
  const busy = () => menu.open || travelling || !!w.enter;
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab') root.classList.add('kbd');
    if (e.key === 'Tab' || e.metaKey) w.keys.Shift = false; // Shift was for something else
    if (e.metaKey || e.ctrlKey || e.altKey || busy()) return;
    if (isControl(e.target) && (e.key === 'Enter' || e.key === ' ')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const dir = k === 'ArrowRight' || k === 'd' ? 1 : k === 'ArrowLeft' || k === 'a' ? -1 : 0;
    if (dir || k === 'ArrowDown' || k === ' ') {
      e.preventDefault();
      if (still && !e.repeat && dir) { hop(dir); return; }
      if (!w.on) start();
    }
    if ((k === 'ArrowUp' || k === 'Enter' || k === 'w') && w.on) {
      const d = captions.door();
      if (d) { e.preventDefault(); enter(d); }
    }
    if (k === ' ' && !e.repeat) jump(w);
    if (!still) w.keys[k] = true;
  });
  addEventListener('keyup', (e) => { w.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  addEventListener('blur', () => { w.keys = {}; });

  // --- mouse, trackpad and touch ---
  let hopped = 0;
  root.addEventListener('wheel', (e) => { // anywhere, the words too
    if (menu.open) return;
    e.preventDefault();
    if (busy()) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (still) {
      if (Math.abs(d) > 8 && e.timeStamp - hopped > 900) hop(Math.sign(d));
      hopped = e.timeStamp;
    } else if (!w.on) { if (d > 8) start(); }
    else { w.wheel = clamp(w.wheel + d * 1.4, -800, 800); w.goal = w.then = null; }
  }, { passive: false });

  const worldX = (e: { clientX: number }) => e.clientX / s.U + w.cam;
  /** Is this on him? A click or a tap there makes him jump, as Space does. */
  const onHim = (e: PointerEvent) => {
    const up = groundAt(w.x) - (e.clientY - (s.H - 1080 * s.U)) / s.U;
    return Math.abs(worldX(e) - w.x) < 45 && up > -20 && up < 170;
  };
  /** How long a finger rests before he heads toward it; let go sooner and it was a tap. */
  const HOLD = 280;
  /** A finger that moves this far (px) before then is swiping, which does nothing but bring back the hint. */
  const SLIP = 28;
  /** A tap sends him to that spot. At a doorway he stops in front of it: going in takes another tap,
   * once he is standing there (or "Step inside"), so nobody is taken inside by running past. */
  const tap = (e: PointerEvent) => {
    if (!w.on) { start(); return; }
    const d = captions.doorwayAt(e.clientX, e.clientY, w, s);
    if (d && Math.abs(w.x - standAt(d)) < 40 && Math.abs(w.v) < 60) enter(d);
    else if (still) hop(Math.sign(worldX(e) - w.x));
    else if (!d && onHim(e)) jump(w);
    else { w.then = null; w.goal = clamp(d ? standAt(d) : worldX(e), ...pics.limits(w.x)); }
  };
  let hold: { x: number; y: number; x0: number; y0: number; t0: number; walking: boolean; since: number } | null = null;
  cv.addEventListener('pointerdown', (e) => {
    root.classList.remove('kbd');
    if (busy()) return;
    const now = performance.now();
    hold = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: now, walking: false, since: now };
    if (!w.on) return;
    if (e.pointerType === 'touch') { hold.walking = !still; return; } // a tap, or a hold: we'll see
    const d = captions.doorAt(e.clientX, e.clientY, w, s);
    if (d) { hold = null; enter(d); return; }
    if (still) { hop(Math.sign(worldX(e) - w.x)); return; }
    if (onHim(e)) { hold = null; jump(w); return; }
    hold.walking = true;
    w.then = null;
    w.goal = clamp(worldX(e), ...pics.limits(w.x));
  });
  cv.addEventListener('pointermove', (e) => {
    if (hold && e.pointerType === 'touch' && performance.now() - hold.t0 < HOLD && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > SLIP) {
      hold = null;
      if (w.on) hint.show();
    }
    if (hold?.walking && e.buttons) { hold.x = e.clientX; if (e.pointerType !== 'touch') hold.since = 0; }
    pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
  });
  cv.addEventListener('pointerleave', () => { pointer = null; });
  addEventListener('pointerup', (e) => {
    if (hold && e.pointerType === 'touch' && !busy() && performance.now() - hold.t0 < HOLD) tap(e);
    hold = null;
  });
  addEventListener('pointercancel', () => { hold = null; });
  /** The mouse, tested again each frame as the painting moves under it. */
  let pointer: { x: number; y: number } | null = null;

  el('[data-start]').addEventListener('click', start);
  const map = createMap(el('[data-map]'), stops, travel);

  // --- links to case studies, and the Quick menu (a plain link to /index/ without JavaScript) ---
  root.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/work/"]');
    const d = a && doors.find((o) => a.pathname === `/work/${o.slug}/`);
    if (!d) return;
    if (a.closest('[data-stop]') && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); enter(d); }
    else store(LEFT_BY, d.id);
  });
  el('[data-open-menu]').addEventListener('click', (e) => { e.preventDefault(); w.keys = {}; menu.showModal(); });
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-close]')) menu.close(); });
  menu.addEventListener('close', () => cv.focus({ preventScroll: true }));

  // --- coming back out of a door: /#its-id, or the browser's Back button ---
  const left = take(LEFT_BY);
  const hash = location.hash.slice(1);
  const back = doors.find((d) => d.id === hash) ?? doors.find((d) => d.id === left);
  if (doors.some((d) => d.id === hash)) history.replaceState(null, '', location.pathname);
  if (back) { root.classList.add('on'); comeOut(w, s, standAt(back)); }
  addEventListener('hashchange', () => { // a door's address, opened while already here
    const d = doors.find((o) => o.id === location.hash.slice(1));
    if (d) { history.replaceState(null, '', location.pathname); travel(standAt(d)); }
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return; // the page was kept as he left it, standing in the doorway
    take(LEFT_BY);
    take(LAMP);
    if (w.enter) comeOut(w, s, w.enter.x);
  });

  pics.arrive(w.x).then(() => {
    root.classList.add('ready');
    setInterval(() => { if (!travelling) pics.stream(w.x); }, 400);
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      // held down (or dragged), he keeps going toward the finger as the painting moves by
      if (hold?.walking && now - hold.since > HOLD && !busy()) w.goal = clamp(worldX({ clientX: hold.x }), ...pics.limits(w.x));
      if (step(w, dt, s, pics.limits(w.x))) leave(doors.find((d) => d.id === w.enter!.id)!);
      const over = pointer && w.on && !busy() ? captions.doorAt(pointer.x, pointer.y, w, s) : undefined;
      if (over) painter.hover.id = over.id;
      painter.hover.over = !!over;
      cv.style.cursor = over ? 'pointer' : '';
      const light = painter.draw(s, dpr, dt);
      root.classList.toggle('day', light.day);
      root.classList.toggle('wet', light.wet);
      captions.update(w, s);
      map.update(w);
      announcer.update(w);
      const inside = w.enter?.stage === 'inside' ? w.enter : null;
      if (inside) glow.style.setProperty('--gx', `${(inside.x - w.cam) * s.U}px`);
      glow.style.opacity = String(inside ? clamp((inside.t - 0.55) / 0.85) : w.out);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, () => root.classList.add('ready')); // the paintings didn't load: the words and menus still work

  if (import.meta.env.DEV) Object.assign(window, { __walk: { w, pics, dissolve, get s() { return s; } } });
}
