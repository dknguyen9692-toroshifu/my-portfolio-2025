// Shared drawing kit (BUILD_BRIEF.md §4 "Drawing system" + "Text system").
// One 2px stroke, round caps, no fills; title + meta below the line; story above
// the object, fading in on approach.
import type { Sim } from '../physics.ts';
import type { LineStop, World } from '../world.ts';
import type { Palette } from '../colors.ts';

export const SW = 2;
export const FONT = 'Inter, system-ui, sans-serif';
/** The years under a stop, set like a film camera's date imprint. */
export const STAMP_FONT = '"Share Tech Mono", ui-monospace, monospace';

/** A meta's trailing years ("Staff product designer · 2024–26") split off and written as a date
 *  imprint ('24–'26, '26 → for "present"); null when the meta doesn't end in years. */
export function stampOf(meta: string): { lead: string; stamp: string } | null {
  const parts = meta.split(' · ');
  const m = /^(\d{4})(?:–(\d{2}|\d{4}|present))?$/.exec(parts[parts.length - 1].replace(/"/g, ''));
  if (!m) return null;
  const yy = (y: string) => `'${y.slice(-2)}`;
  const stamp = !m[2] ? yy(m[1]) : m[2] === 'present' ? `${yy(m[1])} →` : `${yy(m[1])}–${yy(m[2])}`;
  return { lead: parts.slice(0, -1).join(' · '), stamp };
}
/** Objects further than this outside the viewport are skipped. */
export const CULL = 260;
/** Story lines stay this far inside the viewport edges (they're long on phones). */
const STORY_MARGIN = 12;

/** UI labels drawn on the canvas. Passed in from the page with the stops. */
export interface UiCopy {
  enter: string;
  tapEnter: string;
  /** Shown over a door the mouse is hovering. */
  clickEnter: string;
  jump: string;
  tapJump: string;
  /** Screen-reader announcements as the figure reaches a stop. */
  sayDoor: string;
  sayDoorTouch: string;
  sayFloat: string;
  sayFloatTouch: string;
  sayFound: string;
}

export interface Scene {
  ctx: CanvasRenderingContext2D;
  C: Palette;
  sim: Sim;
  world: World;
  W: number;
  /** Seconds, for idle motions. */
  t: number;
  dt: number;
  touchy: boolean;
  ui: UiCopy;
  /** Id of the door under the mouse pointer (desktop only), if any. */
  hover: string | null;
  /** Fills the current path as torn paper, `col` at `k` strength (see paper.ts). */
  sheet?: (col: string, k: number, raise?: number) => void;
}

/** A small filled heart centred at (x, y), r about half its width, in the current fill. */
export function heart(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.7, y - r * 0.15, x - r * 0.75, y - r * 1.45, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.75, y - r * 1.45, x + r * 1.7, y - r * 0.15, x, y + r * 0.95);
  ctx.fill();
}

/** 0..1 closeness of the figure to o: 1 within r px, fading to 0 over the next 140 px. */
export function near(sim: Sim, o: LineStop, r: number): number {
  return Math.max(0, Math.min(1, 1 - (Math.abs(o.x - sim.fig.x) - r) / 140));
}

export function text(
  ctx: CanvasRenderingContext2D, s: string, x: number, y: number,
  size: number, col: string, weight = 400, align: CanvasTextAlign = 'center',
): void {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = col;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

/** Drawing helpers in object space: (0, 0) is where the object meets the line. */
export function pen(s: Scene, sx: number, gy: number) {
  const { ctx, C } = s;
  const p = {
    sx,
    gy,
    /** Polylines: each segment is [x0, y0, x1, y1, …]. */
    L(segs: number[][]) {
      ctx.beginPath();
      for (const seg of segs) {
        ctx.moveTo(sx + seg[0], gy + seg[1]);
        for (let i = 2; i < seg.length; i += 2) ctx.lineTo(sx + seg[i], gy + seg[i + 1]);
      }
      ctx.stroke();
    },
    R(x: number, y: number, w: number, h: number) { ctx.strokeRect(sx + x, gy + y, w, h); },
    circle(x: number, y: number, r: number) {
      ctx.beginPath(); ctx.arc(sx + x, gy + y, r, 0, Math.PI * 2); ctx.stroke();
    },
    text(str: string, x: number, y: number, size: number, col: string, weight = 400) {
      text(ctx, str, sx + x, gy + y, size, col, weight);
    },
    /** (1) title and (2) meta, always, below the line. */
    below(title: string, meta?: string) {
      p.text(title, 0, 30, 14, C.ink, 600);
      if (!meta) return;
      const st = stampOf(meta);
      if (!st) { p.text(meta, 0, 48, 13, C.mute); return; }
      // The lead in Inter, then the years as an imprint in the accent with a faint glow.
      const lead = st.lead ? `${st.lead}  ` : '';
      ctx.font = `400 13px ${FONT}`;
      const lw = ctx.measureText(lead).width;
      ctx.font = `400 15px ${STAMP_FONT}`;
      const sw = ctx.measureText(st.stamp).width;
      const x0 = sx - (lw + sw) / 2;
      text(ctx, lead, x0, gy + 48, 13, C.mute, 400, 'left');
      ctx.save();
      ctx.font = `400 15px ${STAMP_FONT}`;
      ctx.fillStyle = C.accText;
      ctx.textAlign = 'left';
      ctx.shadowColor = C.acc;
      ctx.shadowBlur = 4;
      ctx.fillText(st.stamp, x0 + lw, gy + 49);
      ctx.restore();
    },
    /** (3) story, above the object, top px up; a = approach fade. Kept inside the viewport. */
    story(top: number, a: number, l1?: string, l2?: string) {
      if (a <= 0 || !l1) return;
      ctx.globalAlpha = a;
      const y = -top - 18 - (1 - a) * 6;
      const line = (str: string, dy: number, size: number, col: string, weight: number) => {
        ctx.font = `${weight} ${size}px ${FONT}`;
        const half = ctx.measureText(str).width / 2;
        const lo = STORY_MARGIN + half - sx;
        const hi = s.W - STORY_MARGIN - half - sx;
        p.text(str, lo > hi ? 0 : Math.min(Math.max(0, lo), hi), dy, size, col, weight);
      };
      if (l2) { line(l1, y - 20, 14, C.ink, 500); line(l2, y, 13, C.mute, 400); }
      else line(l1, y, 14, C.ink, 500);
      ctx.globalAlpha = 1;
    },
  };
  return p;
}

export type Pen = ReturnType<typeof pen>;
export type Drawer = (s: Scene, o: LineStop, p: Pen) => void;
