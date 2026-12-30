import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialGame, pantrySlots, play, readSave, recipes, showingDiscovery } from '../src/game/game.ts';

const send = (game, type) => play(game, { type });
const decorate = { type: 'label', label: { name: 'My rainbow', sticker: 3 } };

function make(save, recipe, silky = false) {
  let game = initialGame(save);
  for (const id of recipe.ids) game = play(game, { type: 'fruit', id });
  game = send(game, 'start');
  for (const id of recipe.ids) game = play(game, { type: 'burst', id });
  game = send(game, 'ready');
  if (silky) game = send(game, 'silky');
  return send(send(game, 'pour'), 'collect');
}

test('each first discovery fills its new slot once, including the last one', () => {
  let save = readSave(null);
  for (const [i, recipe] of [...recipes].reverse().entries()) {
    const batch = make(save, recipe, i % 2 === 0);
    const shelf = send(batch, 'showDiscovery');
    assert.equal(showingDiscovery(shelf), true);
    assert.equal(shelf.save, batch.save);
    assert.equal(pantrySlots(shelf.save)[0], recipe);
    assert.equal(shelf.save.recent.length, i + 1);
    assert.equal(shelf.save.jars[recipe.key], 1);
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
    const repeated = make(save, recipe);
    assert.equal(send(repeated, 'showDiscovery'), repeated);
    assert.equal(play(repeated, decorate).screen, 'taste');
    assert.equal(repeated.save.jars[recipe.key], 2);
  }
});

test('decorating before the star finishes saves the custom flight before going to Toast', () => {
  const batch = make(readSave(null), recipes[3], true);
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
