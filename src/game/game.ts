import { blend, fruits, recipes } from '../../prototype/recipes.js';

export { fruits, recipes };
export type Recipe = (typeof recipes)[number];
export type Collection = Record<string, number>;
export type Save = { jars: Collection; sound: boolean };
export const saveKey = 'baby-jam.v1';
export const hitsPerBatch = 12;

type Phase =
  | { screen: 'pick' | 'shelf' }
  | { screen: 'mash'; recipe: Recipe; hits: number }
  | { screen: 'prize'; recipe: Recipe };

export type Game = { selected: number[]; save: Save } & Phase;
export type Action =
  | { type: 'fruit'; id: number }
  | { type: 'sound' | 'start' | 'hit' | 'collect' | 'shelf' | 'back' };

export function readSave(raw: string | null): Save {
  const data = raw === null ? null : JSON.parse(raw);
  const jars: Collection = {};
  for (const { key } of recipes) {
    const n = data?.jars?.[key];
    if (Number.isSafeInteger(n) && n > 0) jars[key] = n;
  }
  return { jars, sound: data?.sound !== false };
}

export function initialGame(save: Save): Game {
  return { screen: 'pick', selected: [], save };
}

export function play(state: Game, action: Action): Game {
  const { selected, save } = state;
  switch (action.type) {
    case 'fruit': {
      if (state.screen !== 'pick' || !Number.isInteger(action.id) || !fruits[action.id]) return state;
      if (selected.includes(action.id)) {
        return { ...state, selected: selected.filter(id => id !== action.id) };
      }
      return selected.length < 3 ? { ...state, selected: [...selected, action.id] } : state;
    }
    case 'sound':
      return { ...state, save: { ...save, sound: !save.sound } };
    case 'start': {
      if (state.screen !== 'pick') return state;
      const recipe = blend(selected);
      return recipe ? { screen: 'mash', selected, recipe, hits: 0, save } : state;
    }
    case 'hit':
      if (state.screen !== 'mash' || state.hits >= hitsPerBatch) return state;
      return { ...state, hits: state.hits + 1 };
    case 'collect': {
      if (state.screen !== 'mash' || state.hits < hitsPerBatch) return state;
      const { key } = state.recipe;
      const jars = { ...save.jars, [key]: (save.jars[key] ?? 0) + 1 };
      return { ...initialGame({ ...save, jars }), screen: 'prize', recipe: state.recipe };
    }
    case 'shelf':
      return { screen: 'shelf', selected, save };
    case 'back':
      return { screen: 'pick', selected, save };
  }
}
