// The kitchen uses points, but this surface always measures 640 units across.
// Keep the simulation on one thread. Mutations here affect only this bowl, and
// only the small event queue crosses back to React for sound and saving.
export const SIDE = 640;
export const C = SIDE / 2;
export const R = 260;
export const MASH_SECONDS = 30;
export const WAVES = 5;
const TAU = Math.PI * 2;
const maxPieces = 16;
const gatherAfter = 900;
const outerOrbit = 202;
const tapPressure = 0.35;
const holdRate = (1 - tapPressure) / 0.4;

export type Point = { x: number; y: number };
type Round = Point & { r: number; id: number };
export type Whole = Round & {
  pressure: number;
  dent: number;
  velocity: number;
  rock: number;
  burstAt: number;
  touchedAt: number;
};
export type Piece = Round & {
  vx: number;
  vy: number;
  spin: number;
  angle: number;
  born: number;
  stroke: number;
  kind: number;
};
export type Bubble = Round & { born: number };
export type Drop = Round & {
  vx: number;
  vy: number;
  born: number;
  life: number;
  kind: 'juice' | 'seed' | 'star' | 'ribbon' | 'cube' | 'grape' | 'daisy';
};
export type Ring = Round & { born: number; big: boolean };
type Trail = Point & { born: number; first: boolean };
type Seed = Point & { born: number; angle: number };
export type MashSound = 'squeeze' | 'burst' | 'pop' | 'swirl';
export type MashEvent = { kind: MashSound | 'silky' | 'ready' | 'wave'; id: number };
// Milliseconds on the UI runtime clock. A negative end means the original
// stand finger is still down, even if React has already opened the bowl.
export type EntryStroke = {
  token: number;
  start: number;
  end: number;
  cancelled: boolean;
  dx: number;
  dy: number;
};
export type MashState = {
  whole: Whole[];
  pieces: Piece[];
  bubbles: Bubble[];
  drops: Drop[];
  rings: Ring[];
  trail: Trail[];
  seeds: Seed[];
  events: MashEvent[];
  time: number;
  clock: number;
  entry: number;
  touched: number;
  down: boolean;
  stroke: number;
  finger: Point;
  target: number;
  direction: number;
  burstCount: number;
  poolAt: number;
  active: number;
  pressedAt: number;
  lastLift: number;
  swept: number;
  wave: number;
  waveAt: number;
  nextPulse: number;
  refillAt: number;
  readyAt: number;
  readyStroke: number;
  smoothAt: number;
  spin: number;
  angle: number;
  stirred: number;
  nextBubble: number;
  nextStir: number;
  nextPop: number;
  grapesPopped: number;
  nextGrape: number;
  seedGap: number;
  nextSpritz: number;
  reduced: boolean;
  seed: number;
};

export function clamp(n: number, min = 0, max = 1) {
  'worklet';
  return Math.max(min, Math.min(max, n));
}

// xorshift gives deterministic scattering and bubbling in tests and replays.
function rand(m: MashState) {
  'worklet';
  let x = m.seed;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  m.seed = x;
  return (x >>> 0) / 4294967296;
}

