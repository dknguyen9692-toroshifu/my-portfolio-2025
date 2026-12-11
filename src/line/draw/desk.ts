// The sales desk: desk at ~0.45x height, chair at seat height, and a sleepy rep with
// the main figure's proportions.
import { near, type Drawer } from './kit.ts';

export const drawDesk: Drawer = ({ ctx, C, sim, t }, o, p) => {
  p.L([[-24, -30, 42, -30], [-18, -30, -18, 0], [36, -30, 36, 0]]);
  p.R(14, -45, 20, 13);
  p.L([[10, -32, 38, -32]]);
  p.L([[-58, -20, -38, -20], [-56, -20, -56, 0], [-40, -20, -40, 0], [-58, -20, -60, -46]]);
  const br = Math.sin(t * 1.4) * 1.2;
  p.L([[-48, -23, -32, -23, -30, 0], [-48, -23, -28, -40 + br], [-28, -39 + br, -18, -32, 6, -32]]);
  p.circle(-18, -42 + br * 0.6, 8);
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.5 + i / 3) % 1;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
    p.text('z', -8 + k * 18, -56 - k * 34, 11 + i * 3, C.mute, 600);
  }
  ctx.globalAlpha = 1;
  p.below(o.title, o.meta);
  p.story(92, near(sim, o, 40), o.story, o.story2);
};
