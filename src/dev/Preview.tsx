import { useReducer } from 'react';
import { initialGame, play, readSave, recipes, type Action, type Game } from '../game/game';
import { Kitchen } from '../ui/Kitchen';

function skipMash(game: Game) {
  if (game.screen !== 'mash') return game;
  for (const id of game.selected) game = play(game, { type: 'burst', id });
  return play(play(game, { type: 'ready' }), { type: 'pour' });
}

function controls(game: Game, action: Action) {
  const next = play(game, action);
  if (action.type === 'start' && game.screen === 'pick') return skipMash(next);
  // The offscreen mash simulation never ran. Return to the original fruit.
  if (action.type === 'back' && game.screen === 'mash' && game.pouring) return play(next, action);
  return next;
}

function finalJar() {
  const pixie = recipes[40];
  const jars = Object.fromEntries(recipes.filter(r => r !== pixie).map(r => [r.key, 1]));
  let game = initialGame(readSave(JSON.stringify({ jars })));
  for (const id of pixie.ids) game = play(game, { type: 'fruit', id });
  game = skipMash(play(game, { type: 'start' }));
  return play(game, { type: 'collect' });
}

// Neither preview mounts the saved session. Reload to start over.
export default function Preview({ crown }: { crown: boolean }) {
  const [game, dispatch] = useReducer(crown ? play : controls, crown, finale =>
    finale ? finalJar() : initialGame(readSave(null)));
  return <Kitchen game={game} dispatch={dispatch} offline={false} />;
}