function distance(a: Point, b: Point) {
  'worklet';
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Exact length of a swipe inside a round target. A fast sweep can cross
// several fruit or pieces between consecutive native pointer events.
function cross(a: Point, b: Point, length: number, p: Round, radius: number) {
  'worklet';
  const dx = p.x - a.x;
  const dy = p.y - a.y;
  const along = (dx * (b.x - a.x) + dy * (b.y - a.y)) / length;
  const square = radius * radius - (dx * dx + dy * dy - along * along);
  if (square <= 0) return 0;
  const half = Math.sqrt(square);
  return Math.max(0, Math.min(length, along + half) - Math.max(0, along - half));
}

function nearest(items: (Round & { burstAt?: number })[], point: Point, extra: number, minRadius = 0) {
  'worklet';
  let found = -1;
  let best = Infinity;
  for (let i = 0; i < items.length; i++) {
    const p = items[i];
    if (p.burstAt !== undefined && p.burstAt >= 0) continue;
    const d = distance(p, point);
    const edge = d - p.r;
    if (d <= Math.max(p.r + extra, minRadius) && edge < best) {
      best = edge;
      found = i;
    }
  }
  return found;
}

function ring(m: MashState, p: Round, big = false) {
  'worklet';
  if (m.rings.length >= 12) m.rings.shift();
  m.rings.push({ x: p.x, y: p.y, r: p.r, id: p.id, born: m.time, big });
}

function spray(m: MashState, p: Round & { kind?: number }, count: number, burst = false) {
  'worklet';
  ring(m, p, burst);
  if (m.reduced) return;
  const { id } = p;
  for (let i = 0; i < count; i++) {
    const jet = burst && id === 4 && i % 4 !== 0;
    const a = jet ? m.direction + (rand(m) - 0.5) * 0.54 : (i + rand(m)) * TAU / count;
    const speed = (jet ? 830 : burst ? 530 : 325) * (0.52 + rand(m) * 0.73);
    const dx = Math.cos(a), dy = Math.sin(a);
    const kind = p.kind === 3 && i % 3 === 0 ? 'daisy'
      : i % (p.kind === 4 ? 3 : 7) === 0 ? 'star'
      : id === 0 && i % 2 ? 'seed'
      : id === 2 && i % 3 === 1 ? 'ribbon'
      : id === 3 && i % 3 === 2 ? 'grape'
      : id === 5 && i % 2 ? 'cube'
      : 'juice';
    const r = (burst ? 10 : 6) * (0.68 + rand(m)) * (kind === 'seed' ? 0.66 : 1);
    if (m.drops.length >= 84) m.drops.shift();
    const d = p.r * (burst ? 0.11 + rand(m) * 0.6 : 0.44);
    m.drops.push({
      id, kind, r, born: m.time, life: (burst ? 0.47 : 0.27) + rand(m) * 0.16,
      x: p.x + dx * d, y: p.y + dy * d,
      vx: dx * speed, vy: dy * speed - (jet ? 25 : 135),
    });
  }
}

function spritz(m: MashState, p: Whole) {
  'worklet';
  if (m.reduced || (p.id !== 4 && p.id !== 0) || m.time < m.nextSpritz) return;
  m.nextSpritz = m.time + 0.047;
  const lemon = p.id === 4;
  for (let i = 0; i < 3; i++) {
    const a = m.direction + (rand(m) - 0.5) * (lemon ? 0.31 : Math.PI);
    const dx = Math.cos(a), dy = Math.sin(a);
    const speed = lemon ? 475 + i * 125 : 130 + i * 60;
    if (m.drops.length >= 84) m.drops.shift();
    m.drops.push({
      id: p.id, kind: lemon ? 'juice' : 'seed', r: 5.5 + rand(m) * 4,
      x: p.x + dx * p.r * 0.77, y: p.y + dy * p.r * 0.7,
      vx: dx * speed, vy: dy * speed - 45, born: m.time, life: 0.24 + i * 0.043,
    });
  }
}

function scatter(m: MashState, p: Whole) {
  'worklet';
  const count = [0, 10, 6, 5][m.whole.length];
  const offset = rand(m) * TAU;
  for (let i = 0; i < count; i++) {
    const a = offset + i * TAU / count;
    const speed = m.reduced ? 0 : 240 + rand(m) * 235;
    const d = p.r * (m.reduced ? 0.68 : 0.25 + rand(m) * 0.21);
    m.pieces.push({
      x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a),
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      r: 31 + rand(m) * 11, id: p.id, angle: rand(m) - 0.5,
      kind: i % 3, spin: m.reduced ? 0 : rand(m) * 6 - 3, born: m.time, stroke: m.stroke,
    });
  }
}

