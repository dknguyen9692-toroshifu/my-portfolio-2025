// The painted walk without its pictures: that every stop has a painted place and the words are in
// the right spots, and that walking, running, the wedding, sitting and going in at doors work frame by frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AT, END, fromMap, groundAt, LENGTH, PLACES, standAt, START, toMap, type Stop, type StopType, WED } from '../src/walk/places.ts';
import { begin, stretch, comeOut, createWalker, DOOR, goIn, jump, PACE, REST, step, TALL, type Screen, type Walker } from '../src/walk/walker.ts';
import people from '../src/walk/data/people.json' with { type: 'json' };

// id, type and x of every stop, as line.yaml has them
const yaml = readFileSync(new URL('../src/content/line.yaml', import.meta.url), 'utf8');
const stops: Stop[] = [...yaml.matchAll(/^- id: (\S+)\n {2}type: (\w+)\n {2}x: (\d+)/gm)].map((m) => ({ id: m[1], type: m[2] as StopType, x: Number(m[3]), title: m[1] }));
const byId = (id: string) => stops.find((s) => s.id === id)!;

const DT = 1 / 60;
const FREE: [number, number] = [START - 330, END];
const screen: Screen = { W: 1440, H: 900, U: 900 / 1080, view: 1728, cam0: START - 0.7 * 1728, wide: true };
const run = (w: Walker, s: number, each?: (w: Walker) => void) => { for (let i = 0; i < s / DT; i++) { step(w, DT, screen, FREE); each?.(w); } };
const walking = (x = START): Walker => { const w = createWalker(false); w.on = true; w.x = x; return w; };

test('every stop has a painted place, and every place a stop', () => {
  assert.ok(stops.length >= 15);
  assert.deepEqual(stops.map((s) => s.id).sort(), Object.keys(PLACES).sort());
  assert.equal(byId('start').x, START);
  assert.equal(byId('contact').x, END);
  for (const s of stops) {
    assert.equal(s.type === 'door', PLACES[s.id].door !== undefined, `${s.id}: door`);
    if (s.type === 'door') assert.ok(Math.abs(standAt(s) - s.x) < PLACES[s.id].reach, `${s.id}: its words show at its door`);
  }
});

test('two stops never show their words at once', () => {
  const sorted = stops.filter((s) => s.type !== 'start').sort((a, b) => a.x - b.x);
  sorted.slice(1).forEach((b, i) => {
    const a = sorted[i];
    assert.ok(a.x + PLACES[a.id].reach <= b.x - PLACES[b.id].reach, `${a.id} and ${b.id}`);
  });
});

test('the map puts him on each stop\'s dot, and a click on a dot comes back to it', () => {
  for (const s of stops) {
    assert.ok(Math.abs(toMap(standAt(s), stops) - PLACES[s.id].map) < 0.01, s.id);
    assert.ok(Math.abs(fromMap(PLACES[s.id].map, stops) - standAt(s)) < 1, s.id);
  }
});

test('the path is painted all the way, with no steps in it', () => {
  for (let x = 0; x < LENGTH; x += 20) assert.ok(Math.abs(groundAt(x + 20) - groundAt(x)) < 14, `at ${x}`);
});

test('setting off, he walks to the first stop and stays there', () => {
  const w = createWalker(false);
  w.cam = screen.cam0;
  begin(w, screen, byId('now').x);
  run(w, 4);
  assert.ok(Math.abs(w.x - byId('now').x) < 20, `at ${w.x}`);
  assert.equal(w.v, 0);
});

test('his feet never slip: the stride covers the ground he does', () => {
  const w = walking();
  w.keys.ArrowRight = true;
  run(w, 1);
  const [x, phase] = [w.x, w.phase];
  run(w, 2);
  const stride = ((2 * people.stride) / 0.58) * TALL;
  assert.ok(Math.abs((w.phase - phase) * stride * stretch(w.v) - (w.x - x)) < 0.5);
  assert.ok(Math.abs(w.v - PACE.RUN) < 1, 'he runs without being asked');
});

