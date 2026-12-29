import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPour, fruits, initialGame, nextMystery, play, readSave, recipes } from '../src/game/game.ts';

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
    for (const id of game.recipe.ids) {
      assert.equal(send(game, 'collect'), game);
      assert.equal(canPour(game), false);
      game = play(game, { type: 'burst', id });
      assert.equal(play(game, { type: 'burst', id }), game);
    }
    assert.equal(canPour(game), true);
    game = send(game, 'collect');
    assert.equal(game.screen, 'taste');
    assert.equal(send(game, 'collect'), game);
    assert.deepEqual(game.save.jars, { '04': batch });
    game = send(game, 'back');
    assert.deepEqual(game.selected, []);
  }
});

test('leaving a batch keeps its ingredients without awarding jam', () => {
  const game = send(play(send(select(fresh(), 5), 'start'), { type: 'burst', id: 5 }), 'back');
  assert.deepEqual(game, select(fresh(), 5));
});

test('storage round trips, preserves leading zeroes and ignores invalid counts and keys', () => {
  const save = readSave('{"jars":{"014":2,"03":1.5,"45":-1,"4":"1","99":2},"sound":false}');
  assert.deepEqual(save, { jars: { '014': 2 }, sound: false, recent: ['014'], textures: { '014': 'chunky' } });
  assert.deepEqual(readSave(JSON.stringify(save)), save);
  assert.equal(send(initialGame(save), 'sound').save.sound, true);
  assert.throws(() => readSave('{'), SyntaxError);
});

function cook(game, ids, silky = false) {
  let batch = send(select(game, ...ids), 'start');
  for (const id of ids) batch = play(batch, { type: 'burst', id });
  if (silky) batch = send(batch, 'silky');
  return send(batch, 'collect');
}

test('every clue leads to a different flavour, even when only one is left', () => {
  let game = fresh();
  assert.equal(nextMystery(game.save).name, 'Pink Lemonade');
  const keys = new Set();
  for (let i = 0; i < recipes.length; i++) {
    const shown = nextMystery(game.save);
    game = send(send(game, 'shelf'), 'hint');
    assert.equal(game.hint, shown);
    assert.equal(game.screen, 'pick');
    assert.equal(keys.has(shown.key), false);
    keys.add(shown.key);
    game = cook(game, [...shown.ids].reverse(), i % 2 === 1);
    assert.equal(game.recipe, shown);
    assert.equal(game.save.jars[shown.key], 1);
    assert.equal(game.save.recent[0], shown.key);
    assert.equal(game.save.recent.length, i + 1);
    game = send(game, 'back');
  }
  assert.equal(nextMystery(game.save), undefined);
  assert.equal(send(game, 'hint'), game);
  assert.equal(keys.size, 41);
  assert.deepEqual(readSave(JSON.stringify(game.save)), game.save);
});

test('pressing a fruit at the counter only dents the one that was pressed', () => {
  const selected = select(fresh(), 3, 0);
  const game = play(selected, { type: 'start', id: 0 });
  assert.equal(game.initialId, 0);
  assert.equal(play(selected, { type: 'start', id: 1 }).initialId, undefined);
  assert.equal(play(game, { type: 'burst', id: 5 }), game);
  assert.equal(send(game, 'silky'), game);
  assert.equal(send(game, 'shelf'), game);
  assert.equal(send(game, 'collect'), game);
  assert.equal(send(game, 'bite'), game);
});

test('texture belongs to the latest batch. Replaying it never changes the save', () => {
  let game = cook(fresh(), [4, 0], true);
  assert.equal(game.save.textures['04'], 'silky');
  game = send(game, 'back');
  game = cook(game, [2]);
  game = cook(send(game, 'back'), [0, 4]);
  assert.deepEqual(game.save.recent, ['04', '2']);
  assert.equal(game.save.jars['04'], 2);
  assert.equal(game.save.textures['04'], 'chunky');
  const stored = readSave(JSON.stringify(game.save));
  game = send(initialGame(stored), 'shelf');
  assert.equal(play(game, { type: 'taste', key: '3' }), game);
  game = play(game, { type: 'taste', key: '04' });
  assert.equal(game.fresh, false);
  assert.equal(game.screen, 'taste');
  for (let i = 0; i < 10; i++) game = send(game, 'bite');
  assert.equal(game.face.key, '04');
  assert.equal(game.save, stored);
  game = send(send(game, 'shelf'), 'back');
  assert.equal(game.screen, 'taste');
  assert.equal(game.face.key, '04');
  game = select(game, 3);
  assert.equal(game.screen, 'pick');
  assert.deepEqual(game.selected, [3]);
  assert.equal(game.save, stored);
});

test('prototype recency and old native updates merge safely into the collection', () => {
  const old = readSave(JSON.stringify({
    jars: { '0': 1, '04': 2, '1': 4, '3': -1, '01': 0, xyz: 1 },
    recent: [null, 0, '4', '04', '1', '04', '__proto__', 'toString'],
    textures: { '04': 'silky', '1': 'invalid', '3': 'silky' }, sound: false,
  }));
  assert.deepEqual(old.recent, ['04', '1', '0']);
  assert.deepEqual(old.textures, { '04': 'silky', '0': 'chunky', '1': 'chunky' });
  assert.equal(old.sound, false);
  const game = cook(initialGame(old), [1]);
  assert.deepEqual(game.save.jars, { '0': 1, '04': 2, '1': 5 });
  assert.equal(game.save.sound, false);
  assert.deepEqual(game.save.recent, ['1', '04', '0']);
});
