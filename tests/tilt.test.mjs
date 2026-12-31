import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advancePour, focusPour, liftPour, movePour, newPour, pourDuration, setFlow, touchPour,
} from '../src/game/pour.ts';

// The z-axis points out of the screen. 0° is face up on a table, 90° is
// upright portrait and 180° is face down. Roll lowers a side of the screen.
function orientation(pitch, roll = 0) {
  const p = pitch * Math.PI / 180;
  const r = roll * Math.PI / 180;
  return { x: Math.sin(r) * 9.81, y: -Math.sin(p) * Math.cos(r) * 9.81, z: -Math.cos(p) * Math.cos(r) * 9.81 };
}

function phone(pitch = 0, lean = 0) {
  const state = newPour();
  const cues = [];
  let sequence = 0;
  const send = (sample, duration = 400, dt = 20) => {
    for (let t = 0; t < duration; t += dt) {
      const cue = advancePour(state, Math.min(dt, duration - t), { ...sample, sequence: ++sequence });
      if (cue) cues.push(cue);
    }
  };
  const tip = (roll = lean, angle = pitch, duration, dt) => send(orientation(angle, roll), duration, dt);
  tip();
  return { state, tip, send, cues };
}

function tapJar(state) {
  touchPour(state, 100, 100);
  liftPour(state, false);
}

test('an upright phone pours immediately on entry and flat always stops, face up or down', () => {
  for (const start of [90, 82, 39, -90, 145]) {
    for (const flat of [0, 180]) {
      const { state, tip, cues } = phone(start);
      assert.ok(state.running && state.tilting);
      const before = state.elapsed;
      tip(0, flat, 500);
      assert.equal(state.running, false);
      assert.equal(state.flow, 0);
      assert.ok(state.elapsed - before < 250);
      const level = state.elapsed;
      tip(0, flat, 27_000);
      assert.equal(state.elapsed, level);
      assert.deepEqual(cues, []);
      tip();
      assert.ok(state.running && state.elapsed > level);
    }
  }
});

test('resting or wobbling on a table never starts a pour, and a single stray sample cannot start it', () => {
  for (const pitch of [0, 180]) {
    const { state, tip } = phone(pitch);
    for (let i = 0; i < 180; i++) tip(7 * Math.sin(i), pitch + 7 * Math.cos(i), 90);
    assert.equal(state.elapsed, 0);
    assert.equal(state.flowStarted, -1000);
    assert.equal(state.aim, 0);
  }
  const state = newPour();
  const sample = { ...orientation(90), sequence: 1 };
  for (let i = 0; i < 80; i++) advancePour(state, 20, sample);
  assert.equal(state.elapsed, 0);
  assert.equal(state.lastReading, -1);
});

test('each angle gives the same speed regardless of entry angle, increasing up to vertical', () => {
  for (const start of [0, 40, 90, 180]) {
    const { state, tip } = phone(start);
    let previous = 0;
    for (const angle of [20, 30, 45, 60, 90]) {
      tip(0, angle, 900);
      assert.ok(state.running);
      const level = state.elapsed;
      tip(0, angle, 1000);
      const speed = state.elapsed - level;
      assert.ok(speed > previous && speed <= 1000.01);
      if (angle === 20) assert.ok(speed < 710 && state.flow < 0.45);
      if (angle === 45) assert.ok(speed > 820 && speed < 910);
      if (angle === 90) assert.ok(speed > 999.99 && state.flow === 1);
      previous = speed;
    }
  }
});

test('settling near the pause angle does not start and stop the sound repeatedly', () => {
  const { state, tip } = phone();
  tip(0, 15, 1500);
  assert.equal(state.running, false);
  tip(0, 22);
  const start = state.flowStarted;
  for (let i = 0; i < 80; i++) tip(1, 15 + 2.5 * Math.sin(i), 110);
  assert.ok(state.running);
  assert.equal(state.flowStarted, start);
  assert.equal(state.flowStopped, -1000);
  tip(0, 8);
  assert.equal(state.running, false);
  const level = state.elapsed;
  tip(0, 16, 1800);
  assert.equal(state.elapsed, level);
  tip(0, 23);
  assert.ok(state.running);
});

