import { blend, fruits, recipes } from '../../prototype/recipes.js';

// A recipe's index is its permanent pantry position. The save stores jar
// details by fruit key, so even older saves use this order without migration.
export { fruits, recipes };
export type Recipe = (typeof recipes)[number];
export type Collection = Record<string, number>;
export type Texture = 'chunky' | 'silky';
export const stickers = ['Fruit', 'Sun', 'Flower', 'Rainbow', 'Bunny', 'Star'] as const;
export type JarLabel = { name: string; sticker: number };
export const nameLimit = 16;

export function cleanLabel(value: unknown): JarLabel {
  const raw = value as Partial<JarLabel> | undefined;
  const name = typeof raw?.name === 'string'
    ? Array.from(raw.name.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .replace(/\s+/g, ' ').trim()).slice(0, nameLimit).join('').trim() : '';
  const sticker = raw?.sticker ?? 0;
  return { name, sticker: Number.isInteger(sticker) && sticker >= 0 && sticker < stickers.length ? sticker : 0 };
}
export type Save = {
  jars: Collection;
  labels?: Record<string, JarLabel>;
  textures: Record<string, Texture>;
  recent: string[]; // Newest first for quick actions, independent of shelf position.
  sound: boolean;
};

// The first kitchen keeps the existing storage key. A future kitchen gets its
// own shelf and recipe namespace without rewriting any of these flavour IDs.
export function shelfKey(kitchenId: string) {
  return kitchenId === 'orchard' ? 'baby-jam.v1' : `baby-jam.${kitchenId}.v1`;
}
export const saveKey = shelfKey('orchard');

type Serving = { recipe: Recipe; fresh: boolean; traitsActive: boolean };
type Counter = { screen: 'pick' } | ({ screen: 'taste' } & Serving);
type Phase =
  | Counter
  | ({ screen: 'label'; discovery?: 'pending' | 'show' | 'serve' | 'crown' | 'crownServe' } & Serving)
  | { screen: 'shelf'; previous: Counter }
  | { screen: 'mash'; recipe: Recipe; initialId?: number; burst: number[]; texture: Texture; ready: boolean; pouring: boolean };

export type Game = {
  selected: number[];
  save: Save;
  hint?: Recipe;
  face?: Recipe;
} & Phase;
export type Action =
  | { type: 'fruit' | 'burst'; id: number }
  | { type: 'start'; id?: number }
  | { type: 'taste' | 'shuffle'; key: string }
  | { type: 'label'; label: JarLabel }
  | { type: 'hint'; key?: string }
  | { type: 'sound' | 'ready' | 'pour' | 'silky' | 'collect' | 'shelf' | 'back' | 'bite' | 'remix' | 'edit'
      | 'showDiscovery' | 'startCoronation' | 'finishDiscovery' | 'skipLabel' };