function popSound(m: MashState, id: number) {
  'worklet';
  if (m.time >= m.nextPop) {
    m.events.push({ kind: 'pop', id });
    m.nextPop = m.time + 0.058;
  }
}

// A quick downward swipe can span a whole bunch in one frame. Space out
// the little pops so each row is still audible and visible.
function unzip(m: MashState, p: Whole) {
  'worklet';
  const row = m.grapesPopped + 1;
  if (row > 3 || p.pressure < row * 0.26 || m.time < m.nextGrape) return;
  const side = row % 2 ? 1 : -1;
  spray(m, { id: 3, x: p.x + side * p.r * 0.42, y: p.y + (row - 2) * p.r * 0.4, r: 26 }, 5);
  popSound(m, 3);
  m.grapesPopped = row;
  m.nextGrape = m.time + 0.068;
}

function squeeze(m: MashState, p: Whole, amount: number, first = false) {
  'worklet';
  if (p.burstAt >= 0) return;
  if (first) {
    p.touchedAt = m.time;
    p.dent = Math.min(0.89, p.dent + 0.23);
    p.velocity = 2.3;
    m.events.push({ kind: 'squeeze', id: p.id });
    for (const other of m.whole) {
      if (other.id !== p.id) other.rock = other.x < p.x ? 1 : -1;
    }
  }
  p.pressure = Math.min(1, p.pressure + amount);
  if (p.id === 3) unzip(m, p);
  if (p.pressure < 1 - 1e-8) return;
  p.pressure = 1;
  p.burstAt = m.time;
  m.burstCount++;
  m.target = -1;
  m.events.push({ kind: 'burst', id: p.id });
  spray(m, p, p.id === 4 ? 37 : 30, true);
  scatter(m, p);
  for (const other of m.whole) other.rock = other.x < p.x ? -1.5 : 1.5;
  if (m.burstCount === m.whole.length) {
    m.poolAt = m.time;
    m.nextPulse = m.time + 0.44;
    m.refillAt = m.active + 0.65;
    m.spin = 1.7;
  }
}

function pop(m: MashState, index: number) {
  'worklet';
  const smooth = m.smoothAt >= 0;
  const items = smooth ? m.bubbles : m.pieces;
  const p = items[index];
  items.splice(index, 1);
  const kind = 'kind' in p ? p.kind : -1;
  spray(m, p, smooth ? 5 : kind === 5 ? 17 : kind === 3 || kind === 4 ? 12 : 9);
  popSound(m, p.id);
  m.spin += m.spin < 0 ? -0.38 : 0.38;
  if (!smooth && !m.pieces.length && m.readyAt >= 0) {
    m.events.push({ kind: 'silky', id: p.id });
    m.smoothAt = m.time;
    m.spin = m.spin < 0 ? -3.1 : 3.1;
    m.nextBubble = m.time + 0.06;
  }
}

// Daisies, stars and little whole fruit surface as the jam folds over itself.
// A quick swirl digs up the next pocket sooner. The simulation only keeps a
// bowlful at once, even during continuous back-and-forth swipes.
function surface(m: MashState, count: number, milestone: boolean) {
  'worklet';
  const phase = rand(m) * TAU;
  const first = Math.floor(rand(m) * m.whole.length);
  for (let i = 0; i < count; i++) {
    const themed = m.wave > 0 && (milestone || i % 2 === 0);
    const kind = !themed ? Math.floor(rand(m) * 3)
      : m.wave < 4 ? m.wave + 2 : 3 + i % 3;
    const angle = phase + (i + rand(m) * 0.23) * TAU / count;
    const orbit = i % 2 ? 159 + rand(m) * 39 : 71 + rand(m) * 56;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const speed = m.reduced ? 0 : 75 + rand(m) * 135;
    const piece = {
      x: C + dx * orbit, y: C + dy * orbit, vx: dx * speed, vy: dy * speed,
      r: (themed ? 36 : 29) + rand(m) * 9, id: m.whole[(i + first) % m.whole.length].id,
      kind, angle: rand(m) - 0.5, spin: m.reduced ? 0 : rand(m) * 5 - 2.5,
      born: m.time, stroke: m.stroke,
    };
    if (m.pieces.length < maxPieces) m.pieces.push(piece);
    else if (milestone) {
      // A slower stir may still have a full bowl. Reveal the new shapes
      // where the old ones were sitting instead of piling more on top.
      const p = m.pieces[i];
      p.kind = kind;
      p.born = m.time;
      p.stroke = m.stroke;
    }
  }
  m.refillAt = m.active + 0.76 - Math.min(4, m.wave) * 0.07;
}

