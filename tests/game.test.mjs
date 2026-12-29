import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPour, fruits, initialGame, nextMystery, play, readSave, recipes, saveKey, shelfKey } from '../src/game/game.ts';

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
    assert.equal(canPour(game), false);
    assert.equal(send(game, 'pour'), game);
    game = send(game, 'ready');
    assert.equal(canPour(game), true);
    assert.equal(send(game, 'collect'), game);
    game = send(game, 'pour');
    game = send(game, 'collect');
    assert.equal(game.screen, 'label');
    assert.equal(send(game, 'collect'), game);
    game = send(game, 'back');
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
  for (const broken of ['[]', 'null', 'false', '0', '{"jars":null}', '{"jars":[]}']) {
    assert.throws(() => readSave(broken), TypeError);
  }
  assert.equal(saveKey, 'baby-jam.v1');
  assert.equal(saveKey, shelfKey('orchard'));
  assert.notEqual(saveKey, shelfKey('tropical'));
});

test('mix again reuses the fruit and offers a new ingredient without auto-adding it', () => {
  const original = cook(fresh(), [4, 0]);
  let stand = send(original, 'remix');
  assert.deepEqual(stand.selected, [0, 4]);
  assert.equal(stand.hint.name, 'Disco Punch');
  assert.equal(stand.save, original.save);
  assert.equal(send(stand, 'start').recipe.name, 'Pink Lemonade');
  assert.equal(send(select(stand, 3), 'start').recipe.name, 'Disco Punch');
  assert.equal(select(stand, 1).hint, undefined);
  const triple = cook(send(original, 'back'), [0, 3, 4]);
  stand = send(triple, 'remix');
  assert.deepEqual(stand.selected, [0, 3, 4]);
  assert.equal(stand.hint, undefined);
  assert.equal(send(stand, 'remix'), stand);
  const replay = play(send(stand, 'shelf'), { type: 'taste', key: '04' });
  assert.notEqual(send(replay, 'remix').hint?.name, 'Disco Punch');
});

test('crown faces require the full shelf and only change Toast, never the jar', () => {
  const shuffle = { type: 'shuffle', key: '04' };
  const before = cook(fresh(), [0, 4]);
  assert.equal(play(before, shuffle), before);
  const jars = Object.fromEntries(recipes.map(r => [r.key, 1]));
  const game = initialGame(readSave(JSON.stringify({ jars })));
  const shuffled = play(game, shuffle);
  assert.equal(shuffled.face.name, 'Pink Lemonade');
  assert.equal(play(shuffled, { type: 'shuffle', key: '61' }), shuffled);
  const replay = play(send(shuffled, 'shelf'), { type: 'taste', key: '5' });
  assert.equal(replay.recipe.name, 'Pear Dew');
  assert.equal(replay.face.name, 'Pink Lemonade');
  const bite = send(replay, 'bite');
  assert.equal(bite.face.name, 'Pear Dew');
  assert.equal(bite.save, game.save);
  assert.equal(send(play(bite, shuffle), 'back').face.name, 'Pink Lemonade');
});

function cook(game, ids, silky = false) {
  let batch = send(select(game, ...ids), 'start');
  for (const id of ids) batch = play(batch, { type: 'burst', id });
  batch = send(batch, 'ready');
  if (silky) batch = send(batch, 'silky');
  return send(send(send(batch, 'pour'), 'collect'), 'back');
}

test('leaving an unfinished pour restores the same bowl and never saves a jar', () => {
  const bowl = send(select(fresh(), 4), 'start');
  assert.equal(send(bowl, 'ready'), bowl);
  const ready = send(play(bowl, { type: 'burst', id: 4 }), 'ready');
  const pouring = send(ready, 'pour');
  assert.equal(pouring.pouring, true);
  assert.equal(send(pouring, 'silky'), pouring);
  assert.deepEqual(send(pouring, 'back'), ready);
  assert.equal(send(send(pouring, 'back'), 'collect').save.recent.length, 0);
});

test('stickers and names follow the recipe, can be edited on replay or cleared, and never earn another jar', () => {
  let game = cook(fresh(), [0, 4]);
  const label = { sticker: 3, name: '  My  rainbow\n jam  ' };
  const apply = (g, label) => play(g, { type: 'label', label });
  assert.equal(apply(game, label), game);
  game = apply(send(game, 'edit'), label);
  const saved = readSave(JSON.stringify(game.save));
  assert.deepEqual(saved.labels, { '04': { sticker: 3, name: 'My rainbow jam' } });
  assert.deepEqual(saved.jars, { '04': 1 });
  game = cook(initialGame(saved), [4, 0], true);
  assert.deepEqual(game.save.labels, saved.labels);
  const edit = send(send(game, 'bite'), 'edit');
  assert.equal(send(edit, 'shelf'), edit);
  assert.equal(send(edit, 'back').traitsActive, true);
  game = apply(edit, { sticker: 0, name: '' });
  assert.equal(game.save.labels, undefined);
  assert.deepEqual(game.save.jars, { '04': 2 });
  assert.deepEqual(readSave(JSON.stringify(game.save)), readSave(JSON.stringify({ ...saved, jars: { '04': 2 },
    textures: { '04': 'silky' }, labels: {} })));
  assert.deepEqual(readSave(JSON.stringify({ jars: saved.jars, labels: {
    1: label, '04': { sticker: 99, name: 'abcdefghijklmnopqr' },
  } })).labels, { '04': { sticker: 0, name: 'abcdefghijklmnop' } });
});

test('returning from the pantry restores the active toys, selecting a jar offers a new bite', () => {
  const before = cook(fresh(), [0, 3, 4]);
  const browse = state => send(send(state, 'shelf'), 'back');
  assert.equal(browse(before).traitsActive, false);
  const after = browse(send(before, 'bite'));
  assert.equal(after.face.name, 'Disco Punch');
  assert.equal(after.traitsActive, true);
  assert.equal(after.fresh, false);
  const replay = play(send(after, 'shelf'), { type: 'taste', key: '034' });
  assert.equal(replay.traitsActive, false);
  assert.equal(browse(send(replay, 'bite')).traitsActive, true);
  assert.equal(replay.save, before.save);

  const all = initialGame(readSave(JSON.stringify({ jars: Object.fromEntries(recipes.map(r => [r.key, 1])) })));
  const taste = play(send(all, 'shelf'), { type: 'taste', key: '04' });
  const shuffled = browse(play(taste, { type: 'shuffle', key: '5' }));
  assert.equal(shuffled.face.name, 'Pear Dew');
  assert.equal(shuffled.recipe.name, 'Pink Lemonade');
  assert.equal(shuffled.traitsActive, true);
  assert.equal(shuffled.save, all.save);
});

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
