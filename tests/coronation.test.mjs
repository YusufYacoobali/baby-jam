import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  earnsCrown, initialGame, play, readSave, recipes, showingCoronation, showingDiscovery,
} from '../src/game/game.ts';
import { stage } from '../src/toast/stage.ts';
import {
  coronationLayout, crownCounter, crownEnd, crownImpact, crownLift, crownPose, fruitY, heroPose,
} from '../src/ui/coronationMotion.ts';
import { kitchenLayout } from '../src/ui/layout.ts';
import { pantryLayout } from '../src/ui/pantryLayout.ts';

const send = (game, type) => play(game, { type });
const sticker = { name: 'Sunshine', sticker: 1 };
const label = { type: 'label', label: sticker };

function collect(save, recipe) {
  let game = initialGame(save);
  for (const id of recipe.ids) game = play(game, { type: 'fruit', id });
  game = send(game, 'start');
  for (const id of recipe.ids) game = play(game, { type: 'burst', id });
  return send(send(send(send(game, 'ready'), 'silky'), 'pour'), 'collect');
}

function missing(...keys) {
  const jars = Object.fromEntries(recipes.filter(r => !keys.includes(r.key)).map(r => [r.key, 3]));
  return readSave(JSON.stringify({ jars }));
}

test('only the final missing flavour can crown Toast, regardless of recipe or batch count', () => {
  for (const recipe of recipes) {
    const other = recipes[(recipe.index + 1) % recipes.length];
    const before = send(collect(missing(recipe.key, other.key), other), 'showDiscovery');
    assert.equal(before.save.recent.length, 40);
    assert.equal(earnsCrown(before), false);
    assert.equal(send(before, 'startCoronation'), before);

    const batch = collect(before.save, recipe);
    assert.equal(batch.save.recent.length, 41);
    assert.equal(earnsCrown(batch), false);
    const shelf = send(batch, 'showDiscovery');
    assert.equal(earnsCrown(shelf), true);
    const ceremony = send(shelf, 'startCoronation');
    assert.ok(showingCoronation(ceremony) && showingDiscovery(ceremony));
    assert.equal(earnsCrown(ceremony), false);
    assert.equal(ceremony.save, batch.save);
    assert.equal(send(ceremony, 'startCoronation'), ceremony);
    assert.equal(send(ceremony, 'showDiscovery'), ceremony);
    assert.equal(play(ceremony, label), ceremony);
    const done = send(ceremony, 'finishDiscovery');
    assert.equal(done.screen, 'label');
    assert.deepEqual(send(ceremony, 'back'), done);
    assert.equal(showingDiscovery(done), false);
    assert.equal(send(done, 'startCoronation'), done);
    assert.equal(play(done, label).screen, 'taste');

    const repeated = collect(batch.save, recipe);
    assert.equal(repeated.save.jars[recipe.key], 2);
    assert.equal(send(repeated, 'showDiscovery'), repeated);
    assert.equal(send(repeated, 'startCoronation'), repeated);
  }
});

test('early decoration survives the celebration, interruption, shelf replay and relaunch', () => {
  const recipe = recipes[1];
  const batch = collect(missing(recipe.key), recipe);
  for (const action of [label, { type: 'skipLabel' }]) {
    const flight = play(batch, action);
    const ceremony = send(flight, 'startCoronation');
    assert.ok(showingCoronation(ceremony));
    const muted = send(ceremony, 'sound');
    assert.equal(muted.save.sound, false);
    assert.ok(showingCoronation(muted));
    for (const next of ['startCoronation', 'showDiscovery', 'edit', 'skipLabel', 'shelf', 'remix']) {
      assert.equal(send(muted, next), muted);
    }
    const taste = send(muted, 'finishDiscovery');
    assert.deepEqual(taste, send(muted, 'back'));
    assert.equal(taste.screen, 'taste');
    assert.equal(taste.save, muted.save);
    assert.equal(taste.save.textures[recipe.key], 'silky');
    assert.deepEqual(taste.save.labels?.[recipe.key], action.label);
    assert.equal(send(taste, 'finishDiscovery'), taste);

    const reload = initialGame(readSave(JSON.stringify(ceremony.save)));
    assert.equal(reload.save.jars[recipe.key], 1);
    const replay = play(send(reload, 'shelf'), { type: 'taste', key: recipe.key });
    const edit = send(replay, 'edit');
    for (const screen of [reload, replay, edit]) {
      assert.equal(earnsCrown(screen), false);
      assert.equal(send(screen, 'startCoronation'), screen);
    }
    assert.equal(play(replay, { type: 'shuffle', key: recipes[2].key }).face, recipes[2]);
  }
});

test('the crown launches from the actual tally and stays seated through each jump', () => {
  const screens = [
    [320, 548, 0, 0], [360, 740, 30, 42], [390, 844, 59, 34], [430, 932, 62, 32],
    [320, 1500, 0, 0], [834, 1194, 24, 20], [1366, 460, 0, 0],
  ];
  for (const [width, height, top, bottom] of screens) {
    const room = height - top - bottom;
    const { w, y } = kitchenLayout(width, room);
    const { heading } = pantryLayout(w, room - y, 40, recipes.length);
    const path = coronationLayout(width, height, (width - w) / 2, top, room, w, y, heading);
    const tally = crownCounter(w, heading);
    const initial = crownPose(0, path);
    assert.equal(initial.x, (width - w) / 2 + tally.x);
    assert.equal(initial.size, tally.size);
    assert.equal(initial.y, top + y + tally.y + 0.23 * tally.size);
    assert.ok(fruitY(path, 0.5) - w * 0.1 > top);
    const finalAir = crownPose(crownImpact - 0.001, path);
    const landed = crownPose(crownImpact, path);
    for (const key of ['size', 'x', 'y', 'angle']) {
      assert.ok(Math.abs(finalAir[key] - landed[key]) < 0.01, 'jump at contact in ' + key);
    }
    for (let t = crownLift; t < crownEnd; t += 4) {
      const crown = crownPose(t, path);
      const { tilt, lift, stretch } = heroPose(t);
      assert.ok(crown.x - crown.size * 0.7 > 0 && crown.x + crown.size * 0.7 < width);
      assert.ok(crown.y - crown.size * 0.7 > top, 'crown too high at ' + t);
      if (t < crownImpact) continue;
      const dx = (crown.x - path.cx) / path.scale;
      const dy = (crown.y - path.cy) / path.scale - stage.toast.pivot + lift;
      const localX = (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / (1.84 - stretch * 0.84);
      const localY = stage.toast.pivot + (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / stretch;
      assert.ok(Math.abs(localX - 7) < 0.001 && Math.abs(localY + 104) < 0.001);
    }
  }
});
