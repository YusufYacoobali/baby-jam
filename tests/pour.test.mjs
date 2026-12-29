import assert from 'node:assert/strict';
import { test } from 'node:test';
import { holdDuration, liftJar, remainingPour, tapDuration, tapLimit } from '../src/game/pour.ts';

test('a fresh tap finishes the pour but lifting a hold or cancelling snaps the stream', () => {
  assert.equal(liftJar(0, false), 'finish');
  assert.equal(liftJar(tapLimit - 1, false), 'finish');
  assert.equal(liftJar(tapLimit, false), 'pause');
  assert.equal(liftJar(500, false), 'pause');
  assert.equal(liftJar(0, true), 'pause');
  assert.equal(liftJar(500, true), 'pause');
});

test('resuming a pour takes precisely the remaining fraction for a tap or hold', () => {
  for (const auto of [false, true]) {
    const duration = auto ? tapDuration : holdDuration;
    assert.equal(remainingPour(0, auto), duration);
    assert.equal(remainingPour(0.5, auto), duration / 2);
    assert.equal(remainingPour(1, auto), 0);
    assert.equal(remainingPour(1.001, auto), 0);
  }
});
