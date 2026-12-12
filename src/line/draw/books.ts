// A stack of three books, and the graduate beside it: cap and gown, diploma held up.
import { near, SW, type Drawer, type Scene } from './kit.ts';

/** Graduation day: a stick figure in gown and mortarboard, diploma raised (tassel in the accent). */
function graduate({ ctx, C }: Scene, x: number, gy: number): void {
  const y = (dy: number) => gy + dy;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = SW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // gown: narrow at the shoulders, flared to mid-shin; legs below the hem
  ctx.moveTo(x - 5, y(-44)); ctx.lineTo(x - 12, y(-9)); ctx.lineTo(x + 12, y(-9)); ctx.lineTo(x + 5, y(-44)); ctx.closePath();
  ctx.moveTo(x - 4, y(-9)); ctx.lineTo(x - 5, y(0));
  ctx.moveTo(x + 4, y(-9)); ctx.lineTo(x + 5, y(0));
  // neck, the arm at the side, and the arm holding the diploma up
  ctx.moveTo(x, y(-44)); ctx.lineTo(x, y(-49));
  ctx.moveTo(x - 4, y(-42)); ctx.lineTo(x - 12, y(-33)); ctx.lineTo(x - 16, y(-25));
  ctx.moveTo(x + 4, y(-42)); ctx.lineTo(x + 14, y(-47)); ctx.lineTo(x + 21, y(-56));
  // rolled diploma, held out and up
  ctx.moveTo(x + 17, y(-63)); ctx.lineTo(x + 27, y(-55));
  ctx.moveTo(x + 19, y(-65)); ctx.lineTo(x + 29, y(-57));
  ctx.moveTo(x + 17, y(-63)); ctx.lineTo(x + 19, y(-65));
  ctx.moveTo(x + 27, y(-55)); ctx.lineTo(x + 29, y(-57));
  ctx.stroke();
  // head and mortarboard
  ctx.beginPath();
  ctx.arc(x, y(-56), 7, 0, Math.PI * 2);
  ctx.moveTo(x - 7, y(-61)); ctx.lineTo(x - 6, y(-65)); ctx.lineTo(x + 6, y(-65)); ctx.lineTo(x + 7, y(-61));
  ctx.moveTo(x - 13, y(-66)); ctx.lineTo(x, y(-70)); ctx.lineTo(x + 13, y(-66)); ctx.lineTo(x, y(-63)); ctx.closePath();
  ctx.stroke();
  // tassel
  ctx.strokeStyle = C.acc;
  ctx.beginPath();
  ctx.moveTo(x, y(-66.5)); ctx.lineTo(x - 11, y(-65)); ctx.lineTo(x - 11, y(-56));
  ctx.stroke();
  ctx.restore();
}

export const drawBooks: Drawer = (s, o, p) => {
  graduate(s, p.sx - 58, p.gy);
  p.R(-20, -10, 40, 10);
  p.R(-16, -20, 34, 10);
  p.R(-22, -30, 38, 10);
  p.below(o.title, o.meta);
  p.story(40, near(s.sim, o, 40), o.story, o.story2);
};
