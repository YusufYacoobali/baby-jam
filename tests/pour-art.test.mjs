import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advancePour, newPour, pourLayout, setFlow } from '../src/game/pour.ts';
import { fallTime, ribbonWidth, ribbonX, spans } from '../src/pour/ribbon.ts';
import { kitchenLayout } from '../src/ui/layout.ts';

function visible(state) {
  return spans(state.time, state.running, state.flowStarted, state.flowStopped, state.previousStart);
}

test('a short pour falls after release, even when another tilt starts before it lands', () => {
  const state = newPour();
  assert.deepEqual(visible(state), { head: 0, tail: 1, end: 1 });
  setFlow(state, true);
  advancePour(state, 90);
  const { head } = visible(state);
  assert.ok(head > 0 && head < 1);
  setFlow(state, false);
  assert.deepEqual(visible(state), { head: 0, tail: 0, end: head });
  advancePour(state, 95);
  const falling = visible(state);
  assert.ok(falling.end > head && falling.tail > 0 && falling.end < 1);
  setFlow(state, true);
  assert.deepEqual(visible(state), falling);
  advancePour(state, 55);
  const next = visible(state);
  assert.ok(next.head > 0 && next.head < next.tail && next.tail < next.end);
  advancePour(state, fallTime);
  assert.deepEqual(visible(state), { head: 1, tail: 1, end: 1 });
  setFlow(state, false);
  advancePour(state, fallTime);
  assert.deepEqual(visible(state), { head: 0, tail: 1, end: 1 });
});

test('both banks fit through the narrow glass neck at full tilt on compact and tall phones', () => {
  const cases = [[320, 472], [390, 751], [360, 926], [320, 1500], [834, 1194]];
  for (const [width, height] of cases) {
    const { w, y } = kitchenLayout(width, height);
    const { jarTop, lip, jar } = pourLayout(w, height - y);
    for (const sway of [-1, 1]) for (const flow of [0.4, 1]) for (const surface of [68, 119, 181]) {
      const origin = (lip - jarTop) * 200 / jar - 64 + flow * 6;
      const stream = { sway, flow, lip: origin, surface, motion: flow, chunky: true, time: 0 };
      for (let ms = 0; ms < 20000; ms += 113) {
        stream.time = ms * 0.001;
        for (const h of [41, 48, 56, 64]) {
          const t = (h - origin) / (surface - origin);
          const offset = ribbonX(stream, t) - 100;
          const edge = Math.abs(offset) + ribbonWidth(stream, t) + 2.6;
          assert.ok(offset * sway > 0, 'the stream should follow the direction of tilt');
          assert.ok(edge < 57, 'the outlined stream must stay within x=43 to 157');
        }
      }
    }
  }
});
