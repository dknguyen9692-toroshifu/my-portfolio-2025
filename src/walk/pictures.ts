// The paintings, in public/walk/. They come and go in sets as he walks: what's coming up is fetched
// ahead of time, and what's far behind is let go, so a phone never holds the whole day at once.
import { clamp, END, START } from './places.ts';

/** The colour the night lays over a picture (multiplied). */
export const NIGHT = [104, 112, 176] as const;

interface PictureSet {
  names: string[];
  /** Which also need a copy as they look at night. */
  night: string[];
  /** Held while he is in here. */
  keep: [number, number];
  /** Could be on screen while he is in here. */
  see: [number, number];
}
const SETS: PictureSet[] = [
  { names: ['sky', 'clouds', 'm1', 'm2', 'm3', 'hill'], night: ['hill'], keep: [-1e9, 9700], see: [-1e9, 8150] },
  { names: ['ground', 'lamps', 'tuft'], night: ['ground', 'tuft'], keep: [-1e9, 6500], see: [-1e9, 5245] },
  { names: ['city', 'milky', 'citylights', 'ground2', 'lamps2', 'tuft2'], night: ['ground2', 'tuft2'], keep: [-1e9, 10100], see: [3140, 8750] },
  { names: ['rose', 'gold', 'cumulus', 'isles0', 'water', 'isles1', 'isles2', 'tux', 'ground3', 'tuft3'], night: ['ground3', 'tuft3', 'tux'], keep: [4600, 14600], see: [6540, 13280] },
  { names: ['grey', 'skyline', 'lake', 'firs1', 'firs2', 'wet', 'ground4', 'tuft4'], night: [], keep: [8800, 18900], see: [10720, 18130] },
  { names: ['morn', 'mts', 'ter1', 'ter2', 'viet', 'ground5', 'tuft5', 'paper'], night: ['viet', 'ground5'], keep: [13600, 1e9], see: [15560, 1e9] },
];
/** Needed all the way. */
const ALWAYS = ['people', 'front', 'extras'];

export type Picture = ImageBitmap | HTMLImageElement;

export interface Pictures {
  art: Record<string, Picture | undefined>;
  night: Record<string, HTMLCanvasElement | undefined>;
  /** Everything that could be on screen with him at x. */
  arrive(x: number): Promise<void>;
  /** How far he can go from x with the pictures that are here. */
  limits(x: number): [number, number];
  /** Call now and then as he walks: fetches one set ahead, drops what's far behind. */
  stream(x: number): void;
}

const load = async (name: string): Promise<Picture> => {
  const i = new Image();
  i.src = `/walk/${name}.webp`;
  await i.decode();
  return 'createImageBitmap' in window ? createImageBitmap(i) : i;
};

/** A copy of a picture as it looks at night, so people can stand in front of the lamplight. */
function atNight(name: string, b: Picture): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b.width; c.height = b.height;
  const g = c.getContext('2d')!;
  g.drawImage(b, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = `rgb(${NIGHT})`;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(b, 0, 0);
  if (name === 'ground5') { // its rain shade comes on gradually along the path, so no edge shows
    const m = g.createLinearGradient(120, 0, 540, 0);
    m.addColorStop(0, 'rgba(0,0,0,0)');
    m.addColorStop(1, '#000');
    g.fillStyle = m;
    g.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

export function createPictures(ctx: CanvasRenderingContext2D): Pictures {
  const art: Pictures['art'] = {};
  const night: Pictures['night'] = {};
  const sets = SETS.map((s) => ({ ...s, ready: false, busy: null as Promise<void> | null }));
  type Held = (typeof sets)[number];

  /** Hands a big picture to the graphics chip ahead of time, one a frame, so nothing stutters when it first shows. */
  const warm = (b: Picture | HTMLCanvasElement) => new Promise<void>((ok) => setTimeout(() => requestAnimationFrame(() => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.01;
    ctx.drawImage(b, 0, 0, 2, 2);
    ctx.restore();
    ok();
  }), 140));

  let always: Promise<unknown> | null = null;
  const basics = () => always ??= Promise.all(ALWAYS.map(async (n) => { night[n] = atNight(n, art[n] = await load(n)); }));

  function fill(s: Held, quick: boolean): Promise<void> {
    if (s.ready) return Promise.resolve();
    return s.busy ??= (async () => {
      try {
        const one = async (n: string) => {
          const b = art[n] ??= await load(n);
          if (s.night.includes(n)) night[n] = atNight(n, b);
          if (!quick) { await warm(b); const dark = night[n]; if (dark) await warm(dark); }
        };
        if (quick) await Promise.all(s.names.map(one));
        else for (const n of s.names) await one(n);
        s.ready = true;
      } finally { s.busy = null; }
    })();
  }
  function drop(s: Held): void {
    s.ready = false;
    for (const n of s.names) {
      const b = art[n];
      if (b && 'close' in b) b.close();
      delete art[n];
      const c = night[n];
      if (c) { c.width = c.height = 0; delete night[n]; }
    }
  }
  const away = (s: Held, x: number) => Math.min(Math.abs(s.see[0] - x), Math.abs(s.see[1] - x));
  const letGo = (x: number) => { for (const s of sets) if (s.ready && (x < s.keep[0] - 900 || x > s.keep[1] + 500)) drop(s); };

  return {
    art, night,
    async arrive(x) {
      letGo(x);
      await Promise.all([basics(), ...sets.filter((s) => x >= s.see[0] && x <= s.see[1]).map((s) => fill(s, true))]);
    },
    limits(x) {
      let a = START - 330;
      let b = END;
      for (const s of sets) if (!s.ready) {
        if (s.see[0] >= x) b = Math.min(b, s.see[0]);
        if (s.see[1] <= x) a = Math.max(a, s.see[1]);
      }
      return [a, clamp(b, a, END)];
    },
    stream(x) {
      if (sets.some((s) => s.busy)) return;
      letGo(x);
      const next = sets.filter((s) => !s.ready && x > s.keep[0] && x < s.keep[1]).sort((a, b) => away(a, x) - away(b, x))[0];
      if (next) fill(next, false).catch(() => { /* offline for a moment: tried again on the next call */ });
    },
  };
}
