import assert from 'node:assert/strict';
import { test } from 'node:test';
import { holdDuration, lidPose, liftJar, remainingPour, tapDuration, tapLimit } from '../src/game/pour.ts';
import { kitchenLayout, mashLayout } from '../src/ui/layout.ts';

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

test('the lid lands on the counter and rebounds inside the usable screen', () => {
  assert.ok(lidPose(1.14).y < lidPose(1).y);
  assert.equal(lidPose(0).scale, 1);
  for (const [width, height] of [[320, 472], [375, 647], [393, 759], [412, 855], [1180, 776]]) {
    const { w, y } = kitchenLayout(width, height);
    const { jar, jarTop } = mashLayout(w, height - y);
    for (let step = 0; step <= 130; step++) {
      const pose = lidPose(step / 100);
      const a = pose.degrees * Math.PI / 180;
      // The cloth and its outline occupy [9, 191] x [9, 89] in the 200-unit SVG.
      for (const sx of [9, 191]) for (const sy of [9, 89]) {
        const dx = (sx / 200 - 0.5) * pose.scale;
        const dy = (sy / 200 - 0.5) * pose.scale;
        const x = w / 2 + jar * (pose.x + dx * Math.cos(a) - dy * Math.sin(a));
        const bottom = y + jarTop + jar * (0.5 + pose.y + dx * Math.sin(a) + dy * Math.cos(a));
        assert.ok(x >= 0 && x <= w);
        assert.ok(bottom > y && bottom < height - 2);
      }
    }
  }
});
