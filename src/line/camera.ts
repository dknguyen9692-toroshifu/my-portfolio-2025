// Camera (BUILD_BRIEF.md §4 "Camera"): look-ahead in the facing direction,
// eased follow clamped to the world, and a little vertical follow on jumps.
import type { Sim } from './physics.ts';
import type { World } from './world.ts';

export const CAM = {
  LEAD: 0.13, // of viewport width
  LEAD_RATE: 1.6,
  FOLLOW_RATE: 4.5,
  Y_SHARE: 0.28, // of jump height
  Y_RATE: 6,
} as const;

export function updateCamera(sim: Sim, world: World, dt: number, W: number): void {
  const { fig } = sim;
  const leadDir = Math.abs(fig.vx) > 30 ? fig.face : sim.lead > 0 ? 1 : -1;
  sim.lead += (leadDir * W * CAM.LEAD - sim.lead) * Math.min(1, dt * CAM.LEAD_RATE);
  sim.camX += (fig.x - W * 0.5 + sim.lead - sim.camX) * Math.min(1, dt * CAM.FOLLOW_RATE);
  sim.camY += (fig.y * CAM.Y_SHARE - sim.camY) * Math.min(1, dt * CAM.Y_RATE);
  sim.camX = Math.max(-40, Math.min(world.len - W + 40, sim.camX));
}