function mix(m: MashState, seconds: number) {
  'worklet';
  if (m.poolAt < 0 || m.readyAt >= 0 || seconds <= 0) return;
  m.active += seconds;
  const wave = Math.floor((m.active + 1e-8) * WAVES / MASH_SECONDS);
  if (wave > m.wave) {
    m.wave = wave;
    m.waveAt = m.time;
    const id = m.whole[wave % m.whole.length].id;
    if (wave >= WAVES) {
      m.active = MASH_SECONDS;
      m.readyAt = m.time;
      m.readyStroke = m.stroke;
      m.stirred = 0;
      // A final handful gives even a fast stirrer the choice between
      // pouring chunky jam now or stirring the last morsels away.
      surface(m, Math.max(0, 7 - m.pieces.length), true);
      // Recoil carries the last pieces back from the rim into easy reach.
      if (!m.reduced) for (const p of m.pieces) {
        p.vx = (C - p.x) * 1.22;
        p.vy = (C - p.y) * 1.22;
      }
      m.events.push({ kind: 'ready', id });
    } else {
      surface(m, 6, true);
      m.events.push({ kind: 'wave', id: wave });
    }
    m.spin = m.spin < 0 ? -4.6 : 4.6;
    spray(m, { x: C, y: C, r: 93, id }, 20, true);
    popSound(m, id);
  } else if (m.pieces.length <= 4 || (m.pieces.length < 10 && m.active >= m.refillAt)) {
    surface(m, m.pieces.length <= 4 ? 7 : 4, false);
  }
}

function inJam(m: MashState) {
  'worklet';
  // A swipe can cross the full dish between two sampled points outside it.
  return m.poolAt >= 0 && (Math.hypot(m.finger.x - C, m.finger.y - C) <= R + 14 || m.time - m.swept < 0.12);
}

// A held finger draws in one piece at a time. The pulse stops instantly on
// lift, and at the chunky stage so a long hold can never skip the choice.
function knead(m: MashState, dt: number) {
  'worklet';
  if (!m.down || m.readyAt >= 0 || !inJam(m)) return;
  mix(m, dt);
  if (m.readyAt >= 0 || m.time < m.nextPulse - 0.21 || !m.pieces.length) return;
  const i = nearest(m.pieces, m.finger, 560);
  if (i < 0) return;
  const p = m.pieces[i];
  if (m.time >= m.nextPulse) {
    ring(m, { ...m.finger, r: 40, id: p.id });
    pop(m, i);
    m.nextPulse = m.time + 0.38;
  } else if (!m.reduced) {
    const pull = Math.min(1, dt * 8);
    p.x += (m.finger.x - p.x) * pull;
    p.y += (m.finger.y - p.y) * pull;
  }
}