test('sent somewhere, on or back, he runs there and stops, the dogs with him', () => {
  for (const dir of [1, -1]) {
    const w = walking(5000);
    w.dogs.forEach((d) => { d.x = 4940; });
    w.goal = 5000 + dir * 900;
    run(w, 1);
    assert.ok(Math.abs(w.v * dir - PACE.RUN) < 2, `${w.v}`);
    run(w, 4);
    assert.equal(w.v, 0);
    assert.ok(Math.abs(w.x - 5000 - dir * 900) < 20, `${w.x}`);
    assert.ok(w.dogs.every((d) => Math.abs(d.x - w.x) < 160), 'the dogs keep up');
  }
  assert.equal(stretch(PACE.WALK), 1);
  // on the ground for .35 of a running stride, a foot goes back .42 of his height: near enough what he covers
  const cover = (PACE.RUN * 0.35) / (PACE.RUN / (((2 * people.stride) / 0.58) * TALL * stretch(PACE.RUN)));
  assert.ok(Math.abs(cover - 0.42 * TALL) < 3, `${cover}`);
});

test('he waits at the edge of a stretch whose pictures have not arrived', () => {
  const w = walking(5000);
  w.keys.ArrowRight = w.keys.Shift = true;
  for (let i = 0; i < 300; i++) step(w, DT, screen, [START, 5200]);
  assert.equal(w.x, 5200);
});

test('the wedding begins as he reaches the bride, from either side, and ends when he has gone', () => {
  for (const dir of [1, -1]) {
    const w = walking(AT.BRIDE - dir * 600);
    w.keys[dir > 0 ? 'ArrowRight' : 'ArrowLeft'] = true;
    run(w, 1);
    assert.equal(w.wed, false);
    let at = 0;
    let worn = 0;
    run(w, 2, () => { if (w.wed && !at) { at = w.x; worn = w.suit; } });
    assert.ok(Math.abs(at - AT.BRIDE) <= WED.MEET, `${at}`);
    assert.equal(worn, 1);
    run(w, 4);
    assert.deepEqual([w.wed, w.suit], [false, 0]);
  }
  const fast = walking(AT.BRIDE - 500);
  fast.keys.ArrowRight = fast.keys.Shift = true;
  let seen = false;
  run(fast, 1.5, () => { seen ||= fast.wed; });
  assert.ok(seen, 'running past counts too');
});

test('he changes into his tuxedo passing the tree before the wedding, and out of it passing the maple after', () => {
  for (const [from, key, start, done] of [[7600, 'ArrowRight', 7815, 8060], [9300, 'ArrowLeft', 9080, 8830]] as const) {
    const w = walking(from);
    w.keys[key] = true;
    let changing = 0;
    run(w, 9, () => {
      if (key === 'ArrowRight' ? w.x < start : w.x > start) assert.equal(w.suit, 0);
      if (key === 'ArrowRight' ? w.x > done && w.x < WED.OFF[0] : w.x < done && w.x > WED.ON[1]) assert.equal(w.suit, 1);
      if (w.suit > 0.05 && w.suit < 0.95) changing++;
    });
    assert.equal(w.suit, 0);
    assert.ok(changing > 20, `gradually: ${changing}`);
  }
});

test('turning round takes him and the dogs through facing us, a little at a time', () => {
  const w = walking(3000);
  w.keys.ArrowRight = true;
  run(w, 6); // long enough for the dogs to catch up
  assert.equal(w.turn, 1);
  w.keys = { ArrowLeft: true };
  const him: number[] = [];
  const dog: number[] = [];
  run(w, 1.5, () => { him.push(w.turn); dog.push(w.dogs[0].turn); });
  for (const seen of [him, dog]) {
    assert.equal(seen.at(-1), -1);
    assert.ok(seen.filter((v) => Math.abs(v) < 0.95).length >= 14, 'not all at once');
  }
});

test('Shift sprints, with an arrow or alone the way he is facing, and he stands still at the end', () => {
  for (const [keys, dir] of [[{ Shift: true }, 1], [{ Shift: true, ArrowLeft: true }, -1]] as const) {
    const w = walking(5000);
    w.keys = { ...keys };
    run(w, 1.5);
    assert.ok(w.v * dir > PACE.SPRINT * 0.95, `${w.v}`);
    w.keys = {};
    run(w, 1);
    assert.equal(w.v, 0);
  }
  const w = walking(END - 100);
  w.keys = { Shift: true };
  run(w, 2);
  assert.deepEqual([w.x, w.v, w.front], [END, 0, 1]);
});

