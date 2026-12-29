import { ClipOp } from '@shopify/react-native-skia';
import { ink, skin } from '../../prototype/art.js';
import type { Recipe, Texture } from '../game/game';
import { celebrateDuration, lidDelay, pourDuration, type PourLayout, type PourState } from '../game/pour';
import { begin, brush, dot, finish, oval, stamp, trace, type Drawing } from '../mash/paint';
import type { MashSprites } from '../mash/sprites';
import type { GlassSprites } from './glass';

const cream = '#fff9de';
const shadow = '#500939';
const tau = Math.PI * 2;
const clamp = (x: number) => {
  'worklet';
  return Math.min(1, Math.max(0, x));
};

type Art = { pieces: MashSprites; glass: GlassSprites; recipe: Recipe; texture: Texture; reduced: boolean };
type Stream = { time: number; sway: number; bend: number; pressure: number; surface: number; lip: number };

// The rim is a close-up of the pink ceramic bowl. The pool tips forward as
// the stream starts, then tilts back and leaves a little drip on the edge.
function rim(d: Drawing, art: Art, stream: Stream, flow: number) {
  'worklet';
  const { time, sway, lip } = stream;
  const x = 100 + sway;
  const c = d.canvas;
  c.save();
  c.translate(x, lip + 36);
  c.rotate(sway * 0.24, 0, -50);
  oval(d, 0, -161, 100, 161, '#ec4b83');
  oval(d, 0, -161, 100, 161, ink, 4);
  oval(d, 0, -166, 99, 159, '#ff8cb6');
  oval(d, 0, -170, 89, 156, cream);
  oval(d, 0, -170, 89, 156, ink, 3.4);
  oval(d, 0, -174, 79, 147, '#ffbf8f');
  oval(d, 0, -174, 79, 147, ink, 2.5);
  oval(d, 0, -175, 77, 140 + flow * 7, art.recipe.color);
  d.path.moveTo(-83, -81).quadTo(-76, -57, -60, -42).moveTo(-53, -35).lineTo(-50, -32);
  trace(d, '#fff6ee', 4.5);
  d.path.moveTo(65, -66).quadTo(44, -31, 11, -35).moveTo(-41, -47).quadTo(-22, -35, 1, -36);
  trace(d, shadow, 6, 0.22);
  d.path.moveTo(-55, -85).quadTo(-23, -51, 4, -60).quadTo(38, -69, 48, -59);
  trace(d, '#ffe8a2', 6, 0.37);
  d.path.moveTo(-58, -73).quadTo(-50, -61, -37, -56).moveTo(-27, -52).lineTo(-25, -51);
  trace(d, cream, 4.4, 0.93);
  const ids = art.recipe.ids;
  for (let i = 0; i < 3; i++) {
    const left = i === 0;
    const u = i === 2 ? -12 : left ? -42 : 39;
    const v = -70 - (left ? 12 : 0) + Math.sin(time * 2 + i) * 2;
    if (art.texture === 'chunky') {
      const piece = art.pieces.fruit[ids[i % ids.length]].pieces[i];
      stamp(d, piece, u, v, 9, 9, 28 * Math.sin(i * 4 + time));
    } else {
      stamp(d, art.pieces.bubble, u, v, 7 + i);
    }
  }
  if (flow < 0.96) {
    const r = (1 - flow) * 9;
    oval(d, 4, -29, r * 1.3, r, art.recipe.color);
    oval(d, 4, -22, r * 0.7, r * 1.45, art.recipe.color);
    oval(d, 1, -18, r * 0.22, r * 0.46, cream);
  }
  c.restore();
}

function center(stream: Stream, t: number) {
  'worklet';
  const roll = Math.sin(t * 7.5 - stream.time * 4.7);
  return 100 + stream.sway * (1 - t * 0.64) +
    (roll * 4.4 * stream.pressure + stream.bend) * Math.sin(t * Math.PI);
}

function radius(stream: Stream, t: number) {
  'worklet';
  return 12.8 + 8 * (1 - t) ** 7 + 7 * t ** 12 +
    stream.pressure * (1.85 * Math.cos(15 * t - stream.time * 9.2) + 0.95 * Math.sin(27 * t - stream.time * 11.1));
}