test('side-to-side steering stays continuous through centre and works from either initial lean', () => {
  for (const dt of [8, 16, 25, 33, 50]) {
    for (const pitch of [30, 90]) {
      const { state, tip } = phone(pitch, -25);
      const start = state.flowStarted;
      for (let n = 0; n < 10; n++) {
        tip(0, pitch, 400, dt);
        assert.ok(Math.abs(state.sway) < 0.15);
        const side = n % 2 ? -1 : 1;
        tip(25 * side, pitch, 400, dt);
        assert.ok(state.sway * side > 0.85);
        assert.equal(state.flowStarted, start);
        assert.equal(state.flowStopped, -1000);
        if (pitch === 90) assert.equal(state.strength, 1);
      }
    }
  }
});

test('a sideways lift from a table pours and returns to rest on the table', () => {
  const { state, tip } = phone(0);
  tip(-30);
  assert.ok(state.running && state.aim < 0);
  const start = state.flowStarted;
  tip(30);
  assert.ok(state.running && state.aim > 0);
  assert.equal(state.flowStarted, start);
  tip();
  assert.equal(state.running, false);
});

test('a tap can pour on the table, and after a lift returning flat takes back control', () => {
  for (const firstTap of ['before sensor', 'on table']) {
    const { state, tip } = phone();
    if (firstTap === 'before sensor') Object.assign(state, newPour());
    tapJar(state);
    tip(0, 0, 2000);
    assert.ok(state.running && !state.tilting);
    assert.equal(state.strength, 1);
    const started = state.flowStarted;
    tip(0, 55);
    assert.equal(state.tilting, true);
    assert.equal(state.flowStarted, started);
    tip();
    assert.equal(state.running, false);
    assert.equal(state.flow, 0);
  }
});

test('a glass tap pauses even while upright until another tap or a fresh lift', () => {
  const { state, tip } = phone(90);
  tapJar(state);
  const level = state.elapsed;
  tip(20, 90, 5000);
  tip(-24, 45, 5000);
  assert.equal(state.elapsed, level);
  tapJar(state);
  tip();
  assert.ok(state.running && state.tilting);
  tapJar(state);
  tip(0, 0);
  assert.equal(state.running, false);
  tip();
  assert.ok(state.running && state.tilting);
});

test('touch temporarily steers a tilt and lifting after a long hold stays paused', () => {
  const { state, tip } = phone(45, 21);
  touchPour(state, 90, -30);
  movePour(state, 20, -32);
  tip(21, 45, 160);
  assert.ok(state.sway < 0.4 && state.aim < 0);
  assert.equal(liftPour(state, false), false);
  tip();
  assert.ok(state.running && state.sway > 0.85);
  touchPour(state, 90, 100);
  tip(21, 45, 380);
  liftPour(state, false);
  tip();
  assert.equal(state.running, false);
  tip(0, 0);
  tip(0, 80);
  assert.ok(state.running);
});

test('losing focus pauses and requires a new lift or tap after returning', () => {
  const { state, tip } = phone(90);
  assert.equal(focusPour(state, false), true);
  const level = state.elapsed;
  tip(5, 80, 60_000);
  focusPour(state, true);
  tip();
  assert.equal(state.elapsed, level);
  tip(0, 0);
  tip();
  assert.ok(state.running);
  focusPour(state, false);
  focusPour(state, true);
  tapJar(state);
  tip();
  assert.ok(state.running);
});

test('stale and invalid sensor samples stop tilt without disabling manual pouring', () => {
  const { state, tip, send } = phone(90);
  const sameReading = { ...orientation(90), sequence: state.sequence };
  for (let i = 0; i < 40; i++) advancePour(state, 20, sameReading);
  assert.equal(state.running, false);
  const stalled = state.elapsed;
  tip();
  assert.equal(state.elapsed, stalled);
  tip(0, 0);
  tip();
  assert.ok(state.running);
  for (const x of [0, NaN, Infinity, 40]) send({ x, y: 0, z: 0 });
  assert.equal(state.running, false);
  assert.equal(state.lastReading, -1);
  const paused = state.elapsed;
  setFlow(state, true);
  send({ x: 0, y: 0, z: 0 }, 2000);
  assert.equal(state.elapsed, paused + 2000);
});

test('steady upright flow takes twenty active seconds with one lid and one save at different sensor rates', () => {
  for (const dt of [8, 16, 33, 50, 200]) {
    const { state, tip, cues } = phone(0);
    tip(0, 90, pourDuration - 50, dt);
    assert.ok(state.running && state.elapsed < pourDuration);
    tip(0, 90, 650, dt);
    assert.equal(state.running, false);
    assert.equal(state.closed, false);
    tip(0, 0, 4000, dt);
    assert.deepEqual(cues, ['lid', 'collect']);
  }
});
