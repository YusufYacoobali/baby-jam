import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialGame, play, readSave, recipes } from '../src/game/game.ts';
import { jamAward } from '../src/ui/jamAward.ts';

test('fresh batches celebrate every recipe, crown the last discovery once and skip edits', () => {
  let game = initialGame(readSave(null));
  for (const [index, recipe] of [...recipes, recipes.at(-1)].entries()) {
    for (const id of recipe.ids) game = play(game, { type: 'fruit', id });
    game = play(game, { type: 'start' });
    for (const id of recipe.ids) game = play(game, { type: 'burst', id });
    for (const type of ['ready', 'pour', 'collect']) game = play(game, { type });
    const award = jamAward(game);
    const last = recipes.length - 1;
    assert.equal(award.tier, index < last ? 1 : index === last ? 2 : 0);
    const caption = index < last ? 'New jam!' : index === last ? 'All 41!' : 'Jar #2';
    assert.equal(award.message, `${recipe.name}. ${caption}`);
    const taste = play(game, { type: 'back' });
    assert.equal(jamAward(play(taste, { type: 'edit' })), null);
    game = play(taste, { type: 'back' });
  }
});