export function press(m: MashState, x: number, y: number, scale = 1, assisted = false) {
  'worklet';
  if (m.down || !Number.isFinite(x + y) || Math.hypot(x - C, y - C) > 306) return;
  m.finger = { x, y };
  m.down = true;
  m.stroke++;
  m.seedGap = 22;
  m.pressedAt = m.time;
  m.touched = m.time;
  m.swept = -1;
  m.nextPulse = m.time + 0.41;
  m.direction = -Math.PI / 2;
  if (m.trail.length >= 38) m.trail.shift();
  m.trail.push({ x, y, first: true, born: m.time });
  m.target = nearest(m.whole, m.finger, 5);
  if (m.target >= 0) {
    squeeze(m, m.whole[m.target], tapPressure, true);
    return;
  }
  // Only a new tap can continue a rhythm. Idle frames never advance the
  // recipe. Switch and screen-reader actions can have a slower cadence,
  // but still cannot credit more than the real interval between actions.
  if (m.lastLift >= 0 && inJam(m)) {
    const gap = m.time - m.lastLift;
    if (assisted || gap <= 0.95) mix(m, Math.min(1, gap));
  }
  const items = m.smoothAt >= 0 ? m.bubbles : m.pieces;
  // Keep small pieces and bubbles tappable across 48 screen points. When
  // targets overlap, the nearest visible edge still wins a single pop.
  const index = nearest(items, m.finger, 19, 24 / scale);
  if (index >= 0) pop(m, index);
  else if (m.burstCount) {
    const id = m.whole[0].id;
    spray(m, { x, y, r: 28, id }, 5);
    popSound(m, id);
    m.spin += 0.56;
    // An empty tap displaces the jam and draws a piece into the next tap.
    if (!m.reduced && m.readyAt < 0 && inJam(m)) {
      const piece = m.pieces[nearest(m.pieces, m.finger, 560)];
      if (piece) {
        piece.vx = (x - piece.x) * 4.2;
        piece.vy = (y - piece.y) * 4.2;
      }
    }
  }
}

// Separate soft pieces and let them bounce off the rim and any whole fruit.
function collide(p: Piece, other: Round, moveOther: boolean) {
  'worklet';
  const d = distance(p, other);
  const push = p.r + other.r * (moveOther ? 1 : 0.94) + 3 - d;
  if (push <= 0) return;
  const nx = d ? (p.x - other.x) / d : 1;
  const ny = d ? (p.y - other.y) / d : 0;
  const step = push * (moveOther ? 0.5 : 1);
  p.x += nx * step;
  p.y += ny * step;
  if (moveOther) {
    other.x -= nx * step;
    other.y -= ny * step;
  }
}

function settle(m: MashState, dt: number) {
  'worklet';
  const drag = Math.exp(-3.6 * dt);
  for (const p of m.pieces) {
    const spin = m.reduced ? 0 : m.spin * dt * 0.083;
    const dx = p.x - C;
    p.x += p.vx * dt - spin * (p.y - C);
    p.y += p.vy * dt + spin * dx;
    p.angle += p.spin * dt;
    p.vx *= drag;
    p.vy *= drag;
    p.spin *= drag;
  }
  for (let i = 0; i < m.pieces.length; i++) {
    const p = m.pieces[i];
    for (let j = i + 1; j < m.pieces.length; j++) collide(p, m.pieces[j], true);
    for (const f of m.whole) if (f.burstAt < 0) collide(p, f, false);
    const d = Math.hypot(p.x - C, p.y - C);
    const limit = R - p.r - 8;
    if (d <= limit) continue;
    const nx = (p.x - C) / d, ny = (p.y - C) / d;
    const bounce = Math.max(0, p.vx * nx + p.vy * ny) * 1.62;
    p.x = C + nx * limit;
    p.y = C + ny * limit;
    p.vx -= nx * bounce;
    p.vy -= ny * bounce;
  }
}

export function release(m: MashState, cancelled = false) {
  'worklet';
  if (!m.down) return;
  // A quick sweep can empty the dish and lift between animation frames.
  if (!cancelled && m.poolAt >= 0 && m.readyAt < 0 && !m.pieces.length) surface(m, 7, false);
  if (m.reduced && m.pieces.length) settle(m, 0);
  m.lastLift = !cancelled && inJam(m) && m.time - m.pressedAt <= 0.35 ? m.time : -1;
  m.down = false;
  m.entry = 0;
  m.target = -1;
  m.touched = m.time;
}

