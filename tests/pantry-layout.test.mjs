import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipes } from '../src/game/game.ts';
import { kitchenLayout } from '../src/ui/layout.ts';
import { pantryLayout, scrollOffset, shelfLock } from '../src/ui/pantryLayout.ts';
import { flightImpact, flightEnd } from '../src/ui/flightMotion.ts';

const screens = [
  [320, 548], [360, 740], [390, 844, 59, 34], [412, 915, 36, 24],
  [320, 1500], [834, 1194, 24, 20], [1366, 460],
];

function layouts() {
  return screens.map(([width, height, top = 0, bottom = 0]) => {
    const usable = height - top - bottom;
    const { w, y } = kitchenLayout(width, usable);
    return { w, room: usable - y, shelf: (index, previous) =>
      pantryLayout(w, usable - y, index, recipes.length, previous) };
  });
}

const close = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} should equal ${b}`);

test('every flight lands on its permanent silhouette, including the two jars on the final board', () => {
  for (const { w, room, shelf } of layouts()) {
    const spots = new Set();
    for (const { index } of recipes) {
      const { cabinet, edge, border, heading, trim, cell, rowH, plankH, tileH, offset,
        viewport, row, col, targetX, targetY, jarSize, mysteryY, mysterySize, mysteryOffset } = shelf(index);
      assert.equal(3 * row + col, index);
      const left = (w - cabinet) / 2 + edge + border + col * cell;
      const top = heading + edge + border;
      const floor = top + trim + (row + 1) * rowH - offset - plankH;
      close(targetX, left + cell / 2);
      close(targetY - jarSize / 2 + tileH, floor);
      close(mysteryY - mysterySize / 2 - mysteryOffset + tileH, floor);
      for (const [size, y] of [[jarSize, targetY], [mysterySize, mysteryY]]) {
        assert.ok(targetX - size / 2 > left && targetX + size / 2 < left + cell);
        assert.ok(y - size / 2 > top + trim && y + size / 2 < floor);
      }
      assert.ok(floor + plankH <= top + viewport + 0.001);
      assert.ok(top + viewport < room);
      spots.add([targetX, Math.round(targetY + offset)].join(','));
    }
    assert.equal(spots.size, recipes.length);
    assert.equal(shelf(39).col, 0);
    assert.equal(shelf(40).col, 1);
    assert.equal(shelf(40).offset, shelf(40).maxOffset);
  }
});

test('the scroll settles before the dive and never exposes a gap, in either direction', () => {
  assert.ok(shelfLock < flightImpact);
  for (const { shelf } of layouts()) {
    for (const { index } of recipes) {
      const fixed = shelf(index);
      for (const previous of [0, 8, 22, 35, 40]) {
        const layout = shelf(index, previous);
        const { startOffset, offset, maxOffset, firstRow, endRow, rowH, viewport, trim } = layout;
        const from = shelf(previous).offset;
        assert.equal(offset, fixed.offset);
        assert.equal(layout.targetY, fixed.targetY);
        assert.ok(startOffset >= Math.min(from, offset) && startOffset <= Math.max(from, offset));
        assert.ok(firstRow >= 0 && firstRow <= layout.row);
        assert.ok(endRow > layout.row && endRow <= layout.rowCount);
        assert.ok(endRow - firstRow <= Math.ceil(viewport / rowH) + 4);
        assert.equal(scrollOffset(0, layout), startOffset);
        let last = startOffset;
        for (let t = 0; t <= shelfLock; t += 10) {
          const position = scrollOffset(t, layout);
          assert.ok(position >= 0 && position <= maxOffset);
          if (offset > from) assert.ok(position >= last);
          else assert.ok(position <= last);
          assert.ok(!firstRow || trim + firstRow * rowH <= position + 0.001);
          assert.ok(trim + endRow * rowH >= position + viewport - 0.001);
          last = position;
        }
        if (from !== offset) {
          const mid = scrollOffset(430, layout);
          assert.ok(Math.min(startOffset, offset) < mid && mid < Math.max(startOffset, offset));
        }
        for (const t of [shelfLock, flightImpact, flightEnd]) assert.equal(scrollOffset(t, layout), offset);
      }
    }
  }
});