function ribbon(d: Drawing, stream: Stream, top: number, bottom: number, offset: number,
  color: string, stroke: number, alpha = 1) {
  'worklet';
  const span = stream.surface - stream.lip;
  const steps = Math.max(2, Math.round(19 * (bottom - top)));
  for (let i = 0; i <= steps; i++) {
    const t = top + (bottom - top) * i / steps;
    const x = center(stream, t) + offset * radius(stream, t);
    const y = stream.lip + span * t;
    if (i) d.path.lineTo(x, y);
    else d.path.moveTo(x, y);
  }
  trace(d, color, stroke, alpha);
}

function waterfall(d: Drawing, art: Art, stream: Stream, state: PourState) {
  'worklet';
  const { flow, running } = state;
  if (!flow) return;
  const { time, surface, lip } = stream;
  const span = surface - lip;
  const top = running ? 0 : (1 - flow) ** 1.6;
  const bottom = running ? flow * flow : 1;
  const color = art.recipe.color;
  const chunky = art.texture === 'chunky';
  // Sample both banks from the same centreline. The thickness travels down
  // the stream, so changes of direction don't leave a seam at the jar mouth.
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i <= 24; i++) {
      const t = top + (bottom - top) * (j ? 24 - i : i) / 24;
      const x = center(stream, t) + (j ? 1 : -1) * radius(stream, t);
      const y = lip + span * t;
      if (!i && !j) d.path.moveTo(x, y);
      else if (!i) d.path.quadTo(center(stream, t), y + 21, x, y);
      else d.path.lineTo(x, y);
    }
  }
  d.path.quadTo(center(stream, top), lip + top * span - 19,
    center(stream, top) - radius(stream, top), lip + top * span);
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, ink, 5.3));
  d.canvas.drawPath(path, brush(d, color));
  path.dispose();
  if (!top) {
    const x = center(stream, 0);
    oval(d, x, lip - 4, radius(stream, 0) + 1.8, 12, color);
    d.path.moveTo(x - 22, lip - 11).quadTo(x - 13, lip - 9, x - 12, lip + 3);
    trace(d, cream, 4, 0.85);
  }
  ribbon(d, stream, top, bottom, 0.65, shadow, 5.8, 0.24);
  ribbon(d, stream, top, bottom, -0.55, '#ffefaa', 4.8, 0.36);
  const ids = art.recipe.ids;
  for (let i = 0; i < 5; i++) {
    const p = (time * 0.79 + i * 0.2 + 0.06) % 1;
    const t = p * (0.46 + 0.54 * p);
    const amount = clamp(Math.min(t - top, bottom - t) * 17);
    if (!amount) continue;
    const y = lip + span * t;
    const x = center(stream, t);
    const id = ids[(Math.floor(time * 0.79 + i * 0.2 + 0.06) + i) % ids.length];
    if (chunky && i % 2 === 0) {
      const r = amount * (i === 2 ? 10.1 : 8.4);
      stamp(d, art.pieces.fruit[id].pieces[i % 3], x + Math.sin(i) * 3, y, r, r, time * 130 + 57 * i);
    } else {
      ribbon(d, stream, t, Math.min(t + 0.083, bottom), -0.52, cream, 4 * amount, 0.93);
      if (t > top + 0.023) dot(d, x - 7, y - 6, 1.8 * amount, cream);
    }
  }
}