function scatterSeeds(m: MashState, a: Point, b: Point, length: number) {
  'worklet';
  const strawberry = m.whole.find(p => p.id === 0);
  if (!strawberry || strawberry.burstAt < 0) return;
  const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
  let gap = m.seedGap;
  // Keep the spacing in bowl units, regardless of touch event frequency.
  // At most one full diameter of seeds can be visible in a straight swipe.
  for (let i = 0; i < 16 && gap < length; i++, gap += 43) {
    const drift = (rand(m) - 0.5) * 42;
    const x = a.x + gap * dx + drift * dy;
    const y = a.y + gap * dy - drift * dx;
    if (Math.hypot(x - C, y - C) > R) continue;
    if (m.seeds.length >= 18) m.seeds.shift();
    m.seeds.push({ x, y, angle: rand(m) * 360, born: m.time });
  }
  m.seedGap = Math.max(0, gap - length);
}

export function rub(m: MashState, x: number, y: number) {
  'worklet';
  if (!m.down || !Number.isFinite(x + y)) return;
  const start = m.finger;
  const end = { x, y };
  const length = distance(start, end);
  if (length < 1) return;
  m.finger = end;
  m.direction = Math.atan2(y - start.y, x - start.x);
  m.touched = m.time;
  if (m.trail.length >= 38) m.trail.shift();
  m.trail.push({ x, y, first: false, born: m.time });
  // Sweep in reverse order to keep indices stable while removing hit pieces.
  const items = m.smoothAt >= 0 ? m.bubbles : m.pieces;
  const reach = 19 + (m.smoothAt >= 0 || m.readyAt < 0 ? 0 : clamp(m.stirred / 2300) * (m.reduced ? 74 : 37));
  const reveal = m.stroke === m.readyStroke && m.time - m.readyAt < 0.36;
  for (let i = items.length - 1; i >= 0; i--) {
    const p = items[i];
    // Let new pieces emerge under the stroke that created them, but
    // always honour a new swipe, even immediately after the burst.
    if (reveal || ('stroke' in p && p.stroke === m.stroke && m.time - p.born < 0.15)) continue;
    if (cross(start, end, length, p, p.r + reach) > 0) pop(m, i);
  }
  // While zooming, use just the seat under the original finger. The
  // enlarged fuzzy targets can overlap along the edge of a neighbouring fruit.
  const target = m.entry ? m.target : nearest(m.whole, end, 5);
  for (let i = 0; i < m.whole.length; i++) {
    if (m.entry && i !== target) continue;
    const p = m.whole[i];
    if (p.burstAt >= 0) continue;
    const moved = cross(start, end, length, p, p.r + 5);
    if (!moved) continue;
    spritz(m, p);
    const grapeZip = p.id === 3 && y > start.y ? 1.45 : 1;
    squeeze(m, p, grapeZip * moved / (1.15 * p.r), i !== m.target && m.time - p.touchedAt > 0.16);
  }
  m.target = target >= 0 && m.whole[target].burstAt < 0 ? target : -1;
  scatterSeeds(m, start, end, length);
  if (m.poolAt < 0) return;
  const stirred = cross(start, end, length, { x: C, y: C, r: R, id: 0 }, R);
  if (!stirred) return;
  m.swept = m.time;
  // Small sensor jitter under a held finger should not interrupt the pulse.
  if (length >= 3.5) m.nextPulse = m.time + 0.39;
  m.stirred += stirred;
  const turn = (start.x - C) * (y - C) - (start.y - C) * (x - C);
  m.spin = clamp(m.spin + clamp(turn / 5200, -2, 2), -8, 8);
  if (m.readyAt < 0 || stirred > 100) {
    // Draw untouched pieces into the wake. Even a straight back-and-forth
    // motion keeps uncovering fresh pieces instead of carving an empty lane.
    const dx = x - start.x, dy = y - start.y;
    const strength = Math.min(stirred * 0.115, 55);
    for (const p of m.pieces) {
      const along = clamp(((p.x - start.x) * dx + (p.y - start.y) * dy) / (length * length));
      const towardX = start.x + along * dx - p.x, towardY = start.y + along * dy - p.y;
      const k = Math.min(1, strength / (Math.hypot(towardX, towardY) || 1));
      p.x += towardX * k;
      p.y += towardY * k;
    }
  } else if (m.stirred > 100) {
    // A sustained circular motion entrains the final pieces in the current.
    const orbit = Math.min(outerOrbit, Math.hypot(x - C, y - C));
    const flow = Math.min(0.3, Math.abs(turn) / 82000);
    // Without orbiting, small off-centre circles can miss the far side
    // forever. After a sustained stir draw pieces towards the finger.
    // Wide sweeps need time to bring the centre pieces out to the rim.
    const gather = m.reduced && m.stirred > gatherAfter &&
      (orbit < outerOrbit || m.stirred > 3 * TAU * R);
    const limit = m.reduced ? Math.min(7, stirred * 0.14) : Infinity;
    for (const p of m.pieces) {
      const dx = p.x - (gather ? x : C), dy = p.y - (gather ? y : C);
      const radius = Math.hypot(dx, dy) || 1;
      const shift = gather ? -limit : clamp((orbit - radius) * flow, -limit, limit);
      p.x += shift * dx / radius;
      p.y += shift * dy / radius;
    }
  }
  if (m.time >= m.nextStir) {
    m.events.push({ kind: 'swirl', id: m.whole[0].id });
    m.nextStir = m.time + 0.48;
  }
}

