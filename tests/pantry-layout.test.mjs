import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kitchenLayout } from '../src/ui/layout.ts';
import { pantryLayout } from '../src/ui/pantryLayout.ts';

const screens = [
  [320, 548], [360, 740], [390, 844, 59, 34], [412, 915, 36, 24],
  [320, 1500], [834, 1194, 24, 20], [1366, 460],
];

function layouts() {
  return screens.map(([width, height, top = 0, bottom = 0]) => {
    const usable = height - top - bottom;
    const { w, y } = kitchenLayout(width, usable);
    return { w, room: usable - y, shelf: pantryLayout(w, usable - y) };
  });
}

test('the flying jar lands at the centre of the first pantry jar under the scalloped trim', () => {
  for (const { w, room, shelf } of layouts()) {
    const { cabinet, edge, border, heading, trim, cell, rowH, plankH, tileH,
      targetX, targetY, jarSize, mysteryY, mysterySize, mysteryOffset } = shelf;
    const left = (w - cabinet) / 2 + edge + border;
    const top = heading + edge + border + trim;
    const floor = top + rowH - plankH;
    assert.ok(Math.abs(targetX - cell / 2 - left) < 0.001);
    assert.ok(Math.abs(targetY - jarSize / 2 + tileH - floor) < 0.001);
    assert.ok(Math.abs(mysteryY - mysterySize / 2 - mysteryOffset + tileH - floor) < 0.001);
    for (const [size, y] of [[jarSize, targetY], [mysterySize, mysteryY]]) {
      assert.ok(targetX - size / 2 > left && targetX + size / 2 < left + cell);
      assert.ok(y - size / 2 > top && y + size / 2 < floor);
    }
    assert.ok(floor < room);
  }
});

test('the discovery draws just enough rows to fill the pantry up to the clipped bottom edge', () => {
  for (const { shelf } of layouts()) {
    const { visibleRows, rowH, available, edge, border, trim } = shelf;
    const viewport = available - 2 * (edge + border) - trim;
    assert.ok((visibleRows - 1) * rowH < viewport);
    assert.ok(visibleRows * rowH >= viewport);
  }
});