test('he jumps anywhere, once at a time, and lands where he was', () => {
  for (const x of [1600, 5000, 12500, 18000, END]) {
    const w = walking(x);
    run(w, 0.5);
    jump(w);
    let top = 0;
    run(w, 0.3, () => { top = Math.max(top, w.y); jump(w); });
    run(w, 1);
    assert.ok(top > 50 && top < 90, `${top}`);
    assert.deepEqual([w.y, w.x], [0, x]);
  }
});

test('the corgis wait at the house, bark as he comes, and only follow once he has passed', () => {
  const w = walking(START);
  const home = w.dogs.map((d) => d.x);
  w.keys.ArrowRight = true;
  let barks = 0;
  run(w, 8, () => {
    if (w.x > AT.FAMILY) return;
    assert.deepEqual(w.dogs.map((d) => d.x), home);
    if (w.dogs.some((d) => d.bark)) barks++;
  });
  assert.ok(barks > 10, `${barks}`);
  assert.ok(w.x > AT.FAMILY + 300 && w.dogs.every((d) => w.x - d.x > 40 && w.x - d.x < 200), 'with him now');
  w.keys = { ArrowLeft: true };
  run(w, 12);
  assert.ok(w.dogs.every((d, i) => Math.abs(d.x - home[i]) < 30), 'and home again on the way back');
});

test('sent somewhere, he runs there and stops without stepping back', () => {
  for (const far of [40, 150, 900]) {
    const w = walking(5000);
    w.goal = 5000 + far;
    let back = false;
    run(w, 6, () => { back ||= w.v < 0; });
    assert.deepEqual([back, w.v], [false, 0]);
    assert.ok(Math.abs(w.x - 5000 - far) < 12, `${w.x}`);
  }
});

test('running, he stays put on the screen and the dogs stay close', () => {
  const w = walking(3000);
  const phone: Screen = { W: 390, H: 844, U: 844 / 1080, view: 499, cam0: START - 0.64 * 499, wide: false };
  w.since = -9;
  w.cam = 3000 - 0.44 * phone.view;
  w.dogs.forEach((d) => { d.x = 2900; });
  w.keys.ArrowRight = true;
  for (let i = 0; i < 8 / DT; i++) step(w, DT, phone, FREE);
  const at = (w.x - w.cam) / phone.view;
  assert.ok(at > 0.4 && at < 0.58, `${at}`);
  assert.ok(w.dogs.every((d) => w.x - d.x < 200), `${w.dogs.map((d) => w.x - d.x)}`);
});

test('at the end of the line he turns to face us, and stays that way', () => {
  const w = walking(END - 300);
  w.goal = END;
  run(w, 4);
  assert.equal(w.front, 1);
  run(w, REST.SIT + 2);
  assert.deepEqual([w.front, w.back, w.sit], [1, 0, 0]);
  w.keys.ArrowLeft = true;
  run(w, 0.6);
  assert.equal(w.front, 0);
});

test('standing still he turns to the view, then sits; a step stands him up', () => {
  const w = walking(3000);
  run(w, REST.LOOK - 1);
  assert.equal(w.back, 0);
  run(w, REST.SIT + 2 - REST.LOOK + 1);
  assert.deepEqual([w.back, w.sit], [1, 1]);
  w.keys.ArrowLeft = true;
  run(w, 0.6);
  assert.deepEqual([w.back, w.sit], [0, 0]);
  assert.ok(w.v < 0);
});

test('a door: he walks to it, turns to it, and the page changes once', () => {
  const w = walking(5000);
  const x = standAt(byId('tiktok'));
  goIn(w, 'tiktok', x);
  let left = 0;
  let inside = 0;
  for (let i = 0; i < 10 / DT; i++) {
    if (step(w, DT, screen, FREE)) left++;
    if (w.enter?.stage === 'inside' && !left) inside += DT;
  }
  assert.equal(left, 1);
  assert.ok(Math.abs(w.x - x) < 2);
  assert.equal(w.back, 1);
  assert.ok(Math.abs(inside - DOOR.LEAVE) < 0.05, `${inside}`);
});

test('coming back out he stands at the same door, and the light fades', () => {
  const w = createWalker(false);
  const x = standAt(byId('salesforce'));
  comeOut(w, screen, x);
  assert.deepEqual([w.x, w.out, w.enter], [x, 1, null]);
  run(w, DOOR.OUT + 0.1);
  assert.equal(w.out, 0);
  assert.equal(w.x, x);
  const still = createWalker(true);
  comeOut(still, screen, x);
  assert.equal(still.out, 0, 'no zoom with reduced motion');
});
