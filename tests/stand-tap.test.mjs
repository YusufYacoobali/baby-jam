import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptsClick, canStartMash } from '../src/stand/tap.ts';

test('a second touch cannot start mashing until the active drag ends', () => {
  for (let id = 0; id < 6; id++) {
    assert.equal(canStartMash(id, 1), false); // one local contact on the bowl
    assert.equal(canStartMash(id), false); // spoon, jar or assistive activation
  }
  assert.equal(canStartMash(-1, 2), false);
  assert.equal(canStartMash(-1, 1), true);
  assert.equal(canStartMash(-1), true);
});

test('physical pointer clicks cannot replay a tap or pick a fruit after a missed drag', () => {
  for (const pointerType of ['touch', 'mouse', 'pen']) {
    assert.equal(acceptsClick({ pointerType, detail: 1 }, true), false);
    assert.equal(acceptsClick({ pointerType, detail: 0 }, true), false);
    assert.equal(acceptsClick({ pointerType }, false), false);
  }
  assert.equal(acceptsClick({ sourceCapabilities: { firesTouchEvents: true }, detail: 0 }, true), false);
  assert.equal(acceptsClick({ detail: 1 }, true), false);
});

test('a keyboard or screen reader can still activate a fruit directly', () => {
  assert.equal(acceptsClick({}, false), true); // Android ViewGroupClickEvent
  assert.equal(acceptsClick({ detail: 0 }, true), true);
  assert.equal(acceptsClick({ pointerType: '', detail: 0 }, true), true);
});
