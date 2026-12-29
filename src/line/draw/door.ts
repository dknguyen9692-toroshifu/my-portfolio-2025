// Doors: the case studies. Orange handle; the whole door turns orange and opens a
// crack when you stand at it or hover it with the mouse. A preview card fades in on
// approach or hover. "Soon" doors are dashed, with a paper worker hammering beside them.
import { drawThumb } from './thumbs.ts';
import { cast } from '../cast.ts';
import { TONE, box, type Drawer, type Scene, type Pen } from './kit.ts';
import { DOOR_REACH } from '../world.ts';

/** The worker by a "soon" door: a torn-paper figure in a hard hat, kneeling and hammering (stop-motion,
 *  three pictures), a little smaller than the main figure. X: px right of the door. */
const WORKER = { X: 48, SCALE: 0.82, RATE: 7, FRAMES: ['w0', 'w0', 'w1', 'w2', 'w2', 'w1'] } as const;
function builder({ ctx, C, t }: Scene, p: Pen): void {
  const frame = WORKER.FRAMES[Math.floor(t * WORKER.RATE) % WORKER.FRAMES.length];
  p.cut(TONE.SOFT, [box(60, -9, 19, 9)]); // what they're building
  cast(ctx, frame, p.sx + WORKER.X, p.gy, { scale: WORKER.SCALE });
  if (frame === 'w2') {
    ctx.save();
    ctx.strokeStyle = C.acc;
    ctx.lineWidth = 1.5;
    p.L([[74, -13, 78, -18], [77, -11, 83, -13]]);
    ctx.restore();
  }
}

/** Cut paper: how strongly a door's paper is tinted, unlit (ink) and lit (accent). */
const DOOR_SHEET = { DARK: 0.92, LIT: 1 } as const;

/** The preview card's top edge, above the line. */
const CARD_TOP = 180;
/** Height the two lines over the card need. */
const LINES = 54;

/** Mouse hover (desktop): eases in/out at this rate per second. */
const HOVER_RATE = 10;
const hovers = new Map<string, number>();
/** Cut paper: a door you hover or stand at lifts off the page this far (px), easing at LIFT_RATE. */
const LIFT = 5;
const LIFT_RATE = 9;
const lifts = new Map<string, number>();

export const drawDoor: Drawer = (s, o, p) => {
  const { ctx, C, sim, touchy, ui, dt } = s;
  const walking = sim.mode === 'walk';
  const at = Math.abs(o.x - sim.fig.x) < DOOR_REACH && walking;
  // Hovered with the mouse: the door lights up and opens a crack, its card shows,
  // and "Click to enter" appears (unless the figure is already at it).
  const h0 = hovers.get(o.id) ?? 0;
  const hk = h0 + ((s.hover === o.id ? 1 : 0) - h0) * (sim.reduce ? 1 : Math.min(1, dt * HOVER_RATE));
  hovers.set(o.id, hk);
  const lit = at || hk > 0.5;
  const l0 = lifts.get(o.id) ?? 0;
  const up = at || s.hover === o.id ? 1 : 0;
  const lk = sim.reduce ? 0 : l0 + (up - l0) * Math.min(1, dt * LIFT_RATE);
  lifts.set(o.id, lk);
  // Cut paper: the door is a sheet of paper, in the accent once it's lit, lifting off the
  // page as you reach it (its shadow drops further and softens).
  ctx.save();
  ctx.translate(0, -LIFT * lk);
  if (s.sheet) {
    ctx.beginPath();
    ctx.rect(p.sx - 24, p.gy - 76, 48, 76);
    s.sheet(lit ? C.acc : C.ink, lit ? DOOR_SHEET.LIT : DOOR_SHEET.DARK, lk);
  }
  ctx.strokeStyle = lit ? C.acc : C.ink;
  if (o.soon) ctx.setLineDash([5, 4]);
  p.R(-24, -76, 48, 76);
  ctx.setLineDash([]);
  const open = at ? 10 : hk * 6;
  p.L([[-24 + open, -76 + open * 0.3, -24 + open, -open * 0.3]]);
  ctx.strokeStyle = C.acc;
  p.L([[14 - open * 0.2, -38, 14 - open * 0.2, -32]]);
  ctx.strokeStyle = C.ink;
  ctx.restore();
  if (o.soon) builder(s, p);
  p.below(o.title, o.meta);

  // Preview card: appears as you approach, so skimmers can decide to enter or walk on.
  const a = walking ? Math.max(hk, Math.min(1, 1 - (Math.abs(o.x - sim.fig.x) - 40) / 130), 0) : 0;
  if (a > 0) {
    const cy = -114 - (1 - a) * 8;
    const tw = 120;
    const th = 70;
    // no room for the lines above the card (a phone on its side): they take its place
    const short = p.gy < CARD_TOP + LINES;
    if (!short) {
      ctx.globalAlpha = a;
      p.R(-tw / 2, cy - th, tw, th);
      drawThumb(s, o.thumb, p.sx, p.gy + cy - th / 2);
    }
    // what the project was to him, and a result from it (kept inside the viewport on phones)
    p.story(short ? 100 : CARD_TOP, a, o.story, o.story2);
  }
  if (at) p.text(touchy ? ui.tapEnter : ui.enter, 0, -90, 14, C.accText, 600);
  else if (hk > 0.01) {
    ctx.globalAlpha = hk;
    p.text(ui.clickEnter, 0, -90, 14, C.accText, 600);
    ctx.globalAlpha = 1;
  }
};