function filling(d: Drawing, art: Art, stream: Stream, level: number, motion: number) {
  'worklet';
  if (level <= 0) return;
  const { surface, time } = stream;
  const color = art.recipe.color;
  const amp = Math.min(1, level * 16) * motion;
  const tilt = Math.sin(time * 4.25) * 4.3 * amp - stream.bend * 0.27;
  const crest = Math.sin(time * 8.2) * 6 * amp;
  d.canvas.save();
  d.canvas.clipPath(art.glass.inside, ClipOp.Intersect, true);
  d.path.moveTo(15, surface + tilt)
    .cubicTo(47, surface + tilt + crest, 64, surface - 6 - crest, 102, surface - 1)
    .cubicTo(125, surface + 6 + crest, 151, surface - 5 - tilt, 187, surface - tilt)
    .lineTo(190, 190).lineTo(10, 190).close();
  const fill = d.path.detach();
  d.canvas.drawPath(fill, brush(d, color));
  d.canvas.drawPath(fill, brush(d, shadow, 2.3, 0.54));
  d.canvas.clipPath(fill, ClipOp.Intersect, true);
  fill.dispose();
  d.path.moveTo(10, 134).quadTo(25, 170, 52, 170).lineTo(150, 170)
    .quadTo(176, 172, 193, 134).lineTo(193, 195).lineTo(10, 195);
  trace(d, shadow, 0, 0.23);
  const ids = art.recipe.ids;
  const chunky = art.texture === 'chunky';
  // Fruit suspended inside the jar rises with the level and drifts sideways.
  for (let i = 0; i < 20; i++) {
    const id = ids[Math.floor(i / 3) % ids.length];
    const u = 39 + (i % 5) * 30 + Math.sin(i * 1.4) * 7;
    const v = 78 + Math.floor(i / 5) * 28 + Math.cos(i * 1.91) * 9;
    const x = u + Math.sin(i * 3.17 + time * 2) * 3 * motion;
    const y = v + (1 - level) * 92 + Math.sin(time * 3 + i * 2.1) * 3 * motion;
    if (y > 194) continue;
    const r = 2.2 + i % 4;
    if (chunky && i % 3 === 0) {
      stamp(d, art.pieces.fruit[id].pieces[i % 2], x, y, r * 1.9, r * 1.6, i * 43 + motion * Math.sin(time + i) * 14);
    } else if (chunky) {
      oval(d, x, y, r, r * 0.63, i % 2 ? '#ffec8f' : shadow, 0, i % 2 ? 0.68 : 0.27);
    } else {
      stamp(d, art.pieces.bubble, x, y, r * 1.28);
    }
  }
  d.path.moveTo(21, surface + tilt + 7).cubicTo(51, surface + tilt + 9 + crest,
    70, surface + 1 - crest, 105, surface + 7).quadTo(137, surface + 15 + crest, 183, surface + 5 - tilt);
  trace(d, '#fff3ab', 6, 0.57);
  d.path.moveTo(53, 171).quadTo(80, 179, 134, 173).moveTo(144, 172).lineTo(149, 171);
  trace(d, cream, 3.4, 0.65);
  if (!chunky) {
    for (let i = 0; i < 3; i++) {
      const y = surface + 21 + 32 * i;
      const b = 6 * Math.sin(time * 3 + i) * motion;
      d.path.moveTo(32, y).cubicTo(76, y + 23 + b, 103, y - 19 - b, 169, y - 1);
      trace(d, '#ffe4bf', 5.2, 0.33);
    }
  }
  d.canvas.restore();
}

function droplets(d: Drawing, art: Art, x: number, y: number, age: number, spread: number, count: number) {
  'worklet';
  if (age >= 1 || age < 0) return;
  const { pieces, recipe } = art;
  const puff = Math.sin(Math.PI * age);
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const id = recipe.ids[i % recipe.ids.length];
    const scale = spread * (0.75 + (i * 17 % 5) * 0.085);
    const dx = x + side * scale * (0.29 + age * (0.97 - (i % 3) * 0.13));
    const dy = y - scale * (0.54 + i * 0.16) * puff + 7 * age * age;
    const r = (i % 3 === 0 ? 6 : 4.3) * Math.min(1, puff * 3);
    const sprite = i > 2 ? pieces.sparkle : art.texture === 'chunky' ? pieces.fruit[id].juice : pieces.bubble;
    stamp(d, sprite, dx, dy, r * 1.25, r, side * (58 - age * 127));
  }
}

