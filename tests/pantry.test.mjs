import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialGame, nextMystery, pantrySlots, play, readSave, recipes } from '../src/game/game.ts';

test('all 41 recipe slots stay unique from empty pantry to final crown', () => {
  const all = recipes.map(recipe => recipe.key);
  const recent = [];
  for (let count = 0; count <= all.length; count++) {
    const jars = Object.fromEntries(recent.map(key => [key, 2]));
    const save = readSave(JSON.stringify({ jars, recent }));
    const shelf = play(initialGame(save), { type: 'shelf' });
    const slots = pantrySlots(save);
    assert.equal(slots.length, 41);
    assert.deepEqual(new Set(slots.map(r => r.key)), new Set(all));
    assert.deepEqual(slots.slice(0, count).map(r => r.key), recent);
    assert.equal(slots[count], nextMystery(save));
    for (const recipe of slots.slice(count)) {
      const clue = play(shelf, { type: 'hint', key: recipe.key });
      assert.equal(clue.screen, 'pick');
      assert.equal(clue.hint, recipe);
      assert.equal(clue.save, save);
      assert.equal(play(shelf, { type: 'taste', key: recipe.key }), shelf);
    }
    if (count < all.length) recent.unshift(all[count]);
  }
});

test('requesting a particular mystery jar keeps matching fruit and remembers the clue', () => {
  let stand = initialGame(readSave(null));
  for (const id of [2, 4, 0]) stand = play(stand, { type: 'fruit', id });
  const shelf = play(stand, { type: 'shelf' });
  const hint = play(shelf, { type: 'hint', key: '235' });
  assert.deepEqual(hint.selected, [2]);
  assert.equal(hint.hint.key, '235');
  const empty = play(hint, { type: 'fruit', id: 2 });
  assert.equal(play(empty, { type: 'hint' }).hint, hint.hint);
  assert.equal(play(stand, { type: 'hint', key: '235' }), stand);
});

test('unknown and previously discovered keys cannot become mystery clues', () => {
  const stand = initialGame(readSave('{"jars":{"04":2}}'));
  const shelf = play(stand, { type: 'shelf' });
  for (const key of ['04', '44', 'unknown', '', 'constructor', '__proto__']) {
    assert.equal(play(shelf, { type: 'hint', key }), shelf);
  }
  assert.equal(play(shelf, { type: 'hint' }).hint.key, '034');
  assert.equal(play(shelf, { type: 'taste', key: '04' }).screen, 'taste');
});
