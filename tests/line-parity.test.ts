// Milestone 2 acceptance: walking, running and jumping must feel identical to the
// prototype. This runs the prototype's own step() source (extracted from
// reference/the-line-prototype.html) next to src/line with the same inputs, frame
// timings and random numbers, and compares the full state every frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWorld, type LineStop } from '../src/line/world.ts';
import { createSim, dip, step, stepInk, type Sim } from '../src/line/physics.ts';
import { keyDown, keyUp, wheel, swipe, goTo, underFloat } from '../src/line/input.ts';

const W = 1280;
// Same x values as src/content/line.yaml for everything step() reads.
const STOPS: LineStop[] = [
  { id: 'start', type: 'start', x: 240, title: 'Hi' },
  { id: 'tiktok', type: 'door', x: 1640, title: 'TikTok', slug: 'tiktok' },
  { id: 'married', type: 'float', x: 2470, title: 'Got married', meta: '2022' },
  { id: 'uw', type: 'gate', x: 3720, title: 'UW' },
  { id: 'vn', type: 'end', x: 5340, title: 'Vietnam' },
  { id: 'contact', type: 'contact', x: 5780, title: 'Contact' },
];

function rng(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
}

/** The prototype, from its source: puff, jump, dip and step, run with stubbed globals. */
function prototype(random: () => number) {
  const html = readFileSync(new URL('../reference/the-line-prototype.html', import.meta.url), 'utf8');
  const from = html.indexOf('function puff(x, n, sp)');
  const to = html.indexOf('\n// drawing');
  assert.ok(from > 0 && to > from, 'prototype step() not found');
  const src = html.slice(from, to).replaceAll('Math.random()', 'rand()');
  // The per-frame ink/ripple update lives in the prototype's frame(), not step().
  const ink = html.match(/\{ const target = fig\.x < GATE \? 1 : 0;.*?\} \}/)?.[0];
  assert.ok(ink, 'prototype ink update not found');
  const world = createWorld(STOPS);
  const body = `
    const W = ${W}, H = 800, MINX = ${world.minX}, MAXX = ${world.maxX}, LEN = ${world.len}, GATE = ${world.gate};
    const reduce = false, me = { style: {} };
    const WORLD = ${JSON.stringify(world.floats.map((f) => ({ t: 'float', x: f.x, id: f.id, found: false })))};
    const fig = {fs:1, idle:0, x:70, vx:0, y:0, vy:0, face:1, phase:0, crouch:0, ground:true};
    const keys = {};
    let camX = 0, flex = 0, flexV = 0, wheelV = 0, jumpT = -1, auto = 190, autoSpeed = 130;
    let jbuf = 0, dust = [], lead = 0, camY = 0, lastStep = 0;
    ${src}
    camX = fig.x - W * .5 + W * .13; lead = W * .13;
    return {
      step,
      inkStep(dt) { ${ink} },
      dip,
      // Input handlers as written in the prototype (keydown/keyup/wheel/touchmove/goTo).
      keydown(key, repeat) { const k = key.toLowerCase();
        if (['arrowleft','arrowright','a','d'].includes(k)) { keys[k] = true; auto = null; }
        if (k === ' ') { if (!repeat) jbuf = .14; } },
      keyup(key) { keys[key.toLowerCase()] = false; if (key === ' ' && !fig.ground && fig.vy > 320) fig.vy = 320; },
      wheel(dx, dy) { auto = null; wheelV = Math.max(-900, Math.min(900, wheelV + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 6)); },
      swipe(d) { auto = null; wheelV = Math.max(-900, Math.min(900, wheelV + d * 14)); },
      goTo(x) { autoSpeed = 700; auto = Math.max(MINX, Math.min(MAXX, x)); },
      setShift(v) { keys.shift = v; },
      place(x) { fig.x = x; auto = null; },
      state: () => ({ ...fig, camX, camY, lead, flex, flexV, wheelV, jumpT, jbuf, auto,
        dust: dust.map(d => ({ ...d })), found: WORLD.filter(o => o.found).map(o => o.id).join(), ink, ripT, gateSide }),
    };`;
  return new Function('rand', body)(random);
}

