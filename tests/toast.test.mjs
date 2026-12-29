import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipes } from '../prototype/recipes.js';
import { accents, bodyPoint, bubblePoint, curlAt, curls, fitStage, invitation, mouth, overToast, shuffleIndex, spoonStart, stage, targetAt } from '../src/toast/stage.ts';

test('each tasting hint appears once, follows its recipe and clears on contact', () => {
  for (const { ids } of recipes) {
    assert.deepEqual(invitation(ids, -1), { id: -1, amount: 0 });
    ids.forEach((id, i) => {
      const moment = invitation(ids, i + 0.13);
      assert.equal(moment.id, id);
      assert.ok(moment.amount > 0.99);
      assert.equal(invitation(ids, i + 0.28).amount, 0);
      assert.ok(Math.abs(accents[id].x) + 28 < stage.width / 2);
      assert.ok(stage.toast.y + accents[id].y > 28);
    });
    assert.deepEqual(invitation(ids, ids.length), { id: -1, amount: 0 });
  }
});

test('the spoon handle clears the lower edge on its first frame', () => {
  assert.ok(spoonStart.y > stage.spoon.y);
  assert.ok(spoonStart.y + 61 <= stage.height);
});

const hit = (x, y, ids = [], crown = false, bubble = 0) =>
  targetAt({ x, y }, ids, crown, bubble, stage.spoon);

test('the moving glint points at its own touch target on every face', () => {
  for (const { ids, name } of recipes) {
    for (const id of ids) {
      const { x, y } = accents[id];
      for (const rise of [0, 2.5, 5]) {
        const bubble = ids.includes(4) ? 1 : 0;
        assert.equal(hit(stage.toast.x + x, stage.toast.y + y - rise, ids, true, bubble),
          id, name + ' fruit ' + id);
      }
    }
  }
});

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

test('every face retains independent, tappable features in all 41 combinations', () => {
  for (const { ids, name } of recipes) {
    for (const side of [-1, 1]) {
      const points = [
        [56, 14], [41, -23], [20, 9], [-24 * side, -80], [0, 27], [110, -39],
      ];
      for (const id of ids) {
        const [x, y] = points[id];
        const actual = hit(stage.toast.x + x * side, stage.toast.y + y, ids, true);
        assert.equal(actual, id, name + ' fruit ' + id);
      }
    }
  }
});

test('pulling a grape selects the nearest curl on each side of the bunch', () => {
  curls.forEach(({ x, y }, i) => {
    const point = { x: stage.toast.x + x, y: stage.toast.y + y };
    assert.equal(hit(point.x, point.y, [3]), 3);
    assert.equal(curlAt(point), i);
  });
});

test('touches follow Toast’s moving face but leave props on the counter', () => {
  const pose = { lift: 22, tilt: -0.12, stretch: 1.055 };
  const gaze = { x: -0.8, y: 0.3 };
  const x = (56 + gaze.x * 8) * (1.84 - pose.stretch * 0.84);
  const y = (14 + gaze.y * 6 - stage.toast.pivot) * pose.stretch;
  const p = {
    x: stage.toast.x + x * Math.cos(pose.tilt) - y * Math.sin(pose.tilt),
    y: stage.toast.y + stage.toast.pivot - pose.lift + x * Math.sin(pose.tilt) + y * Math.cos(pose.tilt),
  };
  const target = point => targetAt(point, [0, 1, 4], true, 1, stage.spoon, bodyPoint(point, pose), gaze);
  assert.equal(target(p), 0);
  assert.equal(target(stage.spoon), 'spoon');
  assert.equal(target(bubblePoint(1)), 'bubble');
});

test('a flying bubble can be popped over Toast and the uncovered lips still work', () => {
  const ids = [0, 4];
  for (const t of [0.2, 0.5, 0.85, 1]) {
    const { x, y } = bubblePoint(t);
    assert.equal(hit(x, y, ids, true, t), 'bubble');
    assert.ok(x > 39 && y > 39);
  }
  assert.equal(hit(mouth.x, mouth.y, ids, true, 0), 4);
  assert.equal(hit(mouth.x, mouth.y, ids, true, 1), 4);
});

test('grape bubbles pop by touching the trailing pearls without covering the left pear ear', () => {
  for (const t of [0.45, 0.7, 1]) {
    const b = bubblePoint(t);
    assert.equal(hit(b.x - 14, b.y + 61, [0, 3, 4], true, t), 'bubble');
    assert.notEqual(hit(b.x - 14, b.y + 61, [0, 4], true, t), 'bubble');
  }
  assert.equal(hit(stage.toast.x - 110, stage.toast.y - 39, [3, 4, 5], true, 1), 5);
});

test('the crown appears at completion and can shuffle to every other recipe', () => {
  assert.equal(hit(228, 51), 'outside');
  assert.equal(hit(228, 51, [], true), 'crown');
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
