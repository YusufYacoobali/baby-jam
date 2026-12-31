import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jarLanding, rewardDuration, rewardImpact, rewardMotion, rewardRebound } from '../src/ui/rewardMotion.ts';
import { kitchenLayout } from '../src/ui/layout.ts';

const rest = { x: 0, y: 0, rotation: 0, scale: 1 };
const distance = ({ x, y }) => Math.hypot(x, y);

test('the jar lands on both haptic beats and is at rest for the shelf flight', () => {
  const resting = { y: 0, angle: 0, scaleX: 1, scaleY: 1 };
  const hit = jarLanding(rewardImpact);
  const rebound = jarLanding(rewardRebound);
  assert.ok(jarLanding(rewardImpact - 80).y < -0.05);
  assert.ok(jarLanding(rewardImpact + 100).y < -0.02);
  assert.ok(hit.scaleY < rebound.scaleY && rebound.scaleY < 1);
  for (const pose of [hit, rebound]) {
    assert.ok(pose.scaleX > 1);
    // The foot of the glass sits 47% of the sprite below the centre.
    assert.ok(Math.abs(pose.y + 0.47 * pose.scaleY - 0.47) < 1e-6);
  }
  for (let t = 0; t < 900; t++) {
    const { angle, scaleX, scaleY } = jarLanding(t);
    assert.ok(Math.abs(angle) < 3 && scaleX > 0.96 && scaleY >= 0.875);
  }
  for (const t of [0, 900, rewardDuration, rewardDuration + 500, -1]) {
    assert.deepEqual(jarLanding(t), resting);
  }
});

test('the kitchen winds up, kicks once as the jar lands and settles before the flight', () => {
  assert.equal(rewardImpact, 360);
  assert.equal(rewardDuration, 3100);
  let previous = 0;
  for (const tier of [0, 1, 2]) {
    const at = t => rewardMotion(t, tier, 380);
    const hit = at(rewardImpact);
    assert.ok(distance(hit) > Math.max(6, previous));
    previous = distance(hit);
    assert.ok(at(300).scale > 1 && at(300).scale < hit.scale);
    assert.ok(hit.y > 0 && at(rewardImpact + 60).y < 0);
    let zoom = hit.scale;
    for (let t = 0; t < 920; t++) {
      const pose = at(t);
      assert.ok(distance(pose) <= distance(hit) && distance(pose) < 10);
      assert.ok(Math.abs(pose.rotation) < 0.3 && pose.scale >= 1 && pose.scale < 1.08);
      if (t <= 100) assert.deepEqual(pose, rest);
      if (t <= 350) assert.ok(distance(pose) < 3);
      if (t >= rewardImpact) {
        assert.ok(pose.scale <= zoom);
        zoom = pose.scale;
      }
      if (t >= 680) assert.ok(distance(pose) < 1);
    }
    for (const t of [920, 1200, rewardDuration, rewardDuration + 100, 0, -100]) {
      assert.deepEqual(at(t), rest);
    }
    assert.deepEqual(at(rewardImpact), hit);
  }
});

test('the hit survives every frame alignment at 60, 90 and 120 Hz', () => {
  for (const hz of [60, 90, 120]) {
    const interval = 1000 / hz;
    for (let offset = 0; offset < interval; offset += 0.1) {
      const before = rewardMotion(rewardImpact - offset, 1, 380);
      const after = rewardMotion(rewardImpact - offset + interval, 1, 380);
      assert.ok(Math.max(distance(before), distance(after)) > 6.4);
    }
  }
});

test('zoom covers all four corners on small phones, tall screens, tablets and split windows', () => {
  for (const [width, height] of [[320, 548], [390, 844], [412, 960], [320, 1500], [834, 1194], [1366, 460]]) {
    const { w } = kitchenLayout(width, height);
    for (let t = 100; t <= 920; t++) {
      const { x, y, rotation, scale } = rewardMotion(t, 2, w);
      assert.ok(Math.hypot(x, y) < Math.min(10, w * 0.025));
      // Undo the camera transform on each window corner. All four must
      // still land on the original image, even at maximum displacement.
      const a = rotation * Math.PI / 180;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const dx = sx * width / 2 - x;
        const dy = sy * height / 2 - y;
        assert.ok(Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= width * scale / 2);
        assert.ok(Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) <= height * scale / 2);
      }
    }
  }
});