export function readSave(raw: string | null): Save {
  // Parse failures must reach the storage layer. Never silently replace an
  // unreadable collection with an empty one.
  const data = raw === null ? null : JSON.parse(raw);
  if (raw !== null && (!data || typeof data !== 'object' || Array.isArray(data) ||
    ('jars' in data && (!data.jars || typeof data.jars !== 'object' || Array.isArray(data.jars))))) {
    throw new TypeError('Unrecognizable Baby Jam collection');
  }
  const jars: Collection = {};
  const labels: Record<string, JarLabel> = {};
  const textures: Save['textures'] = {};
  for (const { key } of recipes) {
    const n = data?.jars?.[key];
    if (!Number.isSafeInteger(n) || n <= 0) continue;
    jars[key] = n;
    const label = cleanLabel(data?.labels?.[key]);
    if (label.name || label.sticker) labels[key] = label;
    textures[key] = data?.textures?.[key] === 'silky' ? 'silky' : 'chunky';
  }
  // Both the prototype (recent) and the first native build (no recent) work.
  const order = new Set<string>();
  if (Array.isArray(data?.recent)) {
    for (const key of data.recent) {
      if (typeof key === 'string' && Object.prototype.hasOwnProperty.call(jars, key)) order.add(key);
    }
  }
  for (const { key } of recipes) if (jars[key]) order.add(key);
  return { jars, textures, recent: [...order], sound: data?.sound !== false,
    ...(Object.keys(labels).length ? { labels } : {}) };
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

function variation(recipe: Recipe, save: Save) {
  const { ids } = recipe;
  if (ids.length >= 3) return;
  if (recipe.key === '04' && !save.jars['034']) return findRecipe('034');
  return recipes.find(r =>
    r.ids.length === ids.length + 1 && !save.jars[r.key] && ids.every(id => r.ids.includes(id)));
}

export function canPour(game: Game) {
  return game.screen === 'mash' && game.ready && game.burst.length === game.recipe.ids.length;
}

export function showingCoronation(game: Game) {
  return game.screen === 'label' && (game.discovery === 'crown' || game.discovery === 'crownServe');
}

export function showingDiscovery(game: Game) {
  return game.screen === 'label' && (game.discovery === 'show' || game.discovery === 'serve' || showingCoronation(game));
}

// Only the flight of the final *missing* recipe can hand its crown to Toast.
// A completed save, a replay or an edit must never start the ceremony.
export function earnsCrown(game: Game) {
  return game.screen === 'label' && (game.discovery === 'show' || game.discovery === 'serve')
    && game.fresh && game.save.recent.length === recipes.length && game.save.jars[game.recipe.key] === 1;
}

function toTaste({ discovery, ...rest }: Extract<Game, { screen: 'label' }>): Game {
  return { ...rest, screen: 'taste' };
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
      return { ...counter, screen: 'mash', recipe, initialId, burst: [], texture: 'chunky', ready: false, pouring: false };
    }
    case 'burst':
      if (state.screen !== 'mash' || !selected.includes(action.id) || state.burst.includes(action.id)) return state;
      return { ...state, burst: [...state.burst, action.id] };
    case 'ready':
      if (state.screen !== 'mash' || state.ready || state.burst.length !== state.recipe.ids.length) return state;
      return { ...state, ready: true };
    case 'pour':
      if (state.screen !== 'mash' || !canPour(state) || state.pouring) return state;
      return { ...state, pouring: true };
    case 'silky':
      return state.screen === 'mash' && !state.pouring && canPour(state) && state.texture !== 'silky'
        ? { ...state, texture: 'silky' } : state;
    case 'collect': {
      if (state.screen !== 'mash' || !state.pouring || !canPour(state)) return state;
      const { recipe, texture } = state;
      const { key } = recipe;
      const count = Math.min(Number.MAX_SAFE_INTEGER, (save.jars[key] ?? 0) + 1);
      const jars = { ...save.jars, [key]: count };
      const textures = { ...save.textures, [key]: texture };
      const recent = [key, ...save.recent.filter(other => other !== key)];
      return {
        save: { ...save, jars, textures, recent }, selected: [], face,
        screen: 'label', recipe, fresh: true, traitsActive: false,
        discovery: count === 1 ? 'pending' : undefined,
      };
    }
    case 'edit':
      return state.screen === 'taste' ? { ...state, screen: 'label', fresh: false } : state;
    // The jar is already saved. Only the presentation is transient. A child
    // who starts decorating during the reveal gets the flight on the way to Toast.
    case 'showDiscovery':
      return state.screen === 'label' && state.discovery === 'pending'
        ? { ...state, discovery: 'show' } : state;
    case 'startCoronation':
      if (state.screen !== 'label' || !earnsCrown(state)) return state;
      return { ...state, discovery: state.discovery === 'serve' ? 'crownServe' : 'crown' };
    case 'finishDiscovery':
      if (state.screen !== 'label') return state;
      if (state.discovery === 'show' || state.discovery === 'crown') return { ...state, discovery: undefined };
      return state.discovery === 'serve' || state.discovery === 'crownServe' ? toTaste(state) : state;
    case 'skipLabel':
    case 'label': {
      if (state.screen !== 'label' || showingDiscovery(state)) return state;
      const next: Game = state.discovery === 'pending' ? { ...state, discovery: 'serve' } : toTaste(state);
      if (action.type !== 'label') return next;
      const label = cleanLabel(action.label);
      const key = state.recipe.key;
      const old = save.labels?.[key] ?? { name: '', sticker: 0 };
      if (old.name === label.name && old.sticker === label.sticker) return next;
      const labels = { ...save.labels };
      if (label.name || label.sticker) labels[key] = label;
      else delete labels[key];
      return { ...next, save: { ...save, labels: Object.keys(labels).length ? labels : undefined } };
    }
    case 'shelf': {
      if (state.screen !== 'pick' && state.screen !== 'taste') return state;
      const previous: Counter = state.screen === 'pick'
        ? { screen: 'pick' }
        : { screen: 'taste', recipe: state.recipe, fresh: false, traitsActive: state.traitsActive };
      return { ...counter, screen: 'shelf', previous };
    }
    case 'taste': {
      if (state.screen !== 'shelf' && state.screen !== 'pick') return state;
      const recipe = findRecipe(action.key);
      if (!recipe || !save.jars[action.key]) return state;
      return { ...counter, screen: 'taste', recipe, fresh: false, traitsActive: false };
    }
    case 'bite':
      if (state.screen !== 'taste' || (state.traitsActive && state.face === state.recipe)) return state;
      return { ...state, face: state.recipe, traitsActive: true };
    case 'shuffle': {
      if (save.recent.length !== recipes.length || state.screen === 'shelf' || state.screen === 'label') return state;
      const next = findRecipe(action.key);
      if (!next || !save.jars[next.key]) return state;
      return state.screen === 'taste'
        ? { ...state, face: next, traitsActive: true }
        : { ...state, face: next };
    }
    case 'remix': {
      if (state.screen !== 'taste') return state;
      const { ids } = state.recipe;
      // Invite one more fruit to join a familiar mix. The existing batch is
      // always playable again, even with every combination discovered.
      const clue = variation(state.recipe, save);
      return { ...counter, screen: 'pick', selected: [...ids], hint: clue };
    }
    case 'hint': {
      if (state.screen !== 'shelf' && state.screen !== 'pick') return state;
      if (action.key !== undefined && state.screen !== 'shelf') return state;
      const clue = action.key !== undefined ? findRecipe(action.key)
        : state.screen === 'pick' && hint ? hint : nextMystery(save);
      if (!clue || save.jars[clue.key]) return state;
      return { ...counter, screen: 'pick', hint: clue, selected: selected.filter(id => clue.ids.includes(id)) };
    }
    case 'back':
      if (state.screen === 'mash' && state.pouring) return { ...state, pouring: false };
      if (state.screen === 'label') {
        if (showingDiscovery(state)) return play(state, { type: 'finishDiscovery' });
        return toTaste(state);
      }
      if (state.screen === 'shelf') return { ...counter, ...state.previous };
      return { ...counter, screen: 'pick' };
  }
}
