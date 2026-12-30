import { recipes } from '../../prototype/recipes.js';
import type { Game } from '../game/game';

export type Batch = Extract<Game, { screen: 'label' }>;
export type JamAward = { tier: 0 | 1 | 2; title: string; caption: string; message: string };

export function jamAward({ fresh, recipe, save }: Batch): JamAward | null {
  if (!fresh) return null;
  const count = save.jars[recipe.key];
  const tier = count > 1 ? 0 : save.recent.length === recipes.length ? 2 : 1;
  const caption = tier === 2 ? `All ${recipes.length}!` : tier === 1 ? 'New jam!'
    : count < 10000 ? `Jar #${count}` : 'Bravo!';
  return { tier, title: recipe.name, caption, message: `Congrats! ${recipe.name}. ${caption}` };
}
