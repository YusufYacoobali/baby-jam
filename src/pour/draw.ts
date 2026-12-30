import { ClipOp } from '@shopify/react-native-skia';
import { ink, skin } from '../../prototype/art.js';
import type { Recipe, Texture } from '../game/game';
import { celebrateDuration, lidDelay, pourDuration, type PourLayout, type PourState } from '../game/pour';
import { begin, brush, finish, trace, type Drawing } from '../mash/paint';
import type { GlassSprites } from './glass';
import { fallTime, ribbonWidth, ribbonX, spans, type Ribbon } from './ribbon';

const cream = '#fff9de';
const shadow = '#500939';
const tau = Math.PI * 2;
const clamp = (x: number) => {
  'worklet';
  return Math.min(1, Math.max(0, x));
};

type Art = { glass: GlassSprites; recipe: Recipe; texture: Texture; reduced: boolean };

// Close every ceramic band above the canvas. Even very tall phones with a
// large camera inset see a continuous bowl all the way behind the status bar.
function band(d: Drawing, top: number, width: number, base: number, color: string, edge: number) {
  'worklet';
  const side = -112;
  d.path.moveTo(-width, top).lineTo(-width, side)
    .cubicTo(-width, -28, -width * 0.6, base, 0, base)
    .cubicTo(width * 0.6, base, width, -28, width, side)
    .lineTo(width, top).close();
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, color));
  if (edge) d.canvas.drawPath(path, brush(d, ink, edge));
  path.dispose();
}

function bowl(d: Drawing, stream: Ribbon, depth: number, color: string) {
  'worklet';
  const { time, sway, lip, flow, motion } = stream;
  const c = d.canvas;
  c.save();
  c.translate(ribbonX(stream, 0), lip);
  // Swing around the lip. Limit the translation of the upper corners, so
  // even an unusually long canvas never clips the sides of the bowl.
  c.rotate(-sway * Math.min(10, 1600 / depth), 0, 0);
  const top = -Math.max(130, depth + 32);
  band(d, top, 97, 34, '#ec4b83', 4.5);
  band(d, top, 94, 26, '#ff94bb', 0);
  band(d, top, 87, 19, cream, 3.4);
  band(d, top, 77, 8, '#ffbd86', 2.7);
  band(d, top, 75, 1 + flow * 5, color, 0);

  // Reflected window light on the enamel and a curving current in the jam.
  d.path.moveTo(-90, -84).quadTo(-88, -58, -79, -36).moveTo(-74, -26).lineTo(-70, -20);
  trace(d, '#fff6ee', 4.3);
  d.path.moveTo(-82, -87).quadTo(-76, -22, -38, 1);
  trace(d, '#ffffff', 4.2);
  d.path.moveTo(41, 12).quadTo(62, 0, 73, -25);
  trace(d, '#ffcce3', 3.6);
  const wave = Math.sin(time * 3) * 5 * motion;
  d.path.moveTo(-68, -92).cubicTo(-67, -35, -18, -95 + wave, 39, -75)
    .cubicTo(-15, -85 + wave, -72, -19, -68, -92);
  trace(d, '#ffebba', 0, 0.18);
  d.path.moveTo(70, -102).cubicTo(66, -59, 51, -32, 25, -21)
    .quadTo(67, -38, 70, -102);
  trace(d, shadow, 0, 0.15);
  d.path.moveTo(-66, -60).cubicTo(-41, -16 + wave, 9, -54 - wave, 50, -43)
    .cubicTo(6, -63 - wave, -39, -28 + wave, -66, -60);
  trace(d, '#ffe2a6', 0, 0.32);
  d.path.moveTo(62, -54).quadTo(48, -3, 9, -4).quadTo(44, -14, 62, -54);
  trace(d, shadow, 0, 0.26);
  d.path.moveTo(-59, -47).quadTo(-51, -31, -34, -23).moveTo(-25, -20).lineTo(-20, -19);
  trace(d, cream, 4.5, 0.93);

  // A last tongue of jam clings to the rim when held level.
  if (flow < 0.95) {
    const length = 9 + 16 * (1 - flow);
    d.path.moveTo(-23, -5).cubicTo(-3, 0, -16, length, -2, length)
      .cubicTo(11, length, 0, 3, 18, -4).close();
    trace(d, color);
    d.path.moveTo(-11, 0).quadTo(-6, 4, -6, length * 0.59);
    trace(d, cream, 3.4, 0.82);
  }
  c.restore();
}

