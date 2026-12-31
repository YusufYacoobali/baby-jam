import { test } from 'node:test';
import assert from 'node:assert/strict';
import { face } from '../prototype/art.js';
import { fruits } from '../prototype/recipes.js';
import { characters, empty, smiling, waiting } from '../src/stand/art.ts';
import {
  bumpedFruit, canCatch, canDrop, carriedFruit, dragDistance, fruitLayer, inBowl, pressedFruit,
  standLayers, standLayout,
} from '../src/stand/layout.ts';

test('lifting fruit crosses the bowl rim without crossing a native touch target', () => {
  const { controls, rim, sparkles } = standLayers;
  assert.ok(fruitLayer(false, false) < rim);
  assert.ok(fruitLayer(false, true) < rim);
  assert.ok(fruitLayer(true, false) > rim);
  assert.ok(fruitLayer(true, true) > sparkles);
  for (const carried of [false, true]) {
    for (const flying of [false, true]) {
      assert.ok(fruitLayer(carried, flying) < controls, 'reordering a live detector cancels the drag');
    }
  }
});

test('each fruit can blink or change expression without a second face underneath', () => {
  assert.equal(characters.length, fruits.length);
  for (const [id, art] of characters.entries()) {
    const rest = face(id, 'rest');
    const eyes = rest.match(/<g class="eyes">.+?<\/g>/)[0];
    assert.ok(art.eyes.includes(eyes));
    assert.ok(art.smile.includes(rest.replace(eyes, '')));
    assert.ok(art.wow.includes(face(id, 'wow')));
    assert.ok(art.happy.includes(face(id, 'happy')));
    for (const layer of [art.body, art.smile, art.ghost]) {
      assert.ok(!layer.includes(eyes));
    }
  }
  assert.ok(!empty.includes('tastyLook'));
  assert.ok(!smiling.includes('normalLook'));
  assert.ok(!waiting.includes('normalLook') && !waiting.includes('tastyLook'));
});

test('fruit targets, bowl and character faces fit a compact phone through a tablet', () => {
  for (const width of [208, 278, 320, 375, 428, 568, 768]) {
    for (const ratio of [1.15, 1.19, 1.26, 1.345, 1.42, 1.57]) {
      const { slots, bowl, shelves } = standLayout(width, width * ratio);
      assert.ok(bowl.y - bowl.width * 0.13 > shelves[1].y + shelves[1].height);
      for (const [i, slot] of slots.entries()) {
        assert.ok(slot.size >= 48);
        assert.ok(slot.x - slot.size / 2 >= 0);
        assert.ok(slot.x + slot.size / 2 <= width);
        assert.ok(slot.y - slot.size / 2 >= 0);
        if (i >= 3) assert.ok(slot.y - slot.size / 2 > shelves[0].y + shelves[0].height);
        if (i % 3) assert.ok(slot.x - slots[i - 1].x > slot.size);
      }
      for (const ids of [[4], [4, 0], [3, 4, 0]]) {
        for (const [index, id] of ids.entries()) {
          const seat = inBowl(bowl, index, ids.length);
          assert.ok(seat.y - seat.size / 2 > shelves[1].y + shelves[1].height);
          assert.ok(canDrop(bowl, seat.x, seat.y));
          assert.equal(pressedFruit(bowl, ids, seat.x, seat.y), id);
        }
        assert.equal(pressedFruit(bowl, ids, width / 2, bowl.bottom), undefined);
      }
    }
  }
});

test('a drop can land on either lip or the bowl face but never on the shelf', () => {
  const { bowl, shelves, slots } = standLayout(380, 505);
  assert.ok(canDrop(bowl, bowl.x - 12, bowl.rimY));
  assert.ok(canDrop(bowl, bowl.x + bowl.width + 12, bowl.rimY));
  assert.ok(canDrop(bowl, 190, bowl.bottom - 16));
  assert.ok(!canDrop(bowl, 190, shelves[1].y));
  assert.ok(!canDrop(bowl, 0, bowl.rimY));
  for (const { x, y } of slots) assert.ok(!canDrop(bowl, x, y));
});

test('a drag can only bump a different fruit still on a shelf', () => {
  const { slots } = standLayout(380, 505);
  const berry = slots[0];
  for (const [id, slot] of slots.entries()) {
    const near = (a, b, selected) => bumpedFruit(slots, selected, a, b.x, b.y);
    assert.equal(near(id, slot, []), -1);
    if (id !== 0) {
      assert.equal(near(id, berry, []), 0);
      assert.equal(near(id, berry, [0]), -1);
    }
  }
});

test('every fruit follows a grip on either edge through a full drag or a single quick swipe', () => {
  for (const [width, height] of [[225, 264], [358, 486], [415, 634], [657, 905]]) {
    const { slots, bowl } = standLayout(width, height);
    for (const slot of slots) {
      for (const edge of [0.08, 0.5, 0.92]) {
        const x = slot.size * edge;
        const y = slot.size - x;
        // Both axes include a nonzero window inset. Local coordinates at
        // release are deliberately absent, as in a different host frame.
        const down = {
          x, y, absoluteX: slot.x - slot.size / 2 + x + 48, absoluteY: slot.y - slot.size / 2 + y + 175,
        };
        const initial = carriedFruit(slot, down, down);
        assert.equal(initial.x, slot.x);
        assert.equal(initial.y, slot.y);
        assert.ok(!canCatch(bowl, initial));
        const slight = carriedFruit(slot, down, { ...down, absoluteY: down.absoluteY + 3 });
        assert.ok(slight.distance < dragDistance);
        assert.ok(Math.hypot(slight.x - slot.x, slight.y - slot.y) < dragDistance);
        for (const dx of [-0.6, 0, 0.6]) {
          const px = width / 2 + dx * bowl.width;
          const target = carriedFruit(slot, down, { absoluteX: px + 48, absoluteY: bowl.rimY + 175 });
          assert.ok(Math.abs(target.x - px) < 0.001);
          assert.ok(Math.abs(target.py - bowl.rimY) < 0.001);
          assert.ok(Math.abs(target.y - (bowl.rimY - slot.size * 0.31)) < 0.001);
          assert.ok(canCatch(bowl, target));
        }
      }
    }
  }
});
