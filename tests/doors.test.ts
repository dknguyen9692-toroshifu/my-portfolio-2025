// Door transitions (BUILD_BRIEF.md §4 "Doors"): zoom timings, reduced motion, and the
// return-to-spot handoff through sessionStorage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, type LineStop } from '../src/line/world.ts';
import { createSim } from '../src/line/physics.ts';
import { enterDoor, saveReturn, standAtDoor, stepDoor, takeReturn, ZOOM } from '../src/line/doors.ts';

const STOPS: LineStop[] = [
  { id: 'tiktok', type: 'door', x: 1640, title: 'TikTok', slug: 'tiktok' },
  { id: 'uw', type: 'gate', x: 3720, title: 'UW' },
  { id: 'vn', type: 'end', x: 5340, title: 'Vietnam' },
  { id: 'contact', type: 'contact', x: 5780, title: 'Contact' },
];
const world = createWorld(STOPS);
const door = world.doors[0];
const DT = 1 / 60;

/** Frames until stepDoor reports arrival (or the mode leaves zoomOut). */
function framesUntil(done: () => boolean, max = 600): number {
  for (let f = 1; f <= max; f++) if (done()) return f;
  return Infinity;
}

test('entering: steps to the door, faces it, zooms in over 0.6 s, then leaves once', () => {
  const sim = createSim({ reduce: false, viewWidth: 1280 });
  sim.fig.x = door.x - 30;
  enterDoor(sim, door);
  assert.equal(sim.mode, 'zoomIn');
  let arrived = 0;
  const frames = framesUntil(() => { if (stepDoor(sim, DT)) arrived++; return sim.mode === 'leaving'; });
  assert.ok(Math.abs(frames * DT - ZOOM.IN) < 2 * DT, `${frames} frames`);
  assert.equal(arrived, 1);
  assert.ok(Math.abs(sim.fig.x - door.x) < 0.1, 'at the door centre');
  assert.ok(Math.abs(sim.fig.fs) < 0.01, 'facing the door');
  assert.equal(stepDoor(sim, DT), false, 'arrives only once');
});

test('reduced motion: no zoom, leave at once', () => {
  const sim = createSim({ reduce: true, viewWidth: 1280 });
  enterDoor(sim, door);
  assert.equal(sim.mode, 'leaving');
});

test('coming back: starts in the doorway and zooms out over 0.5 s', () => {
  const sim = createSim({ reduce: false, viewWidth: 1280 });
  standAtDoor(sim, door, 1280);
  assert.equal(sim.fig.x, door.x);
  assert.equal(sim.auto, null, 'no intro walk');
  assert.equal(sim.mode, 'zoomOut');
  const frames = framesUntil(() => { stepDoor(sim, DT); return sim.mode === 'walk'; });
  assert.ok(Math.abs(frames * DT - ZOOM.OUT) < 2 * DT, `${frames} frames`);
  assert.equal(sim.door, null);
});

test('the return spot is used once', () => {
  const store = new Map<string, string>();
  (globalThis as { sessionStorage?: unknown }).sessionStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  saveReturn(door);
  assert.equal(takeReturn(world)?.id, 'tiktok');
  assert.equal(takeReturn(world), undefined);
});