// Follow the same path on each bank and all highlights. The glints accelerate
// down the ribbon and disappear into the fold on the surface.
function bank(d: Drawing, stream: Ribbon, start: number, end: number, offset: number,
  color: string, stroke: number, alpha: number) {
  'worklet';
  const span = stream.surface - stream.lip;
  const steps = Math.max(2, Math.round(25 * (end - start)));
  for (let i = 0; i <= steps; i++) {
    const t = start + (end - start) * i / steps;
    const x = ribbonX(stream, t) + offset * ribbonWidth(stream, t);
    const y = stream.lip + span * t;
    if (i) d.path.lineTo(x, y);
    else d.path.moveTo(x, y);
  }
  trace(d, color, stroke, alpha);
}

// As the syrup breaks free, its trailing end pinches into a fine point.
function bankWidth(stream: Ribbon, t: number, top: number, pinch: number) {
  'worklet';
  const distance = (t - top) * (stream.surface - stream.lip);
  return ribbonWidth(stream, t) * (1 - pinch * (1 - clamp(distance / 44)) ** 2);
}

function waterfall(d: Drawing, stream: Ribbon, top: number, bottom: number, color: string) {
  'worklet';
  if (bottom <= top) return;
  const { time, surface, lip, flow } = stream;
  const span = surface - lip;
  const steps = Math.max(3, Math.round(28 * (bottom - top)));
  const startX = ribbonX(stream, top);
  const startY = lip + top * span;
  const pinch = 0.78 * clamp(top * 24);
  const width = bankWidth(stream, top, top, pinch);
  d.path.moveTo(startX - width, startY);
  for (let i = 1; i <= steps; i++) {
    const t = top + (bottom - top) * i / steps;
    d.path.lineTo(ribbonX(stream, t) - bankWidth(stream, t, top, pinch), lip + span * t);
  }
  const x = ribbonX(stream, bottom);
  const y = lip + span * bottom;
  const w = bankWidth(stream, bottom, top, pinch);
  const end = Math.min(y + w * 1.33, 182);
  d.path.cubicTo(x - w, end, x + w, end, x + w, y);
  for (let i = steps - 1; i >= 0; i--) {
    const t = top + (bottom - top) * i / steps;
    d.path.lineTo(ribbonX(stream, t) + bankWidth(stream, t, top, pinch), lip + span * t);
  }
  if (top > 0) d.path.quadTo(startX, startY - 16, startX - width, startY);
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, ink, 5.2));
  d.canvas.drawPath(path, brush(d, color));
  path.dispose();

  if (top === 0) {
    d.path.moveTo(startX - width - 12, lip - 12)
      .quadTo(startX - width, lip - 11, startX - width + 1, lip + 4)
      .lineTo(startX + width - 1, lip + 4)
      .quadTo(startX + width, lip - 10, startX + width + 10, lip - 13);
    trace(d, color);
    d.path.moveTo(startX - width - 5, lip - 12).quadTo(startX - 12, lip - 9, startX - width * 0.52, lip + 6);
    trace(d, cream, 4, 0.88);
  }
  const shine = top + pinch * 40 / span;
  if (shine >= bottom) return;
  bank(d, stream, shine, bottom, 0.63, shadow, 4.6 + 2.5 * flow, 0.26);
  bank(d, stream, shine, bottom, -0.49, '#ffdfae', 4.2 + 2 * flow, 0.32);
  if (stream.chunky) bank(d, stream, shine, bottom, 0.13, shadow, 3.1, 0.12);
  for (let i = 0; i < 4; i++) {
    const p = (time * 0.76 + i / 4 + 0.09) % 1;
    const t = p * (0.54 + 0.46 * p);
    const amount = clamp(Math.min(t - shine, bottom - t) * 18);
    if (amount <= 0) continue;
    bank(d, stream, t, Math.min(t + (i % 2 ? 0.049 : 0.104), bottom),
      -0.49, cream, 3.9 * amount, 0.96);
  }
}

