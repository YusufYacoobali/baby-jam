import { useReducer } from 'react';
import { initialGame, play, readSave, recipes } from '../game/game';
import { Kitchen } from '../ui/Kitchen';

function finalJar() {
  const pixie = recipes[40];
  const jars = Object.fromEntries(recipes.filter(r => r !== pixie).map(r => [r.key, 1]));
  let game = initialGame(readSave(JSON.stringify({ jars })));
  for (const id of pixie.ids) game = play(game, { type: 'fruit', id });
  game = play(game, { type: 'start' });
  for (const id of pixie.ids) game = play(game, { type: 'burst', id });
  game = play(game, { type: 'ready' });
  game = play(game, { type: 'pour' });
  return play(game, { type: 'collect' });
}

// This reducer lives outside the saved session. Reload to replay the finale.
export default function CrownPreview() {
  const [game, dispatch] = useReducer(play, undefined, finalJar);
  return <Kitchen game={game} dispatch={dispatch} offline={false} />;
}
