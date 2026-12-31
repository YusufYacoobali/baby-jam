import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advancePour, focusPour, liftPour, movePour, newPour, pourDuration, setFlow, touchPour,
} from '../src/game/pour.ts';

// Rotate gravity from any resting pitch. Forward/back motion changes pitch,
// while roll tips either edge toward the floor.
function orientation(pitch, roll = 0) {
  const p = pitch * Math.PI / 180;
  const r = roll * Math.PI / 180;
  return { x: Math.sin(r) * 9.81, y: -Math.sin(p) * Math.cos(r) * 9.81, z: -Math.cos(p) * Math.cos(r) * 9.81 };
}

function phone(pitch = 45, lean = 0) {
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

test('a flat, slanted or upright phone waits at rest, then pours and steers either way', () => {
  for (const pitch of [0, 42, 90, 105]) {
    for (const lean of [-6, 0, 8]) {
      for (const side of [-1, 1]) {
        const { state, tip } = phone(pitch, lean);
        for (let n = 0; n < 40; n++) tip(lean + 3 * Math.sin(n), pitch + 3 * Math.cos(n), 130);
        assert.equal(state.elapsed, 0);
        tip(lean + 25 * side);
        assert.equal(state.tilting, true);
        assert.equal(state.running, true);
        assert.ok(state.sway * side > 0.85);
        assert.ok(state.elapsed > 200 && state.elapsed <= 400);
        tip();
        const level = state.elapsed;
        assert.equal(state.running, false);
        tip(lean, pitch, 22_000);
        assert.equal(state.elapsed, level);
        assert.equal(state.flow, 0);
      }
    }
  }
});

test('pitch away from upright starts a pour and a deeper tip makes a thicker, faster stream', () => {
  for (const [pitch, side] of [[0, -1], [53, -1], [135, 1]]) {
    const { state, tip } = phone(pitch);
    tip(0, pitch + 10 * side, 800);
    assert.ok(state.flow > 0.65 && state.flow < 0.85);
    assert.equal(state.sway, 0);
    const first = state.elapsed;
    tip(0, pitch + 30 * side, 800);
    assert.equal(state.flow, 1);
    assert.ok(state.elapsed - first > first);
    tip(0, pitch + 6 * side, 800);
    assert.equal(state.running, true, 'the hysteresis band should keep flowing');
    tip();
    assert.equal(state.running, false);
  }
});

test('raising a quiet phone to portrait stays quiet, then the old slant pours again', () => {
  for (const pitch of [0, 35, 48, 60, 65]) {
    const { state, tip } = phone(pitch);
    for (let p = pitch; p < 90; p++) tip(4, p, 60);
    tip(0, 90);
    assert.equal(state.flowStarted, -1000);
    assert.equal(state.elapsed, 0);
    tip();
    assert.ok(state.running && state.tilting);
    tip(0, 90);
    assert.equal(state.running, false);
  }
});

test('entry near portrait tolerates jitter, then a deliberate 20° tilt pours in either direction', () => {
  for (const pitch of [70, 72, 74, 76]) {
    for (const lean of [-8, 0, 8]) {
      const { state, tip } = phone(pitch, lean);
      for (let n = 0; n < 60; n++) tip(lean + 3 * Math.cos(n / 5), pitch + 3 * Math.sin(n / 5), 120);
      tip(0, 90);
      assert.equal(state.elapsed, 0);
      for (const forward of [70, 110]) {
        tip(0, forward);
        assert.ok(state.running);
        tip(0, 90);
        assert.equal(state.running, false);
      }
    }
  }
});

test('upright stops a flowing phone, holds the fill through hand tremor and resumes on a fresh tip', () => {
  for (const pitch of [35, 60, 90]) {
    for (const dt of [8, 16, 25, 40, 50]) {
      const { state, tip, cues } = phone(pitch);
      tip(23, pitch, 2200, dt);
      assert.ok(state.running);
      const before = state.elapsed;
      tip(4, 78, 450, dt);
      assert.equal(state.running, false);
      assert.ok(state.elapsed - before < 400);
      const level = state.elapsed;
      for (let n = 0; n < 250; n++) tip(8 * Math.sin(n), 80 + 8 * Math.cos(n), 100, dt);
      assert.equal(state.elapsed, level);
      assert.equal(state.flow, 0);
      assert.deepEqual(cues, []);
      tip(0, 60, 550, dt);
      assert.ok(state.running && state.elapsed > level);
      tip(0, 60, 22000, dt);
      assert.deepEqual(cues, ['lid', 'collect']);
    }
  }
});

test('a slow lift out of a side pour brakes on the way up and never starts a second stream', () => {
  const { state, tip } = phone(40);
  tip(-25);
  const start = state.flowStarted;
  for (let p = 40; p <= 55; p++) tip(1, p, 55);
  assert.equal(state.running, false);
  const level = state.elapsed;
  for (let p = 56; p <= 91; p++) tip(-1, p, 55);
  assert.equal(state.elapsed, level);
  assert.equal(state.flowStarted, start);
});

test('raising a tap-started pour stops it, but tapping while upright still pours', () => {
  for (const pitch of [35, 52, 65, 72]) {
    const { state, tip } = phone(pitch);
    touchPour(state, 100, 120);
    liftPour(state, false);
    tip();
    assert.ok(state.running);
    assert.equal(state.tilting, false);
    tip(1, 75, 500);
    assert.equal(state.running, false);
    const level = state.elapsed;
    tip(0, 90, 2000);
    assert.equal(state.elapsed, level);
    touchPour(state, 100, 120);
    liftPour(state, false);
    tip(2, 87, 2000);
    assert.equal(state.elapsed, level + 2000);
    tip(-23, 90);
    assert.ok(state.sway < -0.85);
    tip(2, 90);
    assert.equal(state.running, false);
  }
});

test('lifting also stops a pour tapped just before the first gravity reading', () => {
  const state = newPour();
  touchPour(state, 100, 120);
  liftPour(state, false);
  for (let i = 1; i <= 20; i++) advancePour(state, 20, { ...orientation(72), sequence: i });
  assert.ok(state.running);
  for (let i = 21; i <= 46; i++) advancePour(state, 20, { ...orientation(90), sequence: i });
  assert.equal(state.running, false);
  assert.equal(state.flow, 0);
});

test('a short rock through portrait steers both ways without restarting audio', () => {
  for (const dt of [8, 16, 25, 33, 50]) {
    const { state, tip } = phone(90);
    tip(16, 90, 400, dt);
    assert.ok(state.running);
    const start = state.flowStarted;
    for (let n = 0; n < 12; n++) {
      tip(0, 90, 100, dt);
      const side = n % 2 ? 1 : -1;
      tip(16 * side, 90, 400, dt);
      assert.ok(state.sway * side > 0.65);
      assert.equal(state.flowStarted, start);
      assert.equal(state.flowStopped, -1000);
    }
  }
});

test('crossing the resting angle while rocking does not restart the ribbon or sound', () => {
  const { state, tip } = phone();
  tip(-24);
  const first = state.flowStarted;
  for (let n = 0; n < 30; n++) {
    tip(0, 45, 100);
    const side = n % 2 ? -1 : 1;
    tip(24 * side, 45, 400);
    assert.ok(state.sway * side > 0.85);
    assert.equal(state.flowStarted, first);
    assert.equal(state.flowStopped, -1000);
  }
});

test('a stream touch temporarily steers a tilt, a glass tap pauses even if still tilted', () => {
  const { state, tip } = phone();
  tip(21);
  touchPour(state, 90, -30);
  movePour(state, 20, -32);
  tip(21, 45, 160);
  assert.ok(state.sway < 0.4 && state.aim < 0);
  assert.equal(liftPour(state, false), false);
  tip();
  assert.equal(state.running, false, 'brushing the stream should not latch the pour');
  tip(-26);
  touchPour(state, 96, 80);
  assert.equal(liftPour(state, false), true);
  const level = state.elapsed;
  tip(-26, 45, 5000);
  assert.equal(state.elapsed, level);
  tip();
  tip(21);
  assert.equal(state.tilting, true);
  touchPour(state, 90, 100);
  tip(21, 45, 380);
  liftPour(state, false);
  tip(21);
  assert.equal(state.running, false, 'lift after a hold should stay paused');
  touchPour(state, 90, 100);
  liftPour(state, false);
  tip();
  assert.equal(state.running, true, 'manual pour keeps going on a flat surface');
  assert.equal(state.tilting, false);
  assert.equal(state.strength, 1);
});

test('hidden or disconnected sensors cannot keep filling or resume at an old angle', () => {
  const { state, tip, send } = phone();
  tip(24);
  assert.equal(focusPour(state, false), true);
  const before = state.elapsed;
  tip(-20, 80, 60_000);
  focusPour(state, true);
  tip(-20, 80);
  assert.equal(state.elapsed, before);
  tip(8, 80);
  assert.equal(state.running, false, 'a slightly tilted portrait phone is still a resting pose');
  tip(21, 80);
  assert.ok(state.running);
  const sameReading = { ...orientation(80, 21), sequence: state.sequence };
  for (let i = 0; i < 40; i++) advancePour(state, 20, sameReading);
  assert.equal(state.running, false);
  const stalled = state.elapsed;
  tip(24, 0);
  assert.equal(state.elapsed, stalled);
  for (const x of [0, NaN, Infinity, 40]) send({ x, y: 0, z: 0 });
  assert.equal(state.elapsed, stalled);
  assert.equal(state.lastReading, -1);
  setFlow(state, true);
  send({ x: 0, y: 0, z: 0 }, 2000);
  assert.equal(state.elapsed, stalled + 2000);
});

test('steady motion fills once in about 20 seconds at different sensor rates', () => {
  for (const dt of [8, 16, 33, 50, 200]) {
    const { state, tip, cues } = phone();
    tip(23, 45, pourDuration - 50, dt);
    assert.equal(state.closed, false);
    assert.ok(state.elapsed < pourDuration);
    tip(23, 45, 650, dt);
    assert.equal(state.running, false);
    assert.equal(state.closed, false);
    tip(-25, 45, 4000, dt);
    assert.deepEqual(cues, ['lid', 'collect']);
  }
});