function filling(d: Drawing, art: Art, stream: Ribbon, level: number, landing: number) {
  'worklet';
  if (level <= 0) return;
  const { surface: y, time, chunky, motion, sway } = stream;
  const color = art.recipe.color;
  const amp = Math.min(1, level * 17);
  const tilt = (sway * 5 + Math.sin(time * 3.1) * 2.2) * motion * amp;
  const swell = 3 * Math.sin(time * 6.3) * motion * amp;
  const x = ribbonX(stream, 1);
  const rise = amp * landing * (6 + 1.6 * Math.sin(time * 7));
  d.canvas.save();
  d.canvas.clipPath(art.glass.inside, ClipOp.Intersect, true);
  d.path.moveTo(15, y + tilt - amp * 3)
    .cubicTo(36, y + tilt + swell, x - 21, y - rise, x, y - rise)
    .cubicTo(x + 21, y - rise, 163, y - tilt - swell, 185, y - tilt - amp * 3)
    .lineTo(185, 190).lineTo(15, 190).close();
  const fill = d.path.detach();
  d.canvas.drawPath(fill, brush(d, color));
  d.canvas.drawPath(fill, brush(d, shadow, 2.4, 0.58));
  d.canvas.save();
  d.canvas.clipPath(fill, ClipOp.Intersect, true);
  fill.dispose();

  // Translucent folds travel outward from the impact. A heavier batch
  // undulates more deeply and holds its marbling as the jam settles.
  const spacing = chunky ? 24 : 33;
  for (let i = 0; i < 5; i++) {
    const v = y + 22 + i * spacing;
    if (v > 191) break;
    const curl = (chunky ? 18 : 12) + 7 * Math.sin(time * 3.5 - i * 1.4) * motion;
    const bend = 81 + Math.cos(i * 3.6) * 28 + sway * 9;
    d.path.moveTo(22, v - 6).cubicTo(bend, v + curl * 2, bend + 22, v - curl, 178, v - 4)
      .cubicTo(bend + 24, v - curl * 0.38, bend - 1, v + curl * 2.5, 22, v - 6);
    trace(d, i % 2 && chunky ? shadow : '#ffe4bf', 0, chunky ? 0.22 : 0.27);
  }
  d.path.moveTo(21, 121).quadTo(28, 173, 56, 173).lineTo(143, 173)
    .quadTo(172, 173, 179, 103).lineTo(180, 191).lineTo(20, 191);
  trace(d, shadow, 0, 0.24);
  d.path.moveTo(53, 174).quadTo(82, 180, 133, 174).moveTo(143, 173).lineTo(151, 171);
  trace(d, cream, 3.4, 0.65);

  // Match the front edge of the syrup to its back edge, with room for a
  // glossy fold where the stream joins the surface.
  d.path.moveTo(18, y + tilt + 3).cubicTo(45, y + tilt + swell + 8, x - 22, y + 7, x, y + 7)
    .cubicTo(x + 24, y + 7, 155, y - tilt - swell + 9, 182, y - tilt + 3);
  trace(d, '#fff2b4', 5.4, 0.56);
  d.canvas.restore();
  if (landing > 0) {
    const r = ribbonWidth(stream, 1);
    d.path.moveTo(x - r - 9, y + 4).quadTo(x, y + 16, x + r + 11, y + 4);
    trace(d, shadow, 5, 0.26 * landing);
    d.path.moveTo(x - r + 4, y - 11)
      .quadTo(x - r + 1, y - 2, x - r - 10, y - 1)
      .cubicTo(x - r - 11, y + 9, x + r + 11, y + 9, x + r + 10, y - 1)
      .quadTo(x + r - 1, y - 2, x + r - 4, y - 11).close();
    trace(d, color, 0, landing);
    d.path.moveTo(x + r * 0.36, y - 11).quadTo(x + r * 0.52, y - 3, x + r + 4, y)
      .quadTo(x + r * 0.8, y - 4, x + r * 0.77, y - 11);
    trace(d, shadow, 0, 0.25 * landing);
    d.path.moveTo(x - r * 0.56, y - 11).quadTo(x - r * 0.62, y - 4, x - r - 4, y - 1)
      .quadTo(x - r + 1, y + 5, x + 4, y + 5);
    trace(d, cream, 3.4, 0.9 * landing);
    if (!art.reduced) {
      for (let i = 0; i < 2; i++) {
        const p = (time * 1.25 + i * 0.5) % 1;
        const width = r + 6 + 42 * p;
        const edge = y + 2 + p * 3;
        d.path.moveTo(x - width, edge).quadTo(x, edge + 11 + 12 * p, x + width, edge);
        trace(d, '#fffac7', 2.8, 0.82 * landing * (1 - p));
      }
    }
  }
  d.canvas.restore();
}

