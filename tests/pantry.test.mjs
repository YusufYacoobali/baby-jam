import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findRecipe, initialGame, nextMystery, play, readSave, recipes } from '../src/game/game.ts';

test('all 41 pantry positions are permanent, including the first suggested clue', () => {
  const keys = [
    '0 1 2 3 4 5',
    '01 02 03 04 05 12 13 14 15 23 24 25 34 35 45',
    '012 013 014 015 023 024 025 034 035 045 123 124 125 134 135 145 234 235 245 345',
  ].join(' ').split(' ');
  assert.deepEqual(recipes.map(r => r.key), keys);
  for (const [index, key] of keys.entries()) {
    assert.equal(findRecipe(key).index, index);
  }
  assert.equal(nextMystery(readSave(null)), recipes[9]);
});

test('a sparse shelf keeps its clues and jars in place with or without saved recency', () => {
  const jars = { '1': 3, '04': 2, '345': 1 };
  for (const recent of [undefined, ['345', '1', '04']]) {
    const save = readSave(JSON.stringify({ jars, recent }));
    const shelf = play(initialGame(save), { type: 'shelf' });
    assert.deepEqual(save.recent, recent ?? ['1', '04', '345']);
    assert.equal(play(shelf, { type: 'hint' }).hint, recipes[28]);
    for (const recipe of recipes) {
      const { key } = recipe;
      const clue = play(shelf, { type: 'hint', key });
      const taste = play(shelf, { type: 'taste', key });
      if (jars[key]) {
        assert.equal(clue, shelf);
        assert.equal(taste.recipe, recipe);
        assert.equal(taste.save, save);
      } else {
        assert.equal(taste, shelf);
        assert.equal(clue.hint, recipe);
        assert.equal(clue.save, save);
      }
    }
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
