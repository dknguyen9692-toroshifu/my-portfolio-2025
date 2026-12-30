// Draws one frame of the walk: the painted strips at their own pace, the light (the day runs
// backwards, from dawn into the night before, back through its evening and a rainy afternoon to a
// bright morning), and everyone on the path. Drawing only: movement is in walker.ts.
import people from './data/people.json' with { type: 'json' };
import tux from './data/tux.json' with { type: 'json' };
import wet from './data/wet.json' with { type: 'json' };
import viet from './data/viet.json' with { type: 'json' };
import extras from './data/extras.json' with { type: 'json' };
import { AT, clamp, END, groundAt, lerp, soft, STREET } from './places.ts';
import { NIGHT, type Picture, type Pictures } from './pictures.ts';
import { PACE, RUNS, TALL, type Screen, type Walker } from './walker.ts';

type Sheet = 'people' | 'tux' | 'wet' | 'viet' | 'extras';
/** Each figure's place on its sheet: x, y, width, height, and its offset from the feet. */
const ATLAS = { people: people.at, tux, wet, viet, extras } as unknown as Record<Sheet, Record<string, number[]>>;
const S = TALL / people.tall;

/** The far strips: name, top, pace against the path (1), and where it begins. */
type Strip = [name: string, y: number, pace: number, at?: number];
const DAWN: Strip[] = [['sky', 0, 0.02], ['clouds', 0, 0.035], ['m1', 470, 0.06], ['m2', 560, 0.12], ['m3', 640, 0.2], ['city', 760, 0.2, 1350]];
const SOUND: Strip[] = [['cumulus', 120, 0.035], ['isles0', 500, 0.05], ['water', 768, 0.03], ['isles1', 640, 0.1], ['isles2', 700, 0.2]];
const LAKE: Strip[] = [['skyline', 500, 0.07], ['lake', 798, 0.04], ['firs1', 640, 0.14], ['firs2', 470, 0.28]];
const VALE: Strip[] = [['sg0', 380, 0.05], ['sg1', 560, 0.12], ['sg2', 560, 0.24]];
/** Where each stretch of path begins. */
const PATHS: [n: string, x: number][] = [['', 0], ['2', 4300], ['3', 7700], ['4', 11900], ['5', 16750]];
/** Picture px to a stage unit: the far strips, and the path. */
const FAR = 1.25;
const NEAR = 1.5;

/** The same "random" number every time for i. */
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const STARS = Array.from({ length: 150 }, (_, i) => [rnd(i), rnd(i + 400) ** 1.5 * 500, 0.7 + rnd(i + 800) * 1.5, rnd(i + 90) * 6.28]);

/** Petals and leaves drifting down from the trees he passes. */
interface Fall { n: number; from: number; to: number; x(i: number): number; wide: number; y: number; deep: number; drop: number; drift: number; speed: number; sway: number; size: number; seed: number; colours: string[]; dim: number }

/** What the page around the canvas needs to know about the light. */
export interface Light { day: boolean; wet: boolean }