function bubble(m: MashState) {
  'worklet';
  m.nextBubble = m.time + 0.165;
  const angle = rand(m) * TAU;
  const d = Math.sqrt(rand(m)) * 197;
  const p = {
    x: C + Math.cos(angle) * d, y: C + Math.sin(angle) * d,
    id: m.whole[Math.floor(rand(m) * m.whole.length)].id,
    r: 23 + rand(m) * 19, born: m.time,
  };
  for (const other of m.bubbles) if (distance(p, other) < p.r + other.r + 9) return;
  m.bubbles.push(p);
}

export function advance(m: MashState, dt: number) {
  'worklet';
  m.time += dt;
  knead(m, dt);
  if (m.target >= 0) squeeze(m, m.whole[m.target], dt * holdRate);
  for (let i = 0; i < m.whole.length; i++) {
    const p = m.whole[i];
    if (p.id === 3) unzip(m, p);
    if (p.burstAt >= 0) continue;
    const dent = p.pressure * (i === m.target ? 1 : 0.46);
    // Substeps keep the spring stable on slower devices.
    for (let left = dt; left > 0; left -= 0.012) {
      const step = Math.min(left, 0.012);
      p.velocity += ((dent - p.dent) * 620 - 29 * p.velocity) * step;
      p.dent += p.velocity * step;
    }
    p.rock *= Math.exp(-5.2 * dt);
  }
  m.spin *= Math.exp(-2.7 * dt);
  m.angle += (m.spin + 0.105) * dt;
  // A gathered cluster should stop moving as soon as the finger lifts.
  if (m.pieces.length && (!m.reduced || m.down)) settle(m, dt);
  if (m.smoothAt >= 0 && m.bubbles.length < 7 && m.time >= m.nextBubble) bubble(m);
  for (let i = m.drops.length - 1; i >= 0; i--) {
    if (m.time - m.drops[i].born > m.drops[i].life) m.drops.splice(i, 1);
  }
  while (m.trail.length && m.time - m.trail[0].born > 0.42) m.trail.shift();
  while (m.seeds.length && m.time - m.seeds[0].born > 0.96) m.seeds.shift();
  while (m.rings.length && m.time - m.rings[0].born > 0.61) m.rings.shift();
}

