import { test } from 'node:test';
import assert from 'node:assert/strict';
import { face } from '../prototype/art.js';
import { fruits } from '../prototype/recipes.js';
import { characters, empty, smiling, waiting } from '../src/stand/art.ts';
import { bumpedFruit, canDrop, inBowl, pressedFruit, standLayout } from '../src/stand/layout.ts';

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
