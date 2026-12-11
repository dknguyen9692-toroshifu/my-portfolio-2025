// Family: a house about the figure's height, then two knee-high corgis.
import { near, SW, type Drawer, type Scene } from './kit.ts';

function corgi({ ctx, C }: Scene, x: number, gy: number, f: number, ms: number): void {
  // Long low body, short legs, big ears, wagging tail.
  const wag = Math.sin(ms / 120) * 3;
  const hop = Math.max(0, Math.sin(ms / 380)) * 1.5;
  ctx.save();
  ctx.translate(x, gy - hop);
  ctx.scale(f * 1.1, 1.1);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW / 1.1;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(7, -12); ctx.lineTo(9, -17); ctx.lineTo(11, -13); ctx.lineTo(13, -18);
  ctx.lineTo(14, -12); ctx.lineTo(18, -9); ctx.lineTo(9, -8); ctx.lineTo(8, -5); ctx.lineTo(-10, -5); ctx.closePath();
  ctx.moveTo(-7, -5); ctx.lineTo(-7, 0); ctx.moveTo(5, -5); ctx.lineTo(5, 0);
  ctx.moveTo(-10, -11); ctx.lineTo(-14, -15 + wag);
  ctx.stroke();
  ctx.restore();
}

export const drawHome: Drawer = (s, o, p) => {
  p.L([[-28, 0, -28, -42, 0, -68, 28, -42, 28, 0], [-7, 0, -7, -20, 7, -20, 7, 0]]);
  const ms = s.t * 1000;
  corgi(s, p.sx + 54, p.gy, 1, ms);
  corgi(s, p.sx + 100, p.gy, -1, ms + 400);
  p.below(o.title, o.meta);
  p.story(68, near(s.sim, o, 40), o.story, o.story2);
};
