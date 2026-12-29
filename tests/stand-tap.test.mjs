import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptsWebClick, canStartMash } from '../src/stand/tap.ts';

test('a second touch cannot start mashing until the active drag ends', () => {
  for (let id = 0; id < 6; id++) {
    assert.equal(canStartMash(id, 1), false); // one local contact on the bowl
    assert.equal(canStartMash(id), false); // spoon, jar or assistive activation
  }
  assert.equal(canStartMash(-1, 2), false);
  assert.equal(canStartMash(-1, 1), true);
  assert.equal(canStartMash(-1), true);
});

test('a delayed click after a touchscreen tap cannot undo the fruit selection', () => {
  for (const handled of [true, false]) {
    assert.equal(acceptsWebClick({ pointerType: 'touch', detail: 1 }, handled), false);
    assert.equal(acceptsWebClick({ sourceCapabilities: { firesTouchEvents: true } }, handled), false);
  }
  assert.equal(acceptsWebClick({ detail: 1 }, true), false);
});

test('ordinary clicks and keyboard activations work after a drag', () => {
  assert.equal(acceptsWebClick({ pointerType: 'mouse', detail: 1 }, true), false);
  assert.equal(acceptsWebClick({ pointerType: 'mouse', detail: 1 }, false), true);
  assert.equal(acceptsWebClick({ pointerType: 'pen', detail: 1 }, false), true);
  assert.equal(acceptsWebClick({ detail: 0 }, true), true);
});
