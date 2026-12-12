// Draws every stop within the viewport ± CULL, one drawer per stop type.
import type { StopType } from '../world.ts';
import { dip } from '../physics.ts';
import { CULL, SW, pen, type Drawer, type Scene } from './kit.ts';
import { drawStart } from './start.ts';
import { drawEra } from './era.ts';
import { drawDoor } from './door.ts';
import { drawHome } from './home.ts';
import { drawFloat } from './float.ts';
import { drawOffice } from './office.ts';
import { drawGate } from './gate.ts';
import { drawDesk } from './desk.ts';
import { drawBooks } from './books.ts';
import { drawPlane } from './plane.ts';
import { drawEnd } from './end.ts';
import { drawContact } from './contact.ts';

const DRAW: Record<StopType, Drawer> = {
  start: drawStart, era: drawEra, door: drawDoor, home: drawHome, float: drawFloat,
  office: drawOffice, gate: drawGate, desk: drawDesk, books: drawBooks, plane: drawPlane,
  end: drawEnd, contact: drawContact,
};

export function drawObjects(s: Scene, by: number): void {
  const { ctx, C, sim, world, W } = s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const o of world.stops) {
    const sx = o.x - sim.camX;
    if (sx < -CULL || sx > W + CULL) continue;
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = SW;
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    DRAW[o.type](s, o, pen(s, sx, by + dip(sim, o.x)));
  }
}
