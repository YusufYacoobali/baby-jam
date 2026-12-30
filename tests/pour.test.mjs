import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advancePour, celebrateDuration, focusPour, lidDelay, lidPose, liftPour, movePour,
  newPour, pourDuration, pourLayout, setFlow, tapLimit, touchPour,
} from '../src/game/pour.ts';
import { kitchenLayout } from '../src/ui/layout.ts';

test('the jar waits for input, then fills over twenty active seconds with one lid and one save', () => {
  assert.equal(pourDuration, 20_000);
  const state = newPour();
  advancePour(state, 60_000);
  assert.equal(state.elapsed, 0);
  assert.equal(state.running, false);
  assert.equal(setFlow(state, true), true);
  assert.equal(advancePour(state, 19_999), undefined);
  assert.equal(state.running, true);
  advancePour(state, 1);
  assert.equal(state.running, false);
  assert.equal(setFlow(state, true), false);
  assert.equal(touchPour(state, 100, 110), false);
  assert.equal(advancePour(state, lidDelay - 1), undefined);
  assert.equal(advancePour(state, 1), 'lid');
  assert.equal(advancePour(state, celebrateDuration - 1), undefined);
  assert.equal(advancePour(state, 1), 'collect');
  assert.equal(advancePour(state, 1_000), undefined);
  assert.equal(state.saved, true);
});

test('a caught-up animation frame cannot bypass the lid or double-award the recipe', () => {
  const state = newPour();
  setFlow(state, true);
  assert.equal(advancePour(state, 25_000), 'lid');
  assert.equal(advancePour(state, 17), 'collect');
  assert.equal(advancePour(state, 25_000), undefined);
});

test('tap glass to toggle, tap the stream to play, hold and release to pause', () => {
  const state = newPour();
  setFlow(state, true);
  advancePour(state, 10_000);
  assert.equal(touchPour(state, 100, -24), false);
  assert.equal(liftPour(state, false), false);
  assert.ok(state.running);
  touchPour(state, 64, 88);
  assert.equal(liftPour(state, false), true);
  assert.equal(liftPour(state, true), false);
  advancePour(state, 15_000);
  assert.equal(state.elapsed, 10_000);
  assert.equal(touchPour(state, 112, 110), true);
  advancePour(state, tapLimit - 1);
  assert.equal(liftPour(state, false), false);
  assert.equal(state.running, true);
  touchPour(state, 60, -36);
  advancePour(state, tapLimit);
  assert.equal(liftPour(state, false), true);
  assert.equal(state.elapsed, 10_000 + tapLimit * 2 - 1);
  advancePour(state, 600);
  assert.equal(state.flow, 0);
  touchPour(state, 60, -36);
  advancePour(state, 500);
  liftPour(state, true);
  assert.equal(state.running, false);
  const remaining = pourDuration - state.elapsed;
  setFlow(state, true);
  advancePour(state, remaining);
  assert.equal(state.elapsed, pourDuration);
  assert.equal(state.running, false);
});

test('a drag steers and releases the ribbon without accidentally toggling the glass', () => {
  const state = newPour();
  touchPour(state, 82, 88);
  movePour(state, 500, -40);
  assert.equal(state.aim, 1);
  for (let i = 0; i < 8; i++) advancePour(state, 20);
  assert.ok(state.sway > 0);
  assert.equal(liftPour(state, false), false);
  assert.equal(state.aim, 0);
  for (let i = 0; i < 50; i++) advancePour(state, 20);
  assert.ok(Math.abs(state.sway) < 0.02);
  assert.ok(state.running);
});

test('even a tap between frames bends the stream and repeated pauses never skip time', () => {
  const state = newPour();
  touchPour(state, 160, -20);
  liftPour(state, false);
  advancePour(state, 16);
  assert.ok(state.sway > 0);
  for (let n = 0; n < 40; n++) {
    touchPour(state, 100, 95);
    assert.equal(liftPour(state, false), true);
    advancePour(state, 8000);
    assert.equal(state.elapsed, 16 + n * 100);
    assert.equal(touchPour(state, 100, 95), true);
    assert.equal(liftPour(state, false), false);
    advancePour(state, 100);
  }
  assert.equal(state.elapsed, 4016);
  assert.equal(state.running, true);
  assert.equal(state.closed, false);
});

test('background freezes the volume and requires a fresh player gesture to resume', () => {
  const state = newPour();
  touchPour(state, 110, -30);
  advancePour(state, 1200);
  assert.equal(focusPour(state, false), true);
  assert.equal(state.down, false);
  assert.equal(touchPour(state, 110, 40), false);
  advancePour(state, 60_000);
  assert.equal(state.elapsed, 1200);
  assert.equal(focusPour(state, true), false);
  advancePour(state, 2000);
  assert.equal(state.elapsed, 1200);
  assert.equal(touchPour(state, 110, 40), true);
  liftPour(state, false);
  assert.equal(advancePour(state, 18_800 + lidDelay), 'lid');
  focusPour(state, false);
  advancePour(state, 60_000);
  assert.equal(state.saved, false);
  focusPour(state, true);
  assert.equal(advancePour(state, celebrateDuration), 'collect');
});

test('the registered lid and the large glass stay clear of the header and the bottom inset', () => {
  for (const [width, height] of [[320, 472], [375, 647], [393, 759], [412, 855], [1180, 776]]) {
    const { w, y } = kitchenLayout(width, height);
    const { jar, jarTop, lip, mouth, centerX, centerY, counter } = pourLayout(w, height - y);
    assert.ok(lip > 0 && lip < jarTop && jarTop < mouth && mouth < centerY);
    assert.ok(counter > centerY && counter < jarTop + jar * 0.85);
    assert.ok(jarTop + jar < height - y);
    assert.equal(centerX, w / 2);
    assert.ok(jar > w * 0.75 && jar < w);
    for (const reduced of [true, false]) {
      const end = pourDuration + lidDelay;
      assert.equal(lidPose(end, reduced).opacity, 1);
      assert.equal(lidPose(end, reduced).x, 0);
      assert.equal(Math.abs(lidPose(end, reduced).y), 0);
      for (let ms = -450; ms <= celebrateDuration; ms += 10) {
        const pose = lidPose(end + ms, reduced);
        if (!pose.opacity) continue;
        const a = pose.degrees * Math.PI / 180;
        for (const sx of [9, 191]) for (const sy of [9, 89]) {
          const dx = (sx / 200 - 0.5) * (1 + pose.squash);
          const dy = (sy / 200 - 0.5) * (1 - pose.squash);
          const x = centerX + jar * (pose.x + dx * Math.cos(a) - dy * Math.sin(a));
          const top = centerY + jar * (pose.y + dx * Math.sin(a) + dy * Math.cos(a));
          assert.ok(x >= 0 && x <= w, 'lid crossed the edge ' + x + ' / ' + w);
          assert.ok(top > 0 && top < height - y);
        }
      }
    }
  }
});
