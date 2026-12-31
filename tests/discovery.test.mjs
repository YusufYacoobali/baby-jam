import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialGame, play, readSave, recipes, showingDiscovery } from '../src/game/game.ts';

const send = (game, type) => play(game, { type });
const decorate = { type: 'label', label: { name: 'My rainbow', sticker: 3 } };

function make(game, recipe, silky = false) {
  for (const id of recipe.ids) game = play(game, { type: 'fruit', id });
  game = send(game, 'start');
  for (const id of recipe.ids) game = play(game, { type: 'burst', id });
  game = send(game, 'ready');
  if (silky) game = send(game, 'silky');
  return send(send(game, 'pour'), 'collect');
}

test('discoveries in shuffled order fill only their own slot, including the last one', () => {
  let save = readSave(null);
  // A stride coprime with 41 visits every slot, jumping between rows.
  const order = recipes.map((_, i) => (9 + i * 17) % recipes.length);
  for (const [i, index] of order.entries()) {
    const recipe = recipes[index];
    const clue = play(send(initialGame(save), 'shelf'), { type: 'hint', key: recipe.key });
    assert.equal(clue.hint.index, index);
    const batch = make(clue, recipe, i % 2 === 0);
    const shelf = send(batch, 'showDiscovery');
    assert.equal(showingDiscovery(shelf), true);
    assert.equal(shelf.save, batch.save);
    assert.equal(shelf.recipe, clue.hint);
    assert.deepEqual(shelf.save.recent, [recipe.key, ...save.recent]);
    assert.deepEqual(shelf.save.jars, { ...save.jars, [recipe.key]: 1 });
    assert.equal(shelf.save.textures[recipe.key], i % 2 ? 'chunky' : 'silky');
    for (const type of ['showDiscovery', 'skipLabel', 'collect', 'shelf']) {
      assert.equal(send(shelf, type), shelf);
    }
    assert.equal(play(shelf, decorate), shelf);
    const done = send(shelf, 'finishDiscovery');
    assert.equal(done.screen, 'label');
    assert.equal(showingDiscovery(done), false);
    assert.equal(send(done, 'showDiscovery'), done);
    assert.equal(send(done, 'finishDiscovery'), done);
    assert.equal(send(done, 'skipLabel').screen, 'taste');
    assert.deepEqual(send(shelf, 'back'), done);
    save = readSave(JSON.stringify(done.save));
    assert.deepEqual(save, batch.save);
    const repeated = make(initialGame(save), recipe);
    assert.equal(repeated.recipe.index, index);
    assert.deepEqual(repeated.save.recent, save.recent);
    assert.equal(send(repeated, 'showDiscovery'), repeated);
    assert.equal(play(repeated, decorate).screen, 'taste');
    assert.equal(repeated.save.jars[recipe.key], 2);
  }
});

test('remaking an older jar updates quick access while keeping its slot and label', () => {
  const save = readSave(JSON.stringify({
    jars: { '04': 2, '345': 1 }, recent: ['345', '04'], labels: { '04': decorate.label },
  }));
  const repeated = make(initialGame(save), recipes[9], true);
  assert.deepEqual(repeated.save.recent, ['04', '345']);
  assert.deepEqual(repeated.save.jars, { '04': 3, '345': 1 });
  assert.equal(repeated.save.textures['04'], 'silky');
  assert.equal(repeated.recipe.index, 9);
  assert.equal(send(repeated, 'showDiscovery'), repeated);
  const shelf = send(send(repeated, 'skipLabel'), 'shelf');
  const replay = play(shelf, { type: 'taste', key: '04' });
  assert.equal(replay.recipe, recipes[9]);
  assert.deepEqual(replay.save.labels['04'], decorate.label);
  assert.equal(play(shelf, { type: 'taste', key: '345' }).recipe, recipes[40]);
});

test('decorating before the jar reveal finishes saves the custom flight before going to Toast', () => {
  const batch = make(initialGame(readSave(null)), recipes[3], true);
  const key = batch.recipe.key;
  for (const action of [decorate, { type: 'skipLabel' }]) {
    const shelf = play(batch, action);
    assert.equal(showingDiscovery(shelf), true);
    assert.deepEqual(shelf.save.labels?.[key], action.label);
    assert.equal(shelf.save.jars[key], 1);
    assert.equal(shelf.save.textures[key], 'silky');
    assert.equal(send(shelf, 'showDiscovery'), shelf);
    const quiet = send(shelf, 'sound');
    assert.equal(showingDiscovery(quiet), true);
    const taste = send(quiet, 'finishDiscovery');
    assert.deepEqual(taste, send(quiet, 'back'));
    assert.equal(taste.screen, 'taste');
    assert.equal(taste.save.sound, false);
    assert.equal(send(taste, 'finishDiscovery'), taste);
    assert.equal(taste.save, quiet.save);
    const edited = send(taste, 'edit');
    assert.equal(send(edited, 'showDiscovery'), edited);
    assert.equal(play(edited, decorate).screen, 'taste');
    const reloaded = initialGame(readSave(JSON.stringify(shelf.save)));
    assert.equal(send(reloaded, 'showDiscovery'), reloaded);
    assert.equal(reloaded.save.jars[key], 1);
  }
});