type Action =
  | ['down', string, boolean?] | ['up', string] | ['shift', boolean]
  | ['wheel', number, number] | ['swipe', number] | ['goto', number]
  /** Test-only: stand the figure at x (no input path does this). */
  | ['place', number];

/** Run a scenario: [frame index, action] pairs, with a fixed varied dt sequence. */
function run(frames: number, script: [number, Action][]) {
  const world = createWorld(STOPS);
  const proto = prototype(rng(7));
  const sim: Sim = createSim({ reduce: false, viewWidth: W, random: rng(7) });
  // Mixed frame times: 60 Hz, 120 Hz, a dropped frame, and the 0.033 clamp.
  const dts = [1 / 60, 1 / 60, 1 / 120, 1 / 60, 0.033, 1 / 60, 1 / 144, 0.025];
  for (let f = 0; f < frames; f++) {
    for (const [at, a] of script) {
      if (at !== f) continue;
      switch (a[0]) {
        case 'down': proto.keydown(a[1], !!a[2]); keyDown(sim, a[1], !!a[2], !!sim.keys.shift); break;
        // One intended difference: under an unfound float the port ignores Space's release (no
        // short hop), so a quick tap still reaches the rings; the prototype doesn't get that release.
        case 'up': if (!(a[1] === ' ' && underFloat(sim, world))) proto.keyup(a[1]); keyUp(sim, a[1], !!sim.keys.shift, world); break;
        // The prototype never sets keys.shift from events (see report); drive it directly.
        case 'shift': proto.setShift(a[1]); sim.keys.shift = a[1]; break;
        case 'wheel': proto.wheel(a[1], a[2]); wheel(sim, a[1], a[2]); break;
        case 'swipe': proto.swipe(a[1]); swipe(sim, a[1]); break;
        case 'goto': proto.goTo(a[1]); goTo(sim, world, a[1]); break;
        case 'place': proto.place(a[1]); sim.fig.x = a[1]; sim.auto = null; break;
      }
    }
    const dt = dts[f % dts.length];
    proto.step(dt);
    proto.inkStep(dt);
    step(sim, world, dt, W);
    stepInk(sim, world, dt);
    const p: Record<string, unknown> = proto.state();
    const m = {
      ...sim.fig, camX: sim.camX, camY: sim.camY, lead: sim.lead, flex: sim.flex, flexV: sim.flexV,
      wheelV: sim.wheelV, jumpT: sim.jumpT, jbuf: sim.jbuf, auto: sim.auto, dust: sim.dust,
      found: [...sim.found].join(),
      ink: sim.ink, ripT: sim.rip, gateSide: sim.gateSide,
    };
    for (const k of Object.keys(p)) {
      if (k === 'dust') continue;
      const a = p[k], b = m[k as keyof typeof m];
      if (typeof a === 'number' && typeof b === 'number') {
        assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)), `frame ${f}: ${k} prototype ${a} vs port ${b}`);
      } else assert.equal(b, a, `frame ${f}: ${k}`);
    }
    assert.deepEqual(m.dust, p.dust, `frame ${f}: dust`);
    // The line's shape (figure weight, landing flex, archway ripple) around the figure and the archway.
    for (const wx of [sim.fig.x - 60, sim.fig.x, sim.fig.x + 25, world.gate - 300, world.gate, world.gate + 420]) {
      const a = proto.dip(wx), b = dip(sim, wx);
      assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)), `frame ${f}: dip(${wx}) prototype ${a} vs port ${b}`);
    }
  }
  return sim;
}

