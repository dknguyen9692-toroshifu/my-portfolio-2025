// The opening signpost and intro: eyebrow, headline, prompt (the headline's serif and sizes are
// the one exception to the text system). The `*word*` in the headline is cut from accent paper,
// with a tangled strip under it that unwinds into a straight line; both cast a paper shadow
// instead of the accent's film glow.
import { FONT, SERIF, TONE, box as rect, near, type Drawer, type Scene } from './kit.ts';
import { OPENING } from '../physics.ts';
import { CAM } from '../camera.ts';
import { PAPER } from '../paper.ts';
import { isDark } from '../halation.ts';

/** The intro block stays this far inside the viewport edges (world px; phones, wider screens). */
const MARGIN = { NARROW: 20, WIDE: 64 };
/** Below this viewport width (world px) the intro uses its small sizes. */
const NARROW = 560;
/** Headline sizes to try, largest first. */
const HEAD_SIZES = [40, 36, 32, 28];
/** The headline may take this many lines, broken as evenly as they allow. */
const HEAD_LINES = 3;
/** Widest column, in ems, so a wide screen gets the same three short lines as a phone. */
const HEAD_COL = 13;
/** The intro fades out once the figure is FROM px past the signpost, over OVER px (gone before the Now stop's story). */
const FADE = { FROM: 90, OVER: 150 };
/** The walk-in coasts a little past its mark, and the camera with it (world px). */
const COAST = 14;
/** The camera's leftmost position (camera.ts clamps to -40). */
const CAM_MIN = -40;
/** Scribble: draws on after DELAY s over DRAW s, once (instant under reduced motion). */
const SCRIBBLE = { DELAY: 0.5, DRAW: 1.8, LOOPS: 9, SAMPLES: 260 };

interface Token { word: string; hi: boolean }
interface HiBox { x: number; y: number; w: number }

const tokens = (s: string): Token[] => {
  let hi = false;
  const out: Token[] = [];
  for (const part of s.split(/(\*)/)) {
    if (part === '*') { hi = !hi; continue; }
    for (const word of part.split(/\s+/).filter(Boolean)) out.push({ word, hi });
  }
  return out;
};

function wrap(ctx: CanvasRenderingContext2D, toks: Token[], maxW: number): Token[][] {
  const lines: Token[][] = [];
  let line: Token[] = [];
  for (const t of toks) {
    const next = [...line, t];
    if (line.length && ctx.measureText(next.map((x) => x.word).join(' ')).width > maxW) {
      lines.push(line);
      line = [t];
    } else line = next;
  }
  if (line.length) lines.push(line);
  return lines;
}

/** Below this height above the line (world px; a phone held sideways) the intro is SHORT: the
 *  headline at its smallest in a wide column, close above the figure, without the prompt. */
const SHORT = { BELOW: 310, LIFT: 94 };

/** Even lines: the narrowest column that needs no more lines than the full width does. */
function balance(ctx: CanvasRenderingContext2D, toks: Token[], maxW: number): Token[][] {
  const n = wrap(ctx, toks, maxW).length;
  let lo = 0, hi = maxW;
  while (hi - lo > 2) {
    const mid = (lo + hi) / 2;
    if (wrap(ctx, toks, mid).length <= n) hi = mid; else lo = mid;
  }
  return wrap(ctx, toks, hi);
}

const width = (ctx: CanvasRenderingContext2D, line: Token[]) => ctx.measureText(line.map((t) => t.word).join(' ')).width;

/** Lays what's drawn next on the page as cut paper. With a shadow already set, halation and
 *  paper both leave the drawing alone, so the accent doesn't glow. */
function cutPaper({ ctx, C }: Scene) {
  const k = ctx.getTransform().a;
  ctx.shadowColor = isDark(C) ? PAPER.SHADOW_DARK : PAPER.SHADOW;
  ctx.shadowBlur = PAPER.BLUR * k;
  ctx.shadowOffsetY = PAPER.DROP * k;
}