function splashes(d: Drawing, art: Art, stream: Stream, state: PourState) {
  'worklet';
  if (art.reduced) return;
  const { time, surface, lip } = stream;
  const x = center(stream, 1);
  if (state.flow > 0.92) {
    oval(d, x, surface, 26, 7, art.recipe.color);
    for (let i = 0; i < 2; i++) {
      const p = (time * 1.67 + i * 0.5) % 1;
      oval(d, x, surface + p * 3, 17 + 32 * p, 3 + 4 * p, '#fffec7', 2.7, 0.86 * (1 - p));
    }
    droplets(d, art, x, surface - 2, time * 1.73 % 1, 29, 4);
    const lift = (time + 0.13) % 1.82;
    droplets(d, art, center(stream, (42 - lip) / (surface - lip)), 35, lift / 0.64, 48, 5);
    for (let i = 0; i < 4; i++) {
      const p = (time * 0.86 + i * 0.25) % 1;
      const y = lip + (43 - lip) * p * p;
      const side = i % 2 ? -1 : 1;
      const size = 4.3 * Math.sin(p * Math.PI);
      stamp(d, art.pieces.bubble, center(stream, (y - lip) / (surface - lip)) + side * (22 + i * 3),
        y, size, size * 1.26);
    }
  }
  const age = (state.time - state.plop) / 560;
  droplets(d, art, state.rippleX, state.rippleY, age, 46, 7);
  if (age < 1) dot(d, state.rippleX, state.rippleY, 8 + age * 31, cream, 3.8, 1 - age);
}

function sparkle(d: Drawing, art: Art, time: number, done: number) {
  'worklet';
  const t = art.reduced ? 0 : time;
  stamp(d, art.pieces.sparkle, 14, 68, 9 + 3 * Math.sin(t * 3), 12, 8 * Math.sin(t));
  stamp(d, art.pieces.sparkle, 183, 26, 12 + 2 * Math.sin(t * 4), 13, -8);
  stamp(d, art.pieces.sparkle, 195, 44, 5, 6 + 2 * Math.sin(t * 3), 11);
  if (done < 0 || done > 1) return;
  for (let i = 0; i < 17; i++) {
    const angle = i * tau / 17;
    const distance = art.reduced ? 83 : 38 + 89 * (1 - (1 - done) ** 3);
    const x = 100 + Math.cos(angle) * distance * 0.82;
    const y = 53 + Math.sin(angle) * distance * 0.88 + (art.reduced ? 0 : 42 * done * done);
    const r = 9 * Math.sin(Math.PI * done);
    if (i % 2 === 0) stamp(d, art.pieces.sparkle, x, y, r, r, t * 154 + i * 103);
    else if (!art.reduced) dot(d, x, y, r * 0.52, skin[i % skin.length]);
  }
}

export function drawPour(state: PourState, art: Art, layout: PourLayout, header: number) {
  'worklet';
  const { jar, centerX, lip, jarTop, height, w } = layout;
  const d = begin(Math.max(w, height + header), 0);
  const c = d.canvas;
  const scale = jar / 200;
  c.translate(centerX - jar / 2, header + jarTop);
  c.scale(scale, scale);
  const elapsed = state.elapsed;
  const level = clamp((elapsed - 300) / (pourDuration - 300));
  const ending = elapsed - pourDuration;
  const leaving = clamp(ending / 405);
  const time = art.reduced ? 0 : elapsed * 0.001;
  const motion = art.reduced ? 0 : state.flow;
  const sway = art.reduced ? 0 : state.sway * 12 + Math.sin(time * 2.25) * 5.6 * motion;
  const stream = {
    time, sway, bend: state.sway * 28, pressure: motion,
    lip: (lip - jarTop) / scale - 58 - (1 - state.flow) * 6,
    surface: 181 - 113 * level,
  };
  if (leaving < 1) {
    c.save();
    if (!art.reduced) c.translate(0, -leaving * leaving * (lip + header + 34) / scale);
    rim(d, art, stream, state.flow);
    c.restore();
  }
  c.drawPicture(art.glass.back);
  waterfall(d, art, stream, state);
  filling(d, art, stream, level, motion);
  splashes(d, art, stream, state);
  c.drawPicture(art.glass.front);
  sparkle(d, art, time, (ending - lidDelay) / celebrateDuration);
  if (!state.running && ending < 0) {
    dot(d, 100, 117, 25, ink);
    dot(d, 100, 114, 23.5, cream);
    dot(d, 100, 114, 23.5, ink, 3.5);
    d.path.moveTo(94, 103).lineTo(111, 114).lineTo(94, 125).close();
    trace(d, ink);
  }
  return finish(d);
}
