// The main figure: Khiem, a torn-paper figure (cast.ts), walking, jumping, sitting and waving in
// stop-motion, on the prototype's walk cycle. Faces front mid-turn, glances around after a pause,
// looks at nearby doors, and wears a tuxedo at the wedding.
import { dip, type Sim } from './physics.ts';
import type { World } from './world.ts';
import { cast, type Pose } from './cast.ts';

/** Frames in a full stride (two steps). */
const STRIDE = 8;
/** Walking at this share of full pace or more shows the stride; slower stands. */
const WALKING = 0.12;
/** Facing within this of 0 is a front view, mid-turn. */
const FRONT = 0.35;
/** Sitting down after AFTER s standing still: DOWN and UP are the ease rates (per s). */
const SIT = { AFTER: 8, DOWN: 3, UP: 14 };
/** The goodbye wave at the end of the line: within NEAR px of the closing flag, after standing
 * AFTER s; DUR s long with SWINGS hand swings; once per arrival (re-armed past RESET px). */
const WAVE = { NEAR: 120, RESET: 240, AFTER: 0.35, DUR: 2, SWINGS: 3 };
/** The tuxedo is fully on within FULL px of a wedding stop and gone FADE px further out. */
const TUX = { FULL: 70, FADE: 50 };
/** Standing still he's nudged by hand, as in stop-motion: a tilt (rad) at RATE a second. */
const NUDGE = { TILT: 0.006, RATE: 3 };

const pose = { sit: 0, last: 0, waved: false, waveAt: -1, raise: 0 };
/** Is he waving goodbye right now? The family at the end of the line waves with him. */
export const waving = (): boolean => pose.raise > 0.25;
const ease = (q: number) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

export function drawFigure(ctx: CanvasRenderingContext2D, sim: Sim, world: World, by: number, now: number): void {
  const { fig } = sim;
  const t = now / 1000;
  const x = fig.x - sim.camX;
  const y = by + dip(sim, fig.x) - fig.y;
  const walk = fig.ground ? Math.min(1, Math.abs(fig.vx) / 250) : 0;

  // Sitting: after SIT.AFTER s standing still he sits on the line, leaning back on his hands,
  // knees up, feet swinging; any move stands him straight back up.
  const dt = pose.last && now ? Math.min(0.1, (now - pose.last) / 1000) : 0;
  pose.last = now;
  const sitTarget = fig.ground && fig.idle > SIT.AFTER ? 1 : 0;
  pose.sit = sim.reduce ? sitTarget : pose.sit + (sitTarget - pose.sit) * Math.min(1, dt * (sitTarget ? SIT.DOWN : SIT.UP));

  // The goodbye: stopping at the end of the line, he waves once; again after he leaves and comes back.
  const toEnd = Math.abs(fig.x - world.contactX);
  if (toEnd > WAVE.RESET) pose.waved = false;
  if (toEnd < WAVE.NEAR && fig.ground && fig.idle > WAVE.AFTER && !pose.waved) { pose.waved = true; pose.waveAt = t; }
  const w = sim.reduce ? (toEnd < WAVE.NEAR ? 0.5 : -1) : pose.waveAt >= 0 ? (t - pose.waveAt) / WAVE.DUR : -1;
  const raise = w <= 0 || w >= 1 ? 0 : ease(Math.min(1, w / 0.15, (1 - w) / 0.15));
  if (w >= 1) pose.waveAt = -1;
  pose.raise = raise;

  let flip = fig.fs < 0;
  let frame = 'stand';
  let still = false;
  if (!fig.ground) frame = 'air';
  else if (Math.abs(fig.fs) < FRONT) frame = 'front';
  else if (walk > WALKING) {
    const f = Math.floor((fig.phase / (Math.PI * 2)) * STRIDE) % STRIDE;
    frame = String((f + STRIDE) % STRIDE);
  } else if (raise > 0.25) {
    flip = false;
    frame = raise < 0.8 ? 'w0' : `w${2 + Math.round(Math.sin(w * Math.PI * 2 * WAVE.SWINGS))}`;
  } else if (pose.sit > 0.25) {
    frame = pose.sit < 0.8 ? 'sit0' : sim.reduce || Math.sin(t * 2.6) > 0 ? 'sit1' : 'sit2';
  } else {
    still = true;
    const door = world.doors.find((o) => Math.abs(o.x - fig.x) < 140);
    if (door && door.x !== fig.x) flip = door.x < fig.x;
    else if (fig.idle > 3) flip = Math.sin(fig.idle * 0.8) <= 0;
  }

  const lean = (fig.vx / 750) * 0.077;
  const nudge = still && !sim.reduce ? (Math.floor(t * NUDGE.RATE) % 2 ? NUDGE.TILT : -NUDGE.TILT) : 0;
  const p: Pose = {
    flip, rot: lean + nudge, tall: 1 - fig.crouch * 0.08,
    shadow: Math.max(0.25, 1 - fig.y / 160), drop: fig.y,
  };
  // The tuxedo goes on once the rings are found, fading in with the bride and caption.
  const wed = world.floats.find((o) => o.wedding);
  const tux = wed && sim.found.has(wed.id)
    ? Math.max(0, Math.min(1, 1 - (Math.abs(wed.x - fig.x) - TUX.FULL) / TUX.FADE)) * (sim.seen.get(wed.id) ?? 0) : 0;
  if (tux < 1 || frame[0] === 'w') cast(ctx, `m${frame}`, x, y, p);
  if (tux > 0 && frame[0] !== 'w') {
    ctx.save();
    ctx.globalAlpha *= tux;
    if (!cast(ctx, `t${frame}`, x, y, { ...p, shadow: tux < 1 ? 0 : p.shadow }) && tux === 1) cast(ctx, `m${frame}`, x, y, p);
    ctx.restore();
  }
}