/** Tangled loops that shrink to nothing: a ball of yarn unwinding into a line. */
function scribble(s: Scene, box: HiBox, size: number, progress: number) {
  const { ctx, C } = s;
  const R = size * 0.22;
  const n = Math.round(SCRIBBLE.SAMPLES * progress);
  if (n < 2) return;
  ctx.save();
  ctx.strokeStyle = C.acc;
  ctx.lineWidth = Math.max(2, size / 16) * PAPER.BOLD;
  ctx.lineCap = 'round';
  cutPaper(s);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const u = i / SCRIBBLE.SAMPLES;
    // Loops overlap at the start (slow forward motion, uneven radii), then pull straight.
    const settle = Math.min(1, Math.max(0, (u - 0.3) / 0.4));
    const amp = R * (1 - settle * settle * (3 - 2 * settle)) * (0.7 + 0.35 * Math.sin(u * 17 + 1));
    const th = u * Math.PI * 2 * SCRIBBLE.LOOPS;
    const fwd = u < 0.5 ? 0.28 * (u / 0.5) ** 1.4 : 0.28 + (u - 0.5) * 1.44;
    const tilt = Math.sin(u * 9) * 0.6;
    const x = box.x + fwd * box.w - amp * Math.sin(th + tilt);
    const y = box.y + amp * 0.3 - amp * Math.cos(th) * (0.7 + 0.3 * Math.cos(u * 11)) + Math.sin(u * 23) * 0.6;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

export const drawStart: Drawer = (s, o, p) => {
  const { ctx, C, sim, W, t } = s;
  p.cut(TONE.MID, [rect(-2, -48, 4, 48)]);
  p.cut(TONE.DEEP, [rect(-14, -62, 28, 18)]);

  const narrow = W < NARROW;
  const m = narrow ? MARGIN.NARROW : MARGIN.WIDE;
  const maxW = Math.min(600, W - 2 * m);
  const E = narrow ? 15 : 16;

  // Fades out as the figure walks on; the signpost stays.
  const fade = 1 - Math.min(1, Math.max(0, (sim.fig.x - o.x - FADE.FROM) / FADE.OVER));
  if (fade <= 0) return;

  const short = p.gy < SHORT.BELOW;
  const sizes = short ? HEAD_SIZES.slice(-1) : HEAD_SIZES;

  // Headline: the largest size that fits in HEAD_LINES (smallest size if none does).
  const toks = tokens(o.headline ?? '');
  let H = HEAD_SIZES[HEAD_SIZES.length - 1];
  for (const size of sizes) {
    ctx.font = `600 ${size}px ${SERIF}`;
    if (wrap(ctx, toks, maxW).length <= HEAD_LINES) { H = size; break; }
  }
  const HL = Math.round(H * 1.15);
  const hFont = `600 ${H}px ${SERIF}`;
  ctx.font = hFont;
  const head = balance(ctx, toks, short ? maxW : Math.min(maxW, H * HEAD_COL));
  const headW = Math.max(0, ...head.map((l) => width(ctx, l)));
  // Room for the scribble under a highlighted word that isn't on the last line.
  const gapAfter = head.map((l, i) => (i < head.length - 1 && l.some((tk) => tk.hi) ? Math.round(H * 0.35) : 0));
  const headH = (head.length - 1) * HL + gapAfter.reduce((a, b) => a + b, 0);

  // Center the block on the signpost, nudged to fit the opening view (camera at its left
  // edge). It is fixed to the line after that, so it scrolls away like everything else.
  const half = headW / 2;
  // The opening view: where the camera rests once the figure has walked in. That is the
  // leftmost position on wide screens; on phones the camera has followed the figure further.
  // While the camera is left of that (the walk-in, or walking back), the block stays in view.
  const openCam = Math.max(CAM_MIN, (sim.reduce ? OPENING.STILL : OPENING.TO) - W * (0.5 - CAM.LEAD) + (sim.reduce ? 0 : COAST));
  const home = o.x - Math.min(Math.max(CAM_MIN, sim.camX), openCam);
  const lo = m + half - home, hi = W - m - half - home;
  const cx = p.sx + (lo > hi ? 0 : Math.min(Math.max(0, lo), hi));
  ctx.save();
  ctx.globalAlpha = fade;

  // Stack bottom-up from the prompt.
  const yPrompt = p.gy - 84;
  // The tagline isn't drawn (it stays in the stop list and announcer); leave room for the scribble.
  const yHeadLast = short ? p.gy - SHORT.LIFT : yPrompt - Math.round(H * 0.6) - 36;
  const yHeadFirst = yHeadLast - headH;
  const yEyebrow = yHeadFirst - H - 14;

  ctx.textAlign = 'left';
  ctx.font = `500 ${E}px ${FONT}`;
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'center';
  ctx.fillText(o.title, cx, yEyebrow);

  ctx.font = hFont;
  ctx.textAlign = 'left';
  const space = ctx.measureText(' ').width;
  let box: HiBox | null = null;
  let y = yHeadFirst;
  head.forEach((line, i) => {
    if (i) y += HL + gapAfter[i - 1];
    let x = cx - width(ctx, line) / 2;
    for (const tk of line) {
      const w = ctx.measureText(tk.word).width;
      ctx.save();
      ctx.fillStyle = tk.hi ? C.accText : C.ink;
      if (tk.hi) cutPaper(s);
      ctx.fillText(tk.word, x, y);
      ctx.restore();
      if (tk.hi) box = box && box.y === y + H * 0.24 ? { ...box, w: x + w - box.x } : { x, y: y + H * 0.24, w };
      x += w + space;
    }
  });

  ctx.textAlign = 'center';

  if (box) {
    const k = sim.reduce ? 1 : Math.min(1, Math.max(0, (t - SCRIBBLE.DELAY) / SCRIBBLE.DRAW));
    scribble(s, box, H, 1 - (1 - k) ** 3);
  }

  ctx.globalAlpha = fade * (0.4 + 0.6 * near(sim, o, 60));
  if (o.prompt && !short) {
    ctx.font = `400 ${narrow ? 15 : 16}px ${FONT}`;
    ctx.fillStyle = C.mute;
    ctx.fillText(o.prompt, cx, yPrompt);
  }
  ctx.restore();
};
