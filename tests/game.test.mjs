import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fruits, hitsPerBatch, initialGame, play, readSave, recipes } from '../src/game/game.ts';

const fresh = () => initialGame(readSave(null));
const select = (game, ...ids) => ids.reduce((s, id) => play(s, { type: 'fruit', id }), game);
const send = (game, type) => play(game, { type });

test('all 156 ordered selections resolve to 41 distinct recipes', () => {
  const discovered = new Set();
  let count = 0;
  function check(ids) {
    if (ids.length) {
      const game = send(select(fresh(), ...ids), 'start');
      assert.equal(game.screen, 'mash');
      assert.equal(game.recipe.key, [...ids].sort().join(''));
      discovered.add(game.recipe.key);
      count++;
    }
    if (ids.length === 3) return;
    for (const id of fruits.keys()) if (!ids.includes(id)) check([...ids, id]);
  }
  check([]);
  assert.equal(count, 156);
  assert.equal(discovered.size, 41);
  assert.equal(discovered.size, recipes.length);
});

test('only valid fruits enter the bowl, with a three-fruit limit and tap to remove', () => {
  assert.equal(send(fresh(), 'start').screen, 'pick');
  const game = select(fresh(), -1, 6, 0, 4, 2, 3);
  assert.deepEqual(game.selected, [0, 4, 2]);
  assert.deepEqual(select(game, 4, 1).selected, [0, 2, 1]);
  assert.deepEqual(send(send(game, 'shelf'), 'back').selected, game.selected);
});

test('each finished batch earns exactly one jar, even on repeated taps', () => {
  let game = fresh();
  for (let batch = 1; batch <= 2; batch++) {
    game = send(select(game, 4, 0), 'start');
    assert.equal(game.recipe.name, 'Pink Lemonade');
    for (let hit = 0; hit < hitsPerBatch; hit++) {
      assert.equal(send(game, 'collect'), game);
      game = send(game, 'hit');
    }
    assert.equal(send(game, 'hit'), game);
    game = send(game, 'collect');
    assert.equal(game.screen, 'prize');
    assert.equal(send(game, 'collect'), game);
    assert.deepEqual(game.save.jars, { '04': batch });
    game = send(game, 'back');
    assert.deepEqual(game.selected, []);
  }
});

test('leaving a batch keeps its ingredients without awarding jam', () => {
  const game = send(send(send(select(fresh(), 5), 'start'), 'hit'), 'back');
  assert.deepEqual(game, select(fresh(), 5));
});

test('storage round trips, preserves leading zeroes and ignores invalid counts and keys', () => {
  const save = readSave('{"jars":{"014":2,"03":1.5,"45":-1,"4":"1","99":2},"sound":false}');
  assert.deepEqual(save, { jars: { '014': 2 }, sound: false });
  assert.deepEqual(readSave(JSON.stringify(save)), save);
  assert.equal(send(initialGame(save), 'sound').save.sound, true);
  assert.throws(() => readSave('{'), SyntaxError);
});
