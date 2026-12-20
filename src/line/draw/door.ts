// Doors: the case studies. Orange handle; the whole door turns orange and opens a
// crack when you stand at it or hover it with the mouse. A preview card fades in on
// approach or hover. "Soon" doors are dashed, with a lighter builder figure hammering beside them.
import { drawThumb } from './thumbs.ts';
import { type Drawer, type Scene, type Pen } from './kit.ts';
import { DOOR_REACH } from '../world.ts';
import { RISO } from '../riso.ts';

function builder({ ctx, C, t }: Scene, p: Pen): void {
  // A second designer, same proportions as the main figure, kneeling and building.
  const sw = Math.sin(t * 7);
  const hx = 58;
  const hy = -20 + sw * 6;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.5;
  p.L([[44, -18, 45, -44], [44, -18, 36, -6, 44, 0], [44, -18, 52, 0], [45, -38, hx, hy], [45, -38, 38, -26]]);
  p.circle(46, -53, 8);
  ctx.strokeStyle = C.acc;
  p.L([[hx, hy, hx + 4, hy - 8], [hx, hy - 8, hx + 8, hy - 6]]);
  ctx.strokeStyle = C.ink;
  p.R(60, -10, 16, 10);
  if (sw > 0.85) {
    ctx.strokeStyle = C.acc;
    p.L([[66, -14, 64, -19], [71, -14, 74, -18]]);
    ctx.strokeStyle = C.ink;
  }
  ctx.restore();
}

/** Mouse hover (desktop): eases in/out at this rate per second. */
const HOVER_RATE = 10;
const hovers = new Map<string, number>();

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
  // Risograph: the door is a slab of the accent ink, a touch out of register with its frame;
  // halftone dots until you stand at it or hover it, then solid.
  if (s.dots) {
    ctx.save();
    ctx.translate(RISO.MIS[0], RISO.MIS[1]);
    ctx.globalAlpha = lit ? 0.9 : o.soon ? 0.7 : 0.85;
    ctx.fillStyle = lit ? C.acc : s.dots(C.acc);
    ctx.beginPath();
    ctx.rect(p.sx - 22, p.gy - 74, 44, 74);
    ctx.fill();
    ctx.restore();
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
  if (o.soon) builder(s, p);
  p.below(o.title, o.meta);

  // Preview card: appears as you approach, so skimmers can decide to enter or walk on.
  const a = walking ? Math.max(hk, Math.min(1, 1 - (Math.abs(o.x - sim.fig.x) - 40) / 130), 0) : 0;
  if (a > 0) {
    const cy = -114 - (1 - a) * 8;
    const tw = 120;
    const th = 70;
    ctx.globalAlpha = a;
    p.R(-tw / 2, cy - th, tw, th);
    drawThumb(s, o.thumb, p.sx, p.gy + cy - th / 2);
    p.text(o.story ?? '', 0, cy - th - 14, 14, C.ink, 500);
    ctx.globalAlpha = 1;
  }
  if (at) p.text(touchy ? ui.tapEnter : ui.enter, 0, -90, 13, C.accText, 600);
  else if (hk > 0.01) {
    ctx.globalAlpha = hk;
    p.text(ui.clickEnter, 0, -90, 13, C.accText, 600);
    ctx.globalAlpha = 1;
  }
};