test('first-load intro walk, then idle', () => {
  const s = run(400, []);
  // Autopilot lets go within 6px of 190, then the figure eases to a stop.
  assert.ok(s.fig.x > 170 && s.fig.x < 230, `intro ends near 190 (x=${s.fig.x})`);
  assert.ok(Math.abs(s.fig.vx) < 1, 'and stands still');
});

test('walk, stop, turn around', () => {
  run(300, [[10, ['down', 'ArrowRight']], [120, ['up', 'ArrowRight']], [150, ['down', 'a']], [220, ['up', 'a']]]);
});

test('run with Shift kicks up footstep dust', () => {
  const s = run(260, [[0, ['shift', true]], [0, ['down', 'd']], [200, ['up', 'd']], [200, ['shift', false]]]);
  assert.ok(s.fig.x > 600);
});

test('full jump, short hop, buffered jump on landing', () => {
  run(400, [
    [20, ['down', ' ']], [21, ['up', ' ']],            // tap released during the crouch: full jump
    [70, ['down', ' ']], [74, ['up', ' ']],            // released just after take-off: short hop
    [100, ['down', ' ']], [160, ['up', ' ']],          // hold: full jump
    [160, ['down', ' ']], [161, ['down', ' ', true]],  // pressed in the air: buffered, repeat ignored
    [170, ['up', ' ']],
    [250, ['down', 'ArrowRight']], [260, ['down', ' ']], [300, ['up', ' ']], [330, ['up', 'ArrowRight']],
  ]);
});

test('wheel, trackpad and swipe momentum', () => {
  run(300, [
    [5, ['wheel', 0, 40]], [6, ['wheel', 0, 60]], [7, ['wheel', 4, 120]],
    [80, ['wheel', -300, 10]], [81, ['wheel', -300, 10]],
    [160, ['swipe', 30]], [161, ['swipe', 25]], [162, ['swipe', -8]],
  ]);
});

test('autopilot travel and the left edge', () => {
  const s = run(500, [[0, ['goto', 3000]], [260, ['goto', -500]]]);
  const { minX } = createWorld(STOPS);
  assert.ok(s.fig.x >= minX && s.fig.x < minX + 60, `stops at the left edge (x=${s.fig.x})`);
});

test('jumping into a float finds it; walking under it does not', () => {
  const s1 = run(260, [[0, ['goto', 2600]]]);
  assert.equal(s1.found.size, 0, 'walking past');
  const s2 = run(120, [[0, ['place', 2460]], [20, ['down', ' ']], [60, ['up', ' ']]]);
  assert.ok(s2.found.has('married'), 'found by jumping');
  // Released just after take-off (the 0.07 s crouch ends at frame 23 here): the prototype's
  // short hop peaks below the rings, so under an unfound float the port makes it a full jump.
  const s3 = run(120, [[0, ['place', 2460]], [20, ['down', ' ']], [24, ['up', ' ']]]);
  assert.ok(s3.found.has('married'), 'a quick tap under the rings still finds them');
  // Away from the rings the short hop is unchanged: run() holds the port to the prototype's
  // capped jump frame by frame there.
  run(120, [[0, ['place', 2300]], [20, ['down', ' ']], [24, ['up', ' ']]]);
});

test('crossing the archway: ink fades, ripple runs both ways, dust on the way back', () => {
  const s = run(500, [
    [0, ['place', 3600]], [5, ['down', 'ArrowRight']], [90, ['up', 'ArrowRight']],   // into the past
    [200, ['down', 'ArrowLeft']], [300, ['up', 'ArrowLeft']],                         // back to the present
  ]);
  assert.equal(s.gateSide, -1);
  assert.ok(s.ink > 0.99, 'inked again on the design side');
});

test('crossing while airborne and at a run', () => {
  run(260, [[0, ['place', 3560]], [0, ['shift', true]], [2, ['down', 'd']], [12, ['down', ' ']], [60, ['up', ' ']], [140, ['up', 'd']]]);
});