function glint(d: Drawing, x: number, y: number, r: number, color: string) {
  'worklet';
  d.path.moveTo(x, y - r * 1.25).quadTo(x + r * 0.1, y - r * 0.1, x + r, y)
    .quadTo(x + r * 0.1, y + r * 0.1, x, y + r * 1.25)
    .quadTo(x - r * 0.1, y + r * 0.1, x - r, y)
    .quadTo(x - r * 0.1, y - r * 0.1, x, y - r * 1.25).close();
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, color));
  d.canvas.drawPath(path, brush(d, ink, 1.4));
  path.dispose();
}

function sparkle(d: Drawing, art: Art, time: number, done: number) {
  'worklet';
  const gold = '#ffdf39';
  glint(d, 14, 68, 8.5 + 2 * Math.sin(time * 3), gold);
  glint(d, 183, 26, 11 + 2 * Math.sin(time * 4), gold);
  glint(d, 195, 44, 4.5 + Math.sin(time * 3), gold);
  if (done <= 0 || done >= 1 || art.reduced) return;
  for (let i = 0; i < 15; i++) {
    const angle = i * tau / 15;
    const distance = 38 + 89 * (1 - (1 - done) ** 3);
    const x = 100 + Math.cos(angle) * distance * 0.8;
    const y = 53 + Math.sin(angle) * distance * 0.78 + 42 * done * done;
    glint(d, x, y, (i % 2 ? 7 : 10) * Math.sin(Math.PI * done), i % 2 ? skin[i % skin.length] : gold);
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
  const { elapsed, flow, running, flowStarted, flowStopped, previousStart } = state;
  const level = clamp((elapsed - fallTime) / (pourDuration - fallTime));
  const ending = elapsed - pourDuration;
  const leaving = clamp(ending / 405);
  const time = art.reduced ? 0 : state.time * 0.001;
  const stream: Ribbon = {
    time, flow, chunky: art.texture === 'chunky',
    sway: Math.max(-1, Math.min(1, state.sway)),
    motion: art.reduced ? 0 : flow,
    lip: (lip - jarTop) / scale - 64 + flow * 6,
    surface: 181 - 113 * level,
  };
  if (leaving < 1) {
    c.save();
    if (!art.reduced) c.translate(0, -leaving * leaving * (lip + header + 34) / scale);
    bowl(d, stream, (header + jarTop) / scale + stream.lip, art.recipe.color);
    c.restore();
  }
  c.drawPicture(art.glass.back);
  const { head, tail, end } = spans(state.time, running, flowStarted, flowStopped, previousStart);
  waterfall(d, stream, tail, end, art.recipe.color);
  waterfall(d, stream, 0, head, art.recipe.color);
  const landing = Math.max(clamp((head - 0.96) * 25), clamp((end - 0.96) * 25) * clamp((end - tail) * 6));
  filling(d, art, stream, level, landing);
  c.drawPicture(art.glass.front);
  sparkle(d, art, time, (ending - lidDelay) / celebrateDuration);
  return finish(d);
}
