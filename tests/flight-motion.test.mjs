import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoveryLayers, flightEnd, flightImpact, flightPose, flightRest, revealFill } from '../src/ui/flightMotion.ts';
import { kitchenLayout, labelLayout } from '../src/ui/layout.ts';
import { pantryLayout } from '../src/ui/pantryLayout.ts';

function pathFor(width, height) {
  const { w, y } = kitchenLayout(width, height);
  const room = height - y;
  return { width: w, height: room, ...labelLayout(w, room), ...pantryLayout(w, room) };
}

test('the shelf and label controls take turns without overlapping text', () => {
  for (let t = 0; t <= flightEnd; t++) {
    const { entrance, controls, hide, returnJar } = discoveryLayers(t);
    const shelf = entrance * (1 - hide);
    assert.ok([shelf, controls, returnJar].every(a => a >= 0 && a <= 1));
    assert.ok(Math.min(shelf, controls) < 0.02);
    if (t >= 315 && t <= flightRest) {
      assert.equal(shelf, 1);
      assert.equal(controls + returnJar, 0);
    }
  }
  assert.equal(discoveryLayers(0).controls, 1);
  assert.equal(discoveryLayers(flightEnd).controls, 1);
  assert.equal(discoveryLayers(flightEnd).returnJar, 1);
});

test('the jar leaves its label position, clears the question mark and dives into the shelf', () => {
  const path = pathFor(390, 751);
  const { jar, centerY, targetX, targetY, width } = path;
  const pose = t => flightPose(t, path);
  const initial = pose(0);
  assert.equal(initial.x, width / 2);
  assert.equal(initial.y, centerY);
  assert.equal(initial.opacity, 1);
  assert.equal(initial.scaleX, 1);
  assert.equal(initial.scaleY, 1);
  const windup = pose(148);
  assert.ok(windup.scaleY < 1 && windup.scaleX > 1);
  assert.ok(Math.abs(windup.y + windup.scaleY * jar / 2 - (centerY + jar / 2)) < 2);
  const lift = pose(522);
  assert.ok(lift.y < centerY && lift.x > width * 0.69);
  // Keep enough time to see the target fully exposed before docking.
  for (let t = 420; t <= 740; t += 3) {
    const p = pose(t);
    const reach = jar * Math.max(p.scaleX, p.scaleY) * 0.55;
    assert.ok(Math.hypot(p.x - targetX, p.y - targetY) > reach + path.jarSize / 2);
  }
  const hit = pose(flightImpact);
  assert.equal(flightImpact, 950);
  assert.ok(Math.abs(hit.x - targetX) < 0.001);
  assert.ok(Math.abs(hit.y - targetY) < 0.001);
  assert.equal(hit.opacity, 0);
  assert.equal(flightPose(flightRest, path).opacity, 0);
});

test('the full motion envelope fits the usable screen, including every rotated corner', () => {
  for (const [w, h] of [[320, 548], [390, 751], [412, 892], [320, 1500], [834, 1194], [1366, 460]]) {
    const path = pathFor(w, h);
    for (let t = 0; t <= flightImpact; t++) {
      const p = flightPose(t, path);
      const c = Math.abs(Math.cos(p.angle * Math.PI / 180));
      const s = Math.abs(Math.sin(p.angle * Math.PI / 180));
      const dx = path.jar * (c * p.scaleX + s * p.scaleY) / 2;
      const dy = path.jar * (c * p.scaleY + s * p.scaleX) / 2;
      assert.ok(p.scaleX > 0 && p.scaleY > 0);
      assert.ok(p.x >= dx && p.x + dx <= path.width);
      assert.ok(p.y >= dy && p.y + dy <= path.height);
    }
  }
});

test('the colour wipe waits for impact and fills once even across skipped frames', () => {
  for (const hz of [30, 60, 90, 120]) {
    let fill = 0;
    for (let t = 0; t <= flightRest; t += 1000 / hz) {
      const next = revealFill(t);
      if (t <= flightImpact) assert.equal(next, 0);
      assert.ok(next >= fill && next <= 1);
      fill = next;
    }
    assert.equal(fill, 1);
  }
  assert.equal(revealFill(0), 0);
  assert.equal(revealFill(3500), 1);
});