export function createPainter(ctx: CanvasRenderingContext2D, pics: Pictures, w: Walker) {
  const { art, night } = pics;
  const { still } = w;
  let s: Screen;
  let cam = 0;
  let view = 0;
  /** When he reached the bride, and when the plane last set off. */
  let toss: number | null = null;
  let fly: number | null = null;
  /** The lamp of the door under the mouse, turned up a little. */
  const hover = { id: '', over: false, on: 0 };

  const seen = (x: number, by = 400) => Math.abs(x - cam - view / 2) < view / 2 + by;
  const feet = (x: number) => groundAt(x) + 17;

  /** One strip of a painting: only the part on screen. */
  function strip(b: Picture | HTMLCanvasElement | undefined, q: number, x: number, y: number): void {
    if (!b) return;
    const from = Math.max(0, x);
    const off = from - x;
    const wide = Math.min(view, b.width / q - x) - off;
    if (wide > 0) ctx.drawImage(b, from * q, 0, wide * q, b.height, off, y, wide, b.height / q);
  }
  function person(name: string, x: number, y: number, o: { size?: number; flip?: number; tall?: number; dark?: number; alpha?: number; sheet?: Sheet; lean?: number } = {}): void {
    const { size = 1, lean = 0, flip = 1, tall = 1, dark = 0, alpha = 1, sheet = 'people' } = o;
    const b = art[sheet];
    const f = ATLAS[sheet][name];
    if (!b || !f || alpha <= 0) return;
    const [sx, sy, fw, fh, ox, oy] = f;
    ctx.save();
    ctx.translate(x - cam, y);
    if (lean) ctx.rotate(lean);
    ctx.scale(S * size * flip, S * size * tall);
    ctx.globalAlpha = alpha;
    ctx.drawImage(b, sx, sy, fw, fh, ox, oy, fw, fh);
    const n = night[sheet];
    if (dark > 0 && n) { ctx.globalAlpha = alpha * dark; ctx.drawImage(n, sx, sy, fw, fh, ox, oy, fw, fh); }
    ctx.restore();
  }
  function shade(x: number, y: number, wide: number, a: number): void {
    ctx.save();
    ctx.translate(x - cam, y);
    ctx.scale(wide, 5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(24,28,48,${a})`);
    g.addColorStop(1, 'rgba(24,28,48,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  /** A soft round light, fading through the given stops. */
  function glow(x: number, y: number, r: number, stops: [number, string][]): void {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const lamp = (x: number, y: number, r: number, a: number) =>
    glow(x - cam, y, r, [[0, `rgba(255,190,105,${a})`], [0.45, `rgba(240,160,90,${a * 0.38})`], [1, 'rgba(240,160,90,0)']]);
  const wash = (colour: string) => { ctx.fillStyle = colour; ctx.fillRect(-10, -600, view + 20, 1700); };
  /** Runs `f` with the canvas in another blending mode. */
  function blend(mode: GlobalCompositeOperation, f: () => void): void {
    ctx.globalCompositeOperation = mode;
    f();
    ctx.globalCompositeOperation = 'source-over';
  }

  function twinkle(bright: number, fade: (y: number) => number): void {
    ctx.fillStyle = '#F4EFE6';
    for (const [sx, sy, r, a] of STARS) {
      const b = bright * fade(sy) * (still ? 0.8 : 0.62 + 0.38 * Math.sin(w.t * 0.9 + a));
      if (b < 0.03) continue;
      ctx.globalAlpha = b;
      ctx.beginPath();
      ctx.arc(sx * view, sy, r * 0.9, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Dawn on the ridge, and the valley that opens as the night deepens (n: how dark, d: how deep). */
  function dawn(n: number, d: number, rest: () => void): void {
    const { t } = w;
    const X = (p: number) => 1200 - (s.wide ? 0.6 : 0.45) * view + p * (cam - s.cam0);
    for (const [name, y, p, at = 0] of DAWN) {
      const b = art[name];
      if (!b) continue;
      ctx.globalAlpha = name === 'clouds' ? 1 - 0.75 * d : name === 'city' ? d : 1;
      if (ctx.globalAlpha > 0.01) strip(b, FAR, X(p) - at + (name === 'clouds' ? 18 * Math.sin(t / 19) : 0), y);
      ctx.globalAlpha = 1;
      if (name === 'sky') {
        const over = s.H / s.U - 1080; // a tall phone sees above the painting: carry its top edge on up
        if (over > 0) ctx.drawImage(b, 0, 0, 40, 4, 0, -over, view, over + 2);
        if (d > 0) {
          const g = ctx.createLinearGradient(0, 0, 0, 810);
          g.addColorStop(0, '#2b3f70');
          g.addColorStop(1, '#a3a9cd');
          ctx.globalAlpha = d;
          ctx.fillStyle = g;
          ctx.fillRect(-10, -600, view + 20, 1500);
          ctx.globalAlpha = 1;
        }
      }
      if (name === 'clouds') twinkle(0.18 * (1 - n) + 0.05, (sy) => clamp(1.15 - sy / 330));
    }
    if (n <= 0) return;
    blend('multiply', () => wash(`rgb(${NIGHT.map((c, i) => Math.round(lerp(255, c, n) * lerp(1, [0.62, 0.76, 0.9][i], d)))})`));
    if (d > 0 && art.citylights) blend('screen', () => {
      ctx.globalAlpha = d;
      strip(art.milky, FAR, X(0.02), 0);
      ctx.save();
      ctx.translate(2500 - X(0.2), 838);
      ctx.scale(900, 130);
      glow(0, 0, 1, [[0, 'rgba(214,140,96,.34)'], [0.5, 'rgba(170,110,110,.13)'], [1, 'rgba(120,90,130,0)']]);
      ctx.restore();
      strip(art.citylights, FAR, X(0.2) - 1350, 760);
      if (!still) {
        ctx.fillStyle = '#ffd9a0';
        for (let i = 0; i < 46; i++) {
          const k = Math.max(0, Math.sin(t * (0.6 + rnd(i + 7)) + i * 2.4));
          if (k < 0.55) continue;
          ctx.globalAlpha = d * (k - 0.55) * 1.7;
          ctx.beginPath();
          ctx.arc(2000 + rnd(i + 300) * 1400 - X(0.2), 818 + rnd(i + 500) * 28, 1.5, 0, 7);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    });
    rest();
  }

  /** Evening on the sound: sky, sun, cloud, islands and water, over whatever was there as e goes
   * from 0 to 1. h: from last light (0) to golden hour (1); the sun comes up out of the sea. */
  function evening(e: number, h: number): void {
    const { t } = w;
    const X = (p: number) => 1400 - (s.wide ? 0.6 : 0.45) * view + p * (cam - 7000);
    const sx = 1400 - X(0.02);
    const sy = 806 - 230 * clamp((w.x - 8150) / 3300);
    ctx.globalAlpha = e;
    if (h < 1) strip(art.rose, FAR, X(0.02), 0);
    if (h > 0) { ctx.globalAlpha = e * h; strip(art.gold, FAR, X(0.02), 0); }
    const shine = (a: number) => blend('screen', () => {
      ctx.globalAlpha = e * a;
      for (const [r, k] of [[300, 0.55], [720, 0.35]]) glow(sx, sy, r, [[0, `rgba(255,189,107,${k})`], [0.4, `rgba(255,180,100,${k * 0.45})`], [1, 'rgba(255,170,90,0)']]);
    });
    shine(1);
    ctx.globalAlpha = e;
    ctx.fillStyle = '#fff0c4';
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, 0, view + 20, 773);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(sx, sy, 37, 0, 7);
    ctx.fill();
    ctx.restore();
    for (const [name, y, p] of SOUND) {
      ctx.globalAlpha = e;
      strip(art[name], FAR, X(p) + (name === 'cumulus' && !still ? 14 * Math.sin(t / 23) : 0), y);
      if (name === 'water' && !still) blend('screen', () => {
        ctx.fillStyle = '#ffe3a6';
        for (let i = 0; i < 70; i++) {
          const k = Math.sin(t * (0.7 + rnd(i + 11)) + i * 2.7);
          if (k < 0.2) continue;
          const q = rnd(i + 900) ** 1.4;
          const wide = 8 + 30 * q;
          ctx.globalAlpha = e * (k - 0.2) * 0.75;
          ctx.fillRect(sx + (rnd(i + 950) - 0.5) * (80 + 250 * q) * (0.6 + rnd(i + 980)) - wide / 2, 778 + q * 150, wide, 1.2 + 1.3 * q);
        }
      });
    }
    if (h < 1) blend('multiply', () => { ctx.globalAlpha = e * (1 - h); wash('rgb(176,158,196)'); });
    shine(0.45);
    ctx.globalAlpha = 1;
  }

  /** The grey afternoon: low cloud, the city over the lake, firs in the mist, and the plane that brought him. */
  function rainy(a: number): void {
    const X = (p: number) => 1400 - (s.wide ? 0.6 : 0.45) * view + p * (cam - 11200);
    ctx.globalAlpha = a;
    strip(art.grey, FAR, X(0.02), 0);
    for (const [name, y, p] of LAKE) {
      ctx.globalAlpha = a;
      strip(art[name], FAR, X(p), y);
      if (name !== 'skyline') continue;
      const near = Math.abs(w.x - AT.SEATTLE);
      if (near < 1000) fly ??= w.t;
      const k = fly === null ? -1 : still ? 0.42 : (w.t - fly) / 14;
      if (k > 1 && near > 1100) fly = null;
      if (k >= 0 && k < 1) person('plane', cam + view * (1.08 - 1.22 * k), 110 + 230 * k, { size: 0.85, alpha: a * 0.92 * soft(k * 9) * soft((1 - k) * 7), sheet: 'wet' });
    }
    ctx.globalAlpha = 1;
  }

  /** Morning over Saigon, with egrets crossing now and then. */
  function morning(a: number): void {
    const { t } = w;
    const X = (p: number) => 1400 - (s.wide ? 0.6 : 0.45) * view + p * (cam - 16400);
    ctx.globalAlpha = a;
    strip(art.morn, FAR, X(0.02), 0);
    blend('screen', () => { for (const [r, k] of [[260, 0.5], [620, 0.3]]) glow(1760 - X(0.02), 560, r, [[0, `rgba(255,226,160,${k})`], [1, 'rgba(255,220,150,0)']]); });
    for (const [name, y, p] of VALE) strip(art[name], FAR, X(p), y);
    for (let i = 0; i < 6; i++) {
      const k = still ? 0.3 + 0.07 * i : (t / 34 + 0.045 * i + 0.03 * rnd(i + 3)) % 1;
      const flap = still || Math.sin(t * 1.1 + i * 1.7) > 0.1 ? 1 : [0, 1, 2, 1][Math.floor(t * 7 + i * 2) % 4];
      person(`eg${flap}`, cam + view * (1.12 - 1.24 * k), 400 + 34 * rnd(i + 21) + 70 * Math.sin(k * 3 + i * 0.2) - 60 * k, { size: 0.36, alpha: a * 0.95, sheet: 'viet' });
    }
    ctx.globalAlpha = 1;
  }

  function smoke(n: number): void {
    if (still || !seen(AT.HOME)) return;
    const top = groundAt(AT.HOME) - 383;
    const c = [222, 208, 218].map((v, j) => Math.round(lerp(v, (v * NIGHT[j]) / 170, n)));
    for (let i = 0; i < 9; i++) {
      const k = (w.t * 0.07 + i / 9) % 1;
      ctx.globalAlpha = 0.8 * Math.sin(k * Math.PI);
      glow(AT.HOME + 115 + 34 * k + 14 * Math.sin(k * 5 + i) - cam, top - 150 * k, 14 + 40 * k, [[0, `rgba(${c},.55)`], [1, `rgba(${c},0)`]]);
    }
    ctx.globalAlpha = 1;
  }

  /** Amber light always means "you can go in here" (and home). n: how dark it is. */
  function lamps(n: number): void {
    const flicker = still ? 1 : 1 + 0.03 * Math.sin(w.t * 3.1) + 0.02 * Math.sin(w.t * 7.7);
    const at = (id: string, X: number, list: [dx: number, up: number, r: number, a: number][]) => {
      if (!seen(X)) return;
      const y = groundAt(X);
      const more = flicker * (hover.id === id ? 1 + 0.45 * soft(hover.on) : 1);
      for (const [dx, up, r, a] of list) lamp(X + dx, y - up, r, a * more);
    };
    at('microsoft-ai', AT.STUDIO, [[-118, 116, 210, 0.17 + 0.24 * n], [3, 84, 190, 0.2 + 0.26 * n]]);
    at('family', AT.HOME, [[-118, 82, 170, 0.13 + 0.3 * n], [116, 82, 170, 0.13 + 0.3 * n], [50, 119, 120, 0.16 + 0.34 * n]]);
    if (art.ground2) {
      at('tiktok', AT.COUNTER, [[-75, 112, 260, 0.36], [105, 80, 170, 0.34], [-86, 283, 170, 0.34], [-240, 179, 95, 0.5], [202, 177, 95, 0.5]]);
      at('domino', AT.OBSERVATORY, [[0, 80, 200, 0.4], [58, 262, 190, 0.3], [-100, 97, 90, 0.34], [100, 97, 90, 0.34]]);
    }
    if (art.ground3) at('salesforce', AT.CABIN, [[0, 222, 270, 0.2], [0, 70, 170, 0.26]]);
  }

  function fireflies(d: number): void {
    if (still || d < 0.2 || cam + view < 5300 || cam > 6300) return;
    for (let i = 0; i < 22; i++) {
      const k = Math.max(0, Math.sin(w.t * (0.5 + rnd(i)) + i * 1.9));
      if (k < 0.1) continue;
      const x = 5380 + rnd(i + 70) * 900 + 40 * Math.sin(w.t * 0.23 + i);
      const y = groundAt(x) - 10 - rnd(i + 40) * 105 + 14 * Math.sin(w.t * 0.5 + i * 3);
      glow(x - cam, y, 9, [[0, `rgba(226,240,170,${0.85 * k * d})`], [0.25, `rgba(200,225,140,${0.32 * k * d})`], [1, 'rgba(200,225,140,0)']]);
    }
  }

  /** His partner and the baby. She blows him a kiss when he comes near, and waves in between; a heart
   * floats from her hand to him. One kiss every KISS.EVERY s, always toward the side he is on. */
  const KISS = { NEAR: 430, EVERY: 5, LIPS: 0.2, OFF: 0.95, BLOW: 1.1, DONE: 2.2, FLY: 1.9, RISE: 0.8 };
  const kisses = new Map<number, { t0: number; dir: number; turn: number; at: number; from: number; fly: number }>();
  function family(x: number, dark: number): void {
    const { t } = w;
    const d = w.x - x;
    const wave = Math.abs(d) < 330;
    shade(x, feet(x), 34, 0.34);
    let k = kisses.get(x);
    // the faster he comes, the sooner she starts, so it reaches him before he has gone by
    const near = Math.abs(d) < KISS.NEAR + Math.max(0, -Math.sign(d) * w.v - PACE.WALK) && w.on;
    if (near) {
      if (!k) kisses.set(x, k = { t0: t, dir: 1, turn: 1, at: t, from: 0, fly: KISS.FLY });
      else if (t - k.t0 > KISS.EVERY && Math.abs(d) > 90) k.t0 = t; // beside her, the one kiss is enough
    } else if (k && t - k.t0 > KISS.EVERY && k.turn === 1) { kisses.delete(x); k = undefined; }
    if (k) {
      // her free arm is on the left of the picture: when he's on her right she moves the baby to her
      // other arm, by way of both ('pt'), and the picture is turned round
      if (!near) k.dir = 1;
      else if (Math.abs(d) > 24) k.dir = d < 0 ? 1 : -1;
      k.turn = still ? k.dir : k.turn + clamp(k.dir - k.turn, -(t - k.at) * 5, (t - k.at) * 5);
      const over = Math.abs(k.turn);
      k.at = t;
      const c = still ? KISS.BLOW + 0.5 * KISS.FLY : t - k.t0;
      const pose = c < KISS.LIPS || (c > KISS.OFF && c < KISS.BLOW) ? 'half' : c < KISS.OFF ? 'lips' : c < KISS.DONE ? 'blow' : '';
      const flip = k.turn < 0 ? -1 : 1;
      if (over < 0.8) person(over < 0.45 ? 'pt' : 'p0', x, feet(x), { size: 0.93, dark, flip });
      else if (pose) person(pose, x, feet(x), { size: 0.93, dark, flip, sheet: 'extras' });
      else person(Math.abs(d) < 90 ? `p${still ? 0 : Math.floor(t * 0.8) % 2}` : `pw${still ? 0 : Math.floor(t * 4) % 4}`, x, feet(x), { size: 0.93, dark, flip });
      if (c < KISS.BLOW || still) {
        // as long as it takes to meet him: less when he is walking toward her
        k.from = x - k.dir * 50;
        const soon = w.v * k.dir > 0 ? Math.abs(k.from - w.x) / (Math.abs(w.v) + 60) : KISS.FLY;
        k.fly = still ? KISS.FLY : clamp(soon, 0.45, KISS.FLY);
      }
      const f = (c - KISS.BLOW) / k.fly;
      const up = clamp((c - KISS.BLOW - k.fly) / KISS.RISE); // then it rises off him and is gone
      if (f > 0 && up < 1) hearts.push([lerp(k.from, w.x, soft(f)), lerp(feet(x) - 104, feet(w.x) - w.y - 150, clamp(f)) - 24 * Math.sin(clamp(f) * Math.PI) - 34 * up, f, up, dark]);
      return;
    }
    person(wave ? `pw${still ? 0 : Math.floor(w.t * 4) % 4}` : `p${still ? 0 : Math.floor(w.t * 0.8) % 2}`, x, feet(x), { size: 0.93, dark });
  }

  /** Hearts on their way to him: drawn over everyone. */
  const hearts: [x: number, y: number, f: number, up: number, dark: number][] = [];
  function kissed(): void {
    for (const [x, y, f, up, dark] of hearts) person('heart', x, y, { size: 0.7 + 0.5 * soft(f) + 0.25 * up, dark: dark * 0.45, alpha: soft(f * 5) * (1 - soft(up)), sheet: 'extras' });
    hearts.length = 0;
  }

  /** The wedding. She waits under the arch; as he reaches her he is in his tuxedo, and she throws her
   * flowers up, again and again while he stays. */
  function wedding(dark: number): void {
    const { t } = w;
    const x = AT.BRIDE;
    const y = feet(x) - 4;
    toss = w.wed ? toss ?? t : null;
    const c = toss === null ? -1 : still ? 0.7 : (t - toss - 0.15) % 5;
    const up = c >= 0.18 && c < 1.55;
    const half = (c >= 0 && c < 0.18) || (c >= 1.55 && c < 1.8);
    shade(x, feet(x), 46, 0.3);
    person(up ? 'bu' : half ? 'bm' : `b${still ? 0 : Math.floor(t * 0.8) % 2}`, x, y, { size: 0.96, dark, sheet: 'tux' });
    if (up && art.tux) {
      const k = (c - 0.18) / 1.37;
      const [sx, sy, fw, fh] = ATLAS.tux.fl;
      ctx.save();
      ctx.translate(x - cam, y - 158 - 138 * 4 * k * (1 - k));
      ctx.rotate(-0.5 + k * 6.28);
      ctx.scale(S * 0.96, S * 0.96);
      ctx.drawImage(art.tux, sx, sy, fw, fh, -fw / 2, -fh / 2, fw, fh);
      ctx.restore();
    }
  }

  /** Along the pavement in Saigon: the noodle seller and her steam, people eating, and fruit going by on a pole. */
  function pavement(dim: number): void {
    const { t } = w;
    const o = { dark: dim, sheet: 'viet' as const };
    const y = groundAt(AT.VIETNAM) + 11;
    const beat = (rate: number, i: number) => (still ? 0 : Math.floor(t * rate + i) % 2);
    const at = (name: string, x: number, flip = 1, size = 0.95, down = 0) => {
      if (!seen(x)) return;
      shade(x, y + down, 24, 0.26);
      person(name, x, y + down, { ...o, flip, size });
    };
    at(`ven${beat(1.1, 0)}`, 17524);
    at(`sel${beat(0.8, 0.4)}`, 18438, -1);
    at(`eat${beat(0.7, 0)}`, 17650, 1, 0.95, 1);
    at(`sip${beat(0.6, 0.5)}`, 17711, -1, 0.95, 1);
    at(`eat${beat(0.5, 0.3)}`, 17778, -1, 0.95, 1);
    at(`sip${beat(0.5, 0.8)}`, 18560, 1, 0.95, 1);
    at(`eat${beat(0.6, 0.1)}`, 18624, -1, 0.95, 1);
    if (!still && seen(17609)) for (let i = 0; i < 6; i++) {
      const k = (t * 0.16 + i / 6) % 1;
      ctx.globalAlpha = 0.75 * Math.sin(k * Math.PI);
      glow(17609 + 8 * Math.sin(k * 5 + i) + 10 * k - cam, y - 72 - 66 * k, 6 + 15 * k, [[0, 'rgba(255,252,242,.6)'], [1, 'rgba(255,252,242,0)']]);
    }
    ctx.globalAlpha = 1;
    // to one end of the market and back
    const wide = 440;
    const go = still ? 200 : (t * 34) % (2 * wide);
    at(`car${still ? 0 : Math.floor(t * 2.6) % 4}`, 17850 + (go < wide ? go : 2 * wide - go), go < wide ? 1 : -1, 0.95, 2);
  }

  /** The street, in two lanes, in front of everyone: motorbikes, and a turquoise electric taxi here and
   * there. They keep to the right, as they do there. `line`: who is in the lane, and how far along. */
  const LANES = [
    { down: STREET.FAR, dir: -1, speed: 112, size: 0.92, line: [['taxi', 0], ['0', 330], ['3', 500], ['2', 800], ['1', 1150], ['0', 1330], ['2', 1590]] },
    { down: STREET.NEAR, dir: 1, speed: 138, size: 1.08, line: [['taxi', 0], ['1', 310], ['2', 480], ['0', 690], ['taxi', 1010], ['3', 1310], ['1', 1610]] },
  ] as const;
  function traffic(dim: number): void {
    const long = STREET.TO - STREET.FROM;
    const t = still ? 0 : w.t;
    for (const { down, dir, speed, size, line } of LANES) {
      line.forEach(([who, along], i) => {
        const taxi = who === 'taxi';
        const k = (along + 170 + t * speed) % long;
        const x = (dir > 0 ? STREET.FROM + k : STREET.TO - k) + (taxi ? 0 : 18 * Math.sin(t * 0.4 + i * 2.1));
        if (!seen(x, taxi ? 260 : undefined)) return;
        const y = groundAt(AT.VIETNAM) + down + (taxi ? 4 : 5 * rnd(i + down));
        const ends = taxi ? 230 : 130;
        const alpha = soft((x - STREET.FROM) / ends) * soft((STREET.TO - x) / ends);
        const beat = still ? 0 : Math.floor(t * 9 + i) % 2;
        shade(x, y, (taxi ? 175 : 58) * size, 0.42 * alpha);
        // a taxi heading left is a picture of its own, so its lettering reads the right way round
        if (taxi) person(`${dir > 0 ? 'tax' : 'txl'}${beat}`, x, y, { size, dark: dim, alpha, sheet: 'viet' });
        else person(`bike${who}${beat}`, x, y, { size: size + 0.02, flip: dir, dark: dim, alpha, sheet: 'viet' });
      });
    }
  }

  /** The end of the walk: a kite over the park, the flag, and the family past it. */
  function homeland(dim: number): void {
    const { t } = w;
    if (cam + view > STREET.FROM - 300) pavement(dim);
    if (cam + view > 18600 && art.viet) {
      const m = still ? 0 : 1;
      const x0 = 19215;
      const y0 = feet(x0) - 14;
      const kx = 19268 + 34 * Math.sin(t * 0.31) * m;
      const ky = 365 + 20 * Math.sin(t * 0.47 + 1) * m;
      const [sx, sy, fw, fh, ox, oy] = ATLAS.viet.kite;
      ctx.save();
      ctx.translate(-cam, 0);
      ctx.strokeStyle = '#fbf4e2';
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + 26, (y0 + ky) / 2 + 60, kx, ky + 16);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#7c5546';
      ctx.fillRect(x0 - 2.5, y0 - 12, 5, 24);
      ctx.translate(kx, ky);
      ctx.rotate(-0.12 + 0.1 * Math.sin(t * 0.7) * m);
      ctx.scale(S * 0.72, S * 0.72);
      ctx.drawImage(art.viet, sx, sy, fw, fh, ox, oy, fw, fh);
      ctx.restore();
    }
    if (seen(AT.FLAG)) {
      person(`flag${still ? 1 : Math.floor(t * 6) % 6}`, AT.FLAG, feet(AT.FLAG) - 2, { sheet: 'viet' });
      family(END + 56, 0);
    }
  }

  /** Where the umbrella goes up and the dogs' coats go on. */
  const rain = (x: number) => (art.wet ? soft((x - 12060) / 120) * (1 - soft((x - 17080) / 120)) : 0);

  function dogs(dark: number): void {
    for (const d of w.dogs) {
      const y = feet(d.x) + 2;
      shade(d.x, y, 26, 0.34);
      const moving = Math.abs(d.v) > 14;
      // with him, they watch the view too when he sits down
      const back = w.along && w.sit > 0.5 && d.rest > 0.7;
      // on the way round: three-quarters toward us, facing us, and round to the other side
      const round = Math.abs(d.turn);
      const pose = back ? 'b' : round < 0.25 ? 'f' : round < 0.75 ? 'q' : moving ? ((Math.floor(d.phase * 8) % 8) + 8) % 8 : d.rest > 0.7 && !d.up ? 's' : 0;
      const c = rain(d.x);
      const o = { flip: back || d.turn >= 0 ? 1 : -1, dark };
      const at = y + (d.name === 'red' ? 3 : 0);
      if (d.bark && !back && !moving && round >= 0.75) { person(`${d.name}k`, d.x, at, { ...o, sheet: 'extras' }); continue; }
      if (c < 1) person(`${d.name}${pose}`, d.x, at, { ...o, alpha: clamp(2 - 2 * c) });
      if (c > 0) person(`${d.name}${pose}`, d.x, at, { ...o, alpha: clamp(2 * c), sheet: 'wet' });
    }
  }

  function him(dark: number): void {
    const inside = w.enter?.stage === 'inside' ? soft(w.enter.t - 0.25) : 0;
    const y = feet(w.x) - w.y - inside * 9;
    const breath = still ? 0 : 0.004 * Math.sin(w.t * 1.9);
    shade(w.x, feet(w.x), 30 + 8 * w.sit, 0.38 * clamp(1 - w.y / 160) * (1 - inside));
    // How far round he is, from his side view (0): toward us (1), or away from us. In between he is
    // painted at three quarters, so he turns like a person and never like a card.
    const round = Math.max(w.back, w.front, 1 - Math.abs(w.turn));
    const step = Math.round(round * 3);
    const flip = w.turn < 0 ? -1 : 1;
    // he wears a tuxedo at the wedding, and carries an umbrella through the rain
    const suit = art.tux ? soft(w.suit) : 0;
    const r = rain(w.x);
    const wear = (pose: string, o: { size?: number; flip?: number; tall?: number; lean?: number }, alpha = 1) => {
      const other = Math.max(suit, r);
      if (other < 1) person(pose, w.x, y, { ...o, dark, alpha: alpha * clamp(2 - 2 * other) });
      if (suit > 0) person(pose, w.x, y, { ...o, dark, alpha: alpha * suit, sheet: 'tux' });
      if (r > 0) person(pose, w.x, y, { ...o, dark, alpha: alpha * clamp(2 * r), sheet: 'wet' });
    };
    if (step === 3 && w.front > 0.5) {
      const blink = !still && w.t % 4.3 < 0.13;
      person(blink ? 'frontb' : 'front', w.x, y, { size: 1 + breath, dark, sheet: 'extras' });
    } else if (step === 3 && w.back > 0.5) {
      // sitting down: he sinks to the grass, and near the bottom the standing picture gives way to the seated one
      const q = soft(w.sit);
      const down = soft((q - 0.45) / 0.4);
      if (down < 1) wear('back', { size: 1 - 0.06 * inside + breath, tall: 1 - 0.34 * q }, down > 0 ? 1 - down * down : 1);
      if (down > 0) person(r > 0.5 ? 'sitw' : 'sit', w.x, y + 2, { size: 1 + breath, tall: 1 + 0.52 * (1 - q), dark, alpha: down, sheet: 'extras' });
    } else if (step) {
      wear(step === 3 ? 'front' : `${w.back > 0 ? 'v' : 'q'}${step}`, { flip: step === 3 ? 1 : flip, tall: 1.04 - 0.013 * step });
    } else {
      const moving = Math.abs(w.v) > 12;
      const pose = w.y > 4 ? 'jump' : Math.abs(w.v) >= RUNS ? `run${((Math.floor(w.phase * 12) % 12) + 12) % 12}` : moving ? `w${((Math.floor(w.phase * 16) % 16) + 16) % 16}` : `stand${still ? 0 : Math.floor(w.t * 3.2) % 3}`;
      wear(pose, { size: 1 + (moving ? 0 : breath), flip, lean: still ? 0 : 0.07 * soft((Math.abs(w.v) - PACE.RUN) / 240) * w.turn });
    }
  }

  const FALLS: Fall[] = [
    // the cherry by the house, the wedding's petals, the maple's leaves, and the cherries on campus
    { n: 16, from: AT.HOME, to: AT.HOME + 610, x: () => AT.HOME + 228, wide: 250, y: AT.HOME, deep: 250, drop: 230, drift: 190, speed: 0.05, sway: 1.3, size: 4.2, seed: 0, colours: ['#f8d5c4', '#e9b3b4', '#e9b3b4'], dim: 0.4 },
    { n: 17, from: 7900, to: 9300, x: () => AT.WEDDING - 90, wide: 300, y: AT.WEDDING, deep: 270, drop: 255, drift: 120, speed: 0.045, sway: 1.2, size: 3.8, seed: 100, colours: ['#f3b9a8', '#fbeadb', '#f7d3bf'], dim: 0.35 },
    { n: 17, from: 7900, to: 9300, x: () => AT.MAPLE - 80, wide: 260, y: AT.MAPLE, deep: 270, drop: 255, drift: 200, speed: 0.045, sway: 1.2, size: 4.6, seed: 150, colours: ['#c9744f', '#e09a5c', '#eab86c'], dim: 0.35 },
    { n: 40, from: 14300, to: 15700, x: (i) => AT.CAMPUS + [-330, 330, 560][i % 3] - 130, wide: 260, y: AT.CAMPUS, deep: 210, drop: 215, drift: 120, speed: 0.04, sway: 1.1, size: 3.8, seed: 200, colours: ['#f6d3d6', '#fdf0ea', '#e3b0b8'], dim: 0 },
  ];
  function falling(n: number): void {
    if (still) return;
    for (const f of FALLS) {
      if (cam + view < f.from || cam > f.to) continue;
      const top = groundAt(f.y) - f.deep;
      for (let i = 0; i < f.n; i++) {
        const k = (w.t * (f.speed + 0.02 * rnd(i + f.seed)) + rnd(i + f.seed + 30)) % 1;
        ctx.save();
        ctx.translate(f.x(i) + rnd(i + f.seed + 60) * f.wide - f.drift * k + 18 * Math.sin(w.t * f.sway + i * 2) - cam, top + rnd(i + f.seed + 20) * 85 + k * f.drop);
        ctx.rotate(w.t * 1.1 + i);
        ctx.globalAlpha = 0.9 * Math.sin(k * Math.PI) * (1 - f.dim * n);
        ctx.fillStyle = f.colours[i % f.colours.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, f.size, f.size * 0.56, 0, 0, 7);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /** Fine rain, two depths of it, drifting on the wind. */
  function drizzle(a: number): void {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#eef3f4';
    const span = view + 160;
    for (const [n, long, speed, strong, wide, p] of [[110, 15, 430, 0.26, 1, 0.3], [60, 26, 640, 0.34, 1.5, 1.1]]) {
      ctx.lineWidth = wide;
      ctx.globalAlpha = strong * a;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const y = ((rnd(i + 600) * 1300 + w.t * speed * (0.85 + 0.3 * rnd(i + 640))) % 1300) - 110;
        const x = ((((rnd(i + 700) * span - p * cam - 0.16 * y) % span) + span) % span) - 80;
        ctx.moveTo(x, y);
        ctx.lineTo(x - long * 0.16, y + long);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  /** Rings where the drops land on the path. */
  function ripples(a: number): void {
    ctx.strokeStyle = '#f2f6f6';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 34; i++) {
      const c = w.t * (0.8 + 0.4 * rnd(i + 30)) + rnd(i + 50);
      const k = c % 1;
      const x = Math.floor(cam / view) * view + ((rnd(i + Math.floor(c) * 37) * 2) % 2) * view;
      if (x < 12250 || x > cam + view) continue;
      ctx.globalAlpha = a * 0.55 * (1 - k);
      ctx.beginPath();
      ctx.ellipse(x - cam, groundAt(x) + 12 + rnd(i + 9) * 7, 1 + 11 * k, 0.4 + 2.4 * k, 0, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Blades of grass right in front of us, out of focus, swaying a little. */
  function grass(paint: (name: string, q: number, x: number, y: number) => void): void {
    const sway = still ? 0 : 0.035 * Math.sin(w.t * 0.8);
    const x = Math.max(0, (cam - s.cam0 + 140) * 1.3) % 5200;
    ctx.save();
    ctx.translate(0, 1084);
    ctx.transform(1, 0, sway, 1, 0, 0);
    ctx.translate(0, -1084);
    // none of it in the city
    ctx.globalAlpha = 1 - soft((w.x - STREET.FROM + 260) / 420) * (1 - soft((w.x - STREET.TO + 120) / 260));
    paint('front', 1, x, 898);
    if (x + view > 5200) paint('front', 1, x - 5199.5, 898);
    ctx.restore();
  }

  return {
    hover,
    draw(screen: Screen, dpr: number, dt: number): Light {
      s = screen; cam = w.cam; view = s.view;
      hover.on = clamp(hover.on + (hover.over ? dt : -dt) * 4);
      const { x } = w;
      // The light. v: the last morning; r: the rain closing over the gold; e: the evening taking over
      // from the night; h: last light to golden hour; n: how dark; d: how deep into the night, when
      // the valley opens; z: the light of a doorway coming up around him.
      const v = art.paper ? soft((x - 16650) / 850) : 0;
      const r = art.tuft4 ? soft((x - 11700) / 900) : v;
      const e = art.tuft3 ? soft((x - 7050) / 1050) : r;
      const h = soft((x - 8800) / 650);
      const n = soft((x - 2350) / 1650) * 0.92 * (1 - 0.62 * e - 0.38 * soft((x - 8650) / 600));
      const d = soft((x - 3700) / 950) * (1 - e);
      const z = w.enter?.stage === 'inside' ? soft(w.enter.t / 1.45) : w.out;
      const wetness = r * (1 - v);

      ctx.setTransform(dpr * s.U, 0, 0, dpr * s.U, 0, (s.H - 1080 * s.U) * dpr);
      ctx.fillStyle = '#232946';
      ctx.fillRect(0, -600, view, 1700);
      if (z > 0) {
        const at = w.enter?.x ?? w.from;
        const zx = at - cam;
        const zy = groundAt(at) - 80;
        const k = 1 + z * z * 3.4;
        ctx.translate(zx, zy);
        ctx.scale(k, k);
        ctx.translate(-zx, -zy);
      }
      /** A strip, with its night copy laid over it as it gets dark. */
      const paint = (name: string, q: number, px: number, y: number) => {
        strip(art[name], q, px, y);
        if (n > 0 && night[name]) {
          const a = ctx.globalAlpha;
          ctx.globalAlpha = a * n;
          strip(night[name], q, px, y);
          ctx.globalAlpha = a;
        }
      };

      // what's far away
      if (e < 1) dawn(n, d, () => {
        if (e > 0) evening(e, h);
        twinkle(n * (0.85 - 0.35 * e), (sy) => clamp(1.1 - sy / 470));
      });
      else if (r < 1) {
        evening(e, h);
        if (h < 1) twinkle(0.4 * (1 - h), (sy) => clamp(0.9 - sy / 330));
      }
      if (r > 0 && v < 1) rainy(r);
      if (v > 0) morning(v);

      // the wooded hill, the smoke, and the path itself
      if (e < 1) {
        ctx.globalAlpha = 1 - e;
        paint('hill', FAR, 1200 - (s.wide ? 0.6 : 0.45) * view + 0.4 * (cam - s.cam0), 730);
        ctx.globalAlpha = 1;
      }
      smoke(n);
      for (const [i, from] of PATHS) paint(`ground${i}`, NEAR, cam - from, 470);
      if (v < 1 && art.paper) {
        ctx.globalAlpha = 0.62 * (1 - v);
        strip(night.ground5, NEAR, cam - 16750, 470);
        ctx.globalAlpha = 1;
      }
      if (wetness > 0 && !still) ripples(wetness);
      if (n > 0) {
        ctx.globalAlpha = n;
        if (art.lamps && (seen(AT.STUDIO) || seen(AT.HOME))) ctx.drawImage(art.lamps, AT.HOME - 190 - cam, 640, art.lamps.width / NEAR, art.lamps.height / NEAR);
        strip(art.lamps2, NEAR, cam - 4300, 470);
        ctx.globalAlpha = 1;
      }
      blend('screen', () => { lamps(n); fireflies(d); });

      // everyone
      const dark = n * 0.82;
      if (seen(AT.HOME)) family(AT.FAMILY, dark);
      if (seen(AT.WEDDING) && art.tux) wedding(dark);
      if (art.paper) homeland(0.62 * (1 - v));
      dogs(dark);
      him(dark);
      kissed();

      // in front of them
      for (const [i, from] of PATHS) paint(`tuft${i}`, NEAR, cam - from, 840);
      falling(n);
      if (art.viet && cam + view > STREET.FROM) traffic(0.62 * (1 - v));
      grass(paint);
      if (wetness > 0 && !still) drizzle(wetness);
      strip(art.paper, NEAR, cam - 19440, 0);
      return { day: h > 0.5, wet: r > 0.5 && v < 0.5 };
    },
  };
}
