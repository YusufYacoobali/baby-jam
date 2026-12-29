import { blend, fruits, recipes } from '../../prototype/recipes.js';

export { fruits, recipes };
export type Recipe = (typeof recipes)[number];
export type Collection = Record<string, number>;
export type Texture = 'chunky' | 'silky';
export type Save = {
  jars: Collection;
  textures: Record<string, Texture>;
  recent: string[];
  sound: boolean;
};

// The first kitchen keeps the existing storage key. A future kitchen gets its
// own shelf and recipe namespace without rewriting any of these flavour IDs.
export function shelfKey(kitchenId: string) {
  return kitchenId === 'orchard' ? 'baby-jam.v1' : `baby-jam.${kitchenId}.v1`;
}
export const saveKey = shelfKey('orchard');

type Counter = { screen: 'pick' } | { screen: 'taste'; recipe: Recipe; fresh: boolean };
type Phase =
  | Counter
  | { screen: 'shelf'; previous: Counter }
  | { screen: 'mash'; recipe: Recipe; initialId?: number; burst: number[]; texture: Texture };

export type Game = {
  selected: number[];
  save: Save;
  hint?: Recipe;
  face?: Recipe;
} & Phase;
export type Action =
  | { type: 'fruit' | 'burst'; id: number }
  | { type: 'start'; id?: number }
  | { type: 'taste'; key: string }
  | { type: 'sound' | 'silky' | 'collect' | 'shelf' | 'hint' | 'back' | 'bite' };

export function readSave(raw: string | null): Save {
  // Parse failures must reach the storage layer. Never silently replace an
  // unreadable collection with an empty one.
  const data = raw === null ? null : JSON.parse(raw);
  const jars: Collection = {};
  const textures: Save['textures'] = {};
  for (const { key } of recipes) {
    const n = data?.jars?.[key];
    if (!Number.isSafeInteger(n) || n <= 0) continue;
    jars[key] = n;
    textures[key] = data?.textures?.[key] === 'silky' ? 'silky' : 'chunky';
  }
  // Both the prototype (recent) and the first native build (no recent) work.
  const order = new Set<string>();
  if (Array.isArray(data?.recent)) {
    for (const key of data.recent) {
      if (typeof key === 'string' && Object.hasOwn(jars, key)) order.add(key);
    }
  }
  for (const { key } of recipes) if (jars[key]) order.add(key);
  return { jars, textures, recent: [...order], sound: data?.sound !== false };
}

export function initialGame(save: Save): Game {
  return { screen: 'pick', selected: [], save, face: undefined, hint: undefined };
}

export function findRecipe(key?: string) {
  return recipes.find(r => r.key === key);
}

export function nextMystery(save: Save) {
  // The first clues let players build on their previous combination. After
  // those, alternate the sizes of the missing recipes to keep clues varied.
  for (const key of ['04', '034', '125', '035']) {
    if (!save.jars[key]) return findRecipe(key);
  }
  const size = save.recent.length % 3 + 1;
  return recipes.find(r => !save.jars[r.key] && r.ids.length === size)
    ?? recipes.find(r => !save.jars[r.key]);
}

export function canPour(game: Game) {
  return game.screen === 'mash' && game.burst.length === game.recipe.ids.length;
}

export function play(state: Game, action: Action): Game {
  const { selected, save, face, hint } = state;
  const counter = { selected, save, face, hint };
  switch (action.type) {
    case 'fruit': {
      if (!Number.isInteger(action.id) || !fruits[action.id]) return state;
      if (state.screen === 'taste') {
        return { ...counter, screen: 'pick', selected: [action.id], hint: undefined };
      }
      if (state.screen !== 'pick') return state;
      if (selected.includes(action.id)) {
        return { ...state, selected: selected.filter(id => id !== action.id) };
      }
      if (selected.length >= 3) return state;
      return {
        ...state, selected: [...selected, action.id],
        hint: hint?.ids.includes(action.id) ? hint : undefined,
      };
    }
    case 'sound':
      return { ...state, save: { ...save, sound: !save.sound } };
    case 'start': {
      if (state.screen !== 'pick') return state;
      const recipe = blend(selected);
      if (!recipe) return state;
      const initialId = action.id !== undefined && selected.includes(action.id) ? action.id : undefined;
      return { ...counter, screen: 'mash', recipe, initialId, burst: [], texture: 'chunky' };
    }
    case 'burst':
      if (state.screen !== 'mash' || !selected.includes(action.id) || state.burst.includes(action.id)) return state;
      return { ...state, burst: [...state.burst, action.id] };
    case 'silky':
      return state.screen === 'mash' && canPour(state) && state.texture !== 'silky'
        ? { ...state, texture: 'silky' } : state;
    case 'collect': {
      if (state.screen !== 'mash' || !canPour(state)) return state;
      const { recipe, texture } = state;
      const { key } = recipe;
      const count = Math.min(Number.MAX_SAFE_INTEGER, (save.jars[key] ?? 0) + 1);
      const jars = { ...save.jars, [key]: count };
      const textures = { ...save.textures, [key]: texture };
      const recent = [key, ...save.recent.filter(other => other !== key)];
      return {
        save: { ...save, jars, textures, recent }, selected: [], face,
        screen: 'taste', recipe, fresh: true,
      };
    }
    case 'shelf': {
      if (state.screen === 'mash' || state.screen === 'shelf') return state;
      const previous: Counter = state.screen === 'pick'
        ? { screen: 'pick' }
        : { screen: 'taste', recipe: state.recipe, fresh: false };
      return { ...counter, screen: 'shelf', previous };
    }
    case 'taste': {
      if (state.screen !== 'shelf' && state.screen !== 'pick') return state;
      const recipe = findRecipe(action.key);
      if (!recipe || !save.jars[action.key]) return state;
      return { ...counter, screen: 'taste', recipe, fresh: false };
    }
    case 'bite':
      return state.screen === 'taste' ? { ...state, face: state.recipe } : state;
    case 'hint': {
      if (state.screen !== 'shelf' && state.screen !== 'pick') return state;
      const clue = nextMystery(save);
      if (!clue) return state;
      return { ...counter, screen: 'pick', hint: clue, selected: selected.filter(id => clue.ids.includes(id)) };
    }
    case 'back':
      if (state.screen === 'shelf') return { ...counter, ...state.previous };
      return { ...counter, screen: 'pick' };
  }
}
