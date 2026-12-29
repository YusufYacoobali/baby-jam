import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipes } from '../prototype/recipes.js';
import {
  allSmears, bodyPoint, fitStage, mouth, nextBeat, onBread, overToast, paintStroke, shuffleIndex,
  smears, spoonStart, stage, targetAt, wipe,
} from '../src/toast/stage.ts';

test('the spoon handle clears the lower edge on its first frame', () => {
  assert.ok(spoonStart.y > stage.spoon.y);
  assert.ok(spoonStart.y + 61 <= stage.height);
});

const hit = (x, y, crown = false) => targetAt({ x, y }, crown, stage.spoon);

test('Toast, jar and spoon all allow a tap-only first bite', () => {
  assert.equal(hit(mouth.x, mouth.y), 'toast');
  assert.equal(hit(stage.toast.x, stage.toast.y - 70), 'toast');
  assert.equal(hit(stage.jar.x + 45, stage.jar.y + 21), 'spoon');
  assert.equal(hit(stage.spoon.x, stage.spoon.y), 'spoon');
  assert.equal(hit(stage.spoon.x + 118, stage.spoon.y + 38), 'spoon');
  assert.equal(hit(16, 19), 'outside');
  assert.equal(overToast(mouth), true);
  assert.equal(overToast(stage.spoon), false);
});

test('touches follow the dancing bread but leave the spoon on the counter', () => {
  for (const pose of [
    { lift: 35, tilt: -0.19, stretch: 1.045 },
    { lift: 0, tilt: 0.08, stretch: 0.88 },
  ]) {
    for (const spot of smears) {
      const x = spot.x * (1.84 - pose.stretch * 0.84);
      const y = (spot.y - stage.toast.pivot) * pose.stretch;
      const p = {
        x: stage.toast.x + x * Math.cos(pose.tilt) - y * Math.sin(pose.tilt),
        y: stage.toast.y + stage.toast.pivot - pose.lift + x * Math.sin(pose.tilt) + y * Math.cos(pose.tilt),
      };
      const local = bodyPoint(p, pose);
      const brush = onBread(local);
      assert.ok(Math.hypot(brush.x - spot.x, brush.y - spot.y) < 1e-6);
      assert.equal(targetAt(p, true, stage.spoon, local), 'toast');
    }
    assert.equal(targetAt(stage.spoon, true, stage.spoon, bodyPoint(stage.spoon, pose)), 'spoon');
  }
});

test('a single press leaves a dab, fast strokes fill the gaps and new strokes stay separate', () => {
  const start = { x: -70, y: -60 };
  const first = paintStroke([], start, start);
  assert.deepEqual(first, [start]);
  const end = { x: 65, y: 43 };
  const line = paintStroke(first, start, end);
  assert.ok(line.length >= 12);
  for (let i = 1; i < line.length; i++) {
    const p = line[i], q = line[i - 1];
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) <= 20);
  }
  assert.equal(first.length, 1);
  const next = { x: -70, y: 60 };
  const separate = paintStroke(line, next, next);
  assert.equal(separate.length, line.length + 1);
  assert.deepEqual(separate.at(-1), next);
  assert.equal(paintStroke(separate, next, next), separate);
});

test('long scribbles have bounded memory and strokes stay on Toast', () => {
  assert.deepEqual(onBread({ x: -9999, y: 5123 }), { x: -75, y: 77 });
  assert.deepEqual(onBread({ x: 0, y: 0 }), { x: -75, y: -85 });
  let points = [];
  for (let i = 0; i < 500; i++) {
    const y = (i * 13) % 160 - 83;
    points = paintStroke(points, { x: -74, y }, { x: 74, y });
  }
  assert.ok(points.length > 100 && points.length <= 225);
});

test('a towel can clean three different spots, swipe across two at once or miss', () => {
  let visible = allSmears;
  for (const [i, spot] of smears.entries()) {
    const next = wipe(visible, spot, spot);
    assert.equal(visible ^ next, 1 << i);
    assert.equal(wipe(next, spot, spot), next);
    visible = next;
  }
  assert.equal(visible, 0);
  assert.equal(wipe(allSmears, { x: -72, y: 14 }, { x: 72, y: 14 }), 4);
  assert.equal(wipe(allSmears, { x: -66, y: -50 }, { x: 68, y: -35 }), allSmears);
  for (const spot of smears) {
    assert.equal(hit(spot.x + stage.toast.x, spot.y + stage.toast.y, true), 'toast');
  }
});

test('tapping in rhythm raises the next jump, clamped at four, with a fresh start after a pause', () => {
  assert.equal(nextBeat(-1, 0, 1), 1);
  assert.equal(nextBeat(0, 420, 1), 2);
  assert.equal(nextBeat(420, 841, 2), 3);
  assert.equal(nextBeat(841, 1260, 3), 4);
  assert.equal(nextBeat(1260, 1680, 4), 4);
  assert.equal(nextBeat(1680, 2480, 4), 1);
});

test('a completed crown shuffles through every other jam colour', () => {
  assert.equal(hit(228, 51), 'outside');
  assert.equal(hit(228, 51, true), 'crown');
  const total = recipes.length;
  for (let current = -1; current < total; current++) {
    const count = current === -1 ? total : total - 1;
    const options = Array.from({ length: count }, (_, i) => shuffleIndex(current, total, (i + 0.5) / count));
    assert.deepEqual(options, recipes.map(r => r.index).filter(i => i !== current));
  }
});

test('the complete tasting stage fits short phones and tablets', () => {
  for (const [width, height] of [[300, 320], [375, 485], [720, 910], [470, 250]]) {
    const { scale, x, y } = fitStage(width, height);
    assert.ok(scale > 0);
    assert.ok(x >= -1e-6 && y >= -1e-6);
    assert.ok(x + scale * stage.width <= width + 1e-6);
    assert.ok(y + scale * stage.height <= height + 1e-6);
  }
});
