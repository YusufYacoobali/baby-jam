import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipes } from '../prototype/recipes.js';
import {
  discoveryLayers, flightCanvasHeight, flightEnd, flightImpact, flightPose, flightRest, revealFill,
} from '../src/ui/flightMotion.ts';
import { kitchenLayout, labelLayout } from '../src/ui/layout.ts';
import { pantryLayout, scrollOffset, shelfLock } from '../src/ui/pantryLayout.ts';

function pathFor(width, height, index = 0) {
  const { w, y } = kitchenLayout(width, height);
  const room = height - y;
  const previous = index < recipes.length / 2 ? recipes.length - 1 : 0;
  return { width: w, height: room, ...labelLayout(w, room), ...pantryLayout(w, room, index, recipes.length, previous) };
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

test('the jar leaves its label position and waits for the shelf to lock before diving', () => {
  const path = pathFor(390, 751);
  const { jar, centerY, width } = path;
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
  const lift = pose(shelfLock);
  assert.ok(lift.y < centerY && lift.x > width * 0.69);
  assert.ok(pose(shelfLock + 90).x >= lift.x);
  assert.ok(pose(shelfLock + 90).y <= lift.y);
  assert.equal(flightImpact, 1250);
  assert.equal(flightRest, 2340);
  assert.equal(flightEnd, 2720);
});

test('all 41 slots stay clear at handoff, receive a direct hit and fit the animation surface', () => {
  for (const [w, h] of [[320, 548], [390, 751], [412, 892], [320, 1500], [834, 1194], [1366, 460]]) {
    for (const { index } of recipes) {
      const path = pathFor(w, h, index);
      const { targetX, targetY, jarSize, mysterySize, mysteryY, col, width } = path;
      const surface = flightCanvasHeight(path);
      assert.ok(surface >= targetY + jarSize && surface <= path.height);
      assert.equal(scrollOffset(shelfLock, path), path.offset);
      const held = flightPose(shelfLock, path);
      assert.ok(col === 2 ? held.x < width * 0.4 : held.x > width * 0.6);
      const hit = flightPose(flightImpact, path);
      assert.ok(Math.abs(hit.x - targetX) < 0.001 && Math.abs(hit.y - targetY) < 0.001);
      assert.equal(hit.opacity, 0);
      assert.equal(flightPose(flightRest, path).opacity, 0);
      for (let t = 0; t <= flightImpact; t += 4) {
        const p = flightPose(t, path);
        const c = Math.abs(Math.cos(p.angle * Math.PI / 180));
        const s = Math.abs(Math.sin(p.angle * Math.PI / 180));
        const dx = path.jar * (c * p.scaleX + s * p.scaleY) / 2;
        const dy = path.jar * (c * p.scaleY + s * p.scaleX) / 2;
        assert.ok(p.scaleX > 0 && p.scaleY > 0);
        assert.ok(p.x >= dx && p.x + dx <= width);
        assert.ok(p.y >= dy && p.y + dy <= surface);
        // Leave the title and collection tally clear while hovering.
        if (t >= 530 && t <= 890) assert.ok(p.y - dy > path.heading * 0.83);
        if (t >= shelfLock && t <= shelfLock + 220) {
          // A pulsing silhouette can reach 110% of its original size.
          assert.ok(Math.abs(p.x - targetX) > dx + mysterySize * 0.55 ||
            Math.abs(p.y - mysteryY) > dy + mysterySize * 0.55);
        }
      }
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