function elapsed(m: MashState, milliseconds: number) {
  'worklet';
  // Integrate pressure between frames too. Bound a suspended app's catch-up.
  for (let left = Math.min(milliseconds, 460); left > 0; left -= 40) {
    advance(m, Math.min(left, 40) / 1000);
  }
}

export function tick(m: MashState, now: number, stroke?: EntryStroke, scale = 1) {
  'worklet';
  const last = m.clock;
  m.clock = now;
  if (!m.entry) {
    if (last >= 0) elapsed(m, now - last);
    return;
  }
  if (!stroke || stroke.token !== m.entry || stroke.cancelled) {
    release(m, true);
    return;
  }
  // The first frame can arrive after the lift. Charge only the time held,
  // then let the spring relax over the remainder of the frame.
  const through = stroke.end < 0 ? now : Math.min(stroke.end, now);
  elapsed(m, through - Math.max(last, stroke.start));
  if (m.target >= 0 && Math.hypot(stroke.dx, stroke.dy) > 3) {
    // Follow finger travel relative to the original fruit. The zoom itself
    // moves the bowl by hundreds of points and must never count as a rub.
    const p = m.whole[m.target];
    const factor = Math.min(1 / scale, p.r / Math.hypot(stroke.dx, stroke.dy));
    rub(m, p.x + stroke.dx * factor, p.y + stroke.dy * factor);
  }
  if (stroke.end >= 0 || m.target < 0) release(m);
  elapsed(m, now - through);
}

// One interaction at a time for VoiceOver, TalkBack and keyboard activation.
export function activate(m: MashState) {
  'worklet';
  if (m.down) return;
  const item = m.whole.find(p => p.burstAt < 0) ?? m.pieces[0] ?? m.bubbles[0];
  press(m, item?.x ?? C, item?.y ?? C, 1, true);
  release(m);
}

const layouts = [
  [[320, 320, 198]],
  [[206, 378, 142], [434, 262, 142]],
  [[201, 389, 124], [320, 193, 124], [439, 389, 124]],
];

export function newMash(ids: number[], reduced = false, initialId?: number, order = ids, entry = 0): MashState {
  // Keep the recipe canonical while the zoom preserves each fruit's seat.
  const seats = order.length === ids.length && ids.every(id => order.includes(id)) ? order : ids;
  const whole = ids.map(id => {
    const [x, y, r] = layouts[ids.length - 1][seats.indexOf(id)];
    return { id, x, y, r, pressure: 0, dent: 0, velocity: 0, rock: 0, burstAt: -1, touchedAt: -1 };
  });
  const m: MashState = {
    whole, pieces: [], bubbles: [], drops: [], rings: [], trail: [], seeds: [], events: [],
    time: 0, clock: -1, entry: 0, touched: 0, down: false, stroke: 0, finger: { x: C, y: C }, target: -1, direction: 0,
    burstCount: 0, poolAt: -1, active: 0, pressedAt: 0, lastLift: -1, swept: -1, wave: 0, waveAt: -1,
    nextPulse: 0, refillAt: 0, readyAt: -1, readyStroke: -1, smoothAt: -1, spin: 0, angle: 0, stirred: 0,
    nextBubble: 0, nextStir: 0, nextPop: 0, nextSpritz: 0, grapesPopped: 0, nextGrape: 0, seedGap: 0, reduced,
    seed: ids.reduce((seed, id) => seed * 7 + id + 1, 64917),
  };
  const first = whole.find(p => p.id === initialId);
  if (first) {
    press(m, first.x, first.y);
    if (entry) m.entry = entry;
    else release(m);
  }
  return m;
}
