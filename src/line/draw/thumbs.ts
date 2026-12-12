// Door preview thumbnails (BUILD_BRIEF.md §10d): one small line drawing per project
// inside the 120×70 preview card. Same pen as the line: 2px ink, round caps, no fills,
// a handful of strokes, and exactly one orange "alive" detail. Coordinates are relative
// to the card's centre; the drawing stays inside ±48 × ±23 (12px padding).
import type { LineStop } from '../world.ts';
import type { Scene } from './kit.ts';

type Thumb = NonNullable<LineStop['thumb']>;
type Ctx = CanvasRenderingContext2D;

/** Idle motion: the network's orange ring breathes, the sketch's pencil nudges. */
const IDLE = { PULSE: 1.6, PULSE_PX: 1.5, NUDGE: 2.2, NUDGE_PX: 1.5 } as const;

const line = (ctx: Ctx, pts: number[]) => {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
};
const ring = (ctx: Ctx, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
};

/** Trust in AI answers: a speech bubble with two lines of text and a citation mark. */
function chat(ctx: Ctx, acc: string) {
  const [x0, y0, x1, y1, r] = [-34, -21, 34, 11, 7];
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x1, y0, x1, y1, r);
  ctx.arcTo(x1, y1, x0, y1, r);
  ctx.lineTo(-8, y1);
  ctx.lineTo(-20, 22); // tail
  ctx.lineTo(-18, y1);
  ctx.arcTo(x0, y1, x0, y0, r);
  ctx.arcTo(x0, y0, x1, y0, r);
  ctx.closePath();
  ctx.stroke();
  line(ctx, [-23, -10, 22, -10]);
  line(ctx, [-23, 0, 6, 0]);
  ctx.strokeStyle = acc;
  ring(ctx, 14, 0, 2.5);
}

/** Environments: three stacked containers, each labelled; the top label is orange. */
function containers(ctx: Ctx, acc: string, ink: string) {
  const W = 54;
  const H = 12;
  [[-34, -21], [-27, -6], [-20, 9]].forEach(([x, y], i) => {
    ctx.strokeStyle = ink;
    ctx.strokeRect(x, y, W, H);
    ctx.strokeStyle = i === 0 ? acc : ink;
    line(ctx, [x + 8, y + H / 2, x + 24, y + H / 2]);
  });
}

/** See the whole, then drill in: a loose network with one node ringed in orange. */
function network(ctx: Ctx, acc: string, t: number, still: boolean) {
  const R = 4;
  const n = [[-34, 8], [-14, -14], [6, 4], [30, -13], [26, 16]];
  // One path: 0–1–2–3–4–2, trimmed so lines stop at each node's edge.
  ctx.beginPath();
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]]) {
    const [ax, ay] = n[a];
    const [bx, by] = n[b];
    const d = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / d;
    const uy = (by - ay) / d;
    ctx.moveTo(ax + ux * R, ay + uy * R);
    ctx.lineTo(bx - ux * R, by - uy * R);
  }
  ctx.stroke();
  ctx.beginPath();
  for (const [i, [x, y]] of n.entries()) {
    if (i === 2) continue;
    ctx.moveTo(x + R, y);
    ctx.arc(x, y, R, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.strokeStyle = acc;
  ring(ctx, n[2][0], n[2][1], R);
  ring(ctx, n[2][0], n[2][1], 8.5 + (still ? 0 : Math.sin(t * IDLE.PULSE) * IDLE.PULSE_PX));
}

/** Still being written: a frame drawn along its top and right, the rest dashed, pencil at the end. */
function sketch(ctx: Ctx, acc: string, ink: string, t: number, still: boolean) {
  const [x0, y0, x1, y1] = [-38, -18, 20, 16];
  line(ctx, [x0, y0, x1, y0, x1, y1]);
  ctx.setLineDash([4, 5]);
  line(ctx, [x1, y1, x0, y1, x0, y0]);
  ctx.setLineDash([]);
  // Pencil: tip on the end of the drawn stroke, shaft up and to the right.
  const k = still ? 0 : (Math.sin(t * IDLE.NUDGE) + 1) * 0.5 * IDLE.NUDGE_PX;
  const ux = Math.SQRT1_2;
  const uy = -Math.SQRT1_2;
  const tx = x1 + ux * k;
  const ty = y1 + uy * k;
  const at = (along: number, side: number) => [tx + ux * along - uy * side, ty + uy * along + ux * side];
  const [b1, b2, e1, e2] = [at(7, 3), at(7, -3), at(24, 3), at(24, -3)];
  ctx.strokeStyle = ink;
  line(ctx, [...b1, ...e1, ...e2, ...b2]);
  ctx.strokeStyle = acc;
  line(ctx, [...b1, tx, ty, ...b2, ...b1]);
}

/** Draws a door's thumbnail centred at screen point (x, y). */
export function drawThumb(s: Scene, kind: Thumb | undefined, x: number, y: number) {
  if (!kind) return;
  const { ctx, C, t, sim } = s;
  const still = sim.reduce;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink;
  if (kind === 'chat') chat(ctx, C.acc);
  else if (kind === 'containers') containers(ctx, C.acc, C.ink);
  else if (kind === 'network') network(ctx, C.acc, t, still);
  else sketch(ctx, C.acc, C.ink, t, still);
  ctx.restore();
}
