// The UW archway, ~1.15x the figure: the one place the line changes. On every
// crossing it flashes orange and an orange ring expands out of it (fading over 1.2 s).
import { near, type Drawer } from './kit.ts';

const FLASH = 1.2;

export const drawGate: Drawer = ({ ctx, C, sim }, o, p) => {
  const { sx, gy } = p;
  const arch = () => {
    ctx.beginPath();
    ctx.moveTo(sx - 30, gy);
    ctx.lineTo(sx - 30, gy - 50);
    ctx.arc(sx, gy - 50, 30, Math.PI, 0);
    ctx.lineTo(sx + 30, gy);
    ctx.stroke();
  };
  arch();
  if (sim.rip !== null) {
    const k = Math.min(1, sim.rip / FLASH);
    ctx.save();
    ctx.strokeStyle = C.acc;
    ctx.globalAlpha = 1 - k;
    arch();
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = (1 - k) * 0.6;
    ctx.beginPath();
    ctx.arc(sx, gy - 40, 40 + k * 110, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.restore();
  }
  p.below(o.title, o.meta);
  p.story(80, near(sim, o, 50), o.story, o.story2);
};
