import { Skia, TileMode } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';
import { begin, brush, dot, finish, stamp, trace, type Drawing } from '../mash/paint';
import { flightCanvasHeight, flightImpact, flightPose, progress, type FlightPath } from './flightMotion';
import { shelfLock } from './pantryLayout';

const gold = '#ffd525';
const cream = '#fffce1';
const tints = [gold, cream, '#ff7da8', '#54ecdb', '#ffac36'];

function sparkle(color: string) {
  const d = begin();
  d.path.moveTo(0, -93).quadTo(15, -14, 84, 0).quadTo(16, 14, 0, 93)
    .quadTo(-15, 15, -84, 0).quadTo(-19, -13, 0, -93).close();
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, ink, 22));
  d.canvas.drawPath(path, brush(d, color));
  path.dispose();
  dot(d, -5, -13, 9, '#ffffff');
  return finish(d);
}

function lights() {
  const glow = Skia.Shader.MakeRadialGradient(
    Skia.Point(0, 0), 107, ['#ffffff', '#fff288', '#ffcd32a3', '#ffc52b00'].map(c => Skia.Color(c)),
    [0, 0.53, 0.76, 1], TileMode.Clamp,
  );
  return { glow, stars: tints.map(sparkle) };
}

let cached: ReturnType<typeof lights> | undefined;
export function flightArt() {
  return cached ??= lights();
}

type Art = ReturnType<typeof lights>;

// Look back along the actual path instead of emitting particles per frame.
// This keeps the ribbon continuous on slow devices and on skipped frames.
function trail(d: Drawing, art: Art, path: FlightPath, t: number, color: string) {
  'worklet';
  const start = Math.max(171, t - 348);
  const end = Math.min(flightImpact, t);
  if (start >= end) return;
  const unit = path.width / 380;
  const alpha = progress(end - start, 0, 130);
  const points = [];
  for (let i = 0; i <= 24; i++) {
    const p = flightPose(start + (end - start) * i / 24, path);
    points.push(p);
  }
  for (let j = 0; j < 3; j++) {
    d.path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i <= 24; i++) d.path.lineTo(points[i].x, points[i].y);
    trace(d, j === 0 ? color : j === 1 ? gold : cream, [23, 14, 5][j] * unit, [0.53, 0.93, 1][j] * alpha);
  }
  for (let i = 0; i < 15; i++) {
    const elapsed = (t + i * 27) % 405;
    const birth = t - elapsed;
    if (birth < 190 || birth > flightImpact - 60) continue;
    const p = flightPose(birth, path);
    const r = elapsed / 405;
    const angle = i * 2.4;
    const x = p.x + unit * Math.cos(angle) * (9 + 42 * r);
    const y = p.y + unit * (Math.sin(angle) * (17 + 43 * r) + 27 * r * r);
    const size = (7 + i % 4 * 2) * unit * Math.sin(Math.PI * r);
    if (i % 3) stamp(d, art.stars[i % 5], x, y, size, size, angle * 20 + 54 * r);
    else dot(d, x, y, size * 0.38, cream);
  }
}

function burst(d: Drawing, art: Art, age: number, path: FlightPath) {
  'worklet';
  const c = d.canvas;
  const pulse = Math.sin(Math.PI * progress(age, shelfLock - flightImpact, 0));
  const bloom = progress(age, -30, 54) * (1 - progress(age, 309, 841));
  const strength = Math.min(1, 0.86 * pulse + bloom);
  const unit = 100 / path.jarSize;
  const left = path.targetX * unit;
  const right = (path.width - path.targetX) * unit;
  const span = Math.min(1, Math.min(left, right) / 111);
  if (strength > 0) {
    c.save();
    // Keep the bottom edge of the flash above the new name.
    c.translate(0, -16);
    c.scale((0.64 + 0.34 * strength) * span, 0.42 + 0.21 * strength);
    const glow = brush(d, cream, 0, strength);
    glow.setShader(art.glow);
    c.drawCircle(0, 0, 107, glow);
    glow.setShader(null);
    c.restore();
  }
  if (age < 0) {
    const t = progress(age, shelfLock - flightImpact, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + t * 1.45;
      const r = 7 * pulse * (1 + Math.sin(13 * t + i) * 0.38);
      stamp(d, art.stars[i % 2], Math.cos(a) * 60, Math.sin(a) * 60, r, r, i * 30 + 60 * t);
    }
    return;
  }
  const wave = progress(age, 0, 373);
  if (wave < 1) {
    const radius = 44 + 62 * (1 - (1 - wave) ** 3);
    c.save();
    c.translate(0, -18);
    c.scale(span, 0.64);
    dot(d, 0, 0, radius, gold, 10 - wave * 9, 1 - wave);
    dot(d, 0, 0, radius - 3, cream, 5 - wave * 4, 1 - wave);
    c.restore();
  }
  for (let i = 0; i < 24; i++) {
    const p = progress(age, i % 5 * 26, 641 + (i * 73 % 386));
    if (p <= 0 || p >= 1) continue;
    const a = i * 2.39996;
    const reach = 40 + (34 + i * 17 % 53) * (1 - (1 - p) ** 4);
    const x = Math.cos(a) * reach;
    const y = Math.sin(a) * reach * 0.93 - 29 * Math.sin(Math.PI * p) + 48 * p * p;
    // Leave the new name clear and let the outer stars twinkle out before
    // crossing either edge of the cabinet or the final shelf's lower lip.
    const clear = Math.max(progress(Math.abs(x), 61, 76), 1 - progress(y, 33, 48));
    const edge = Math.min(x + left, right - x, (path.height - path.targetY) * unit - y);
    const r = Math.min(1, p * 6, (1 - p) * 2.3, progress(edge, 0, 22)) * (7 + i % 4 * 3.3) * clear;
    if (r < 0.1) continue;
    if (i % 3 === 0) dot(d, x, y, r * 0.38, i % 2 ? gold : cream);
    else stamp(d, art.stars[i % 5], x, y, r, r * (0.79 + 0.21 * Math.cos(p * 8)), i * 37 + p * 128);
  }
  for (let i = 0; i < 3; i++) {
    const p = progress(age - i * 141, 302, 1010 - i * 120);
    const r = 14 * Math.sin(p * Math.PI);
    stamp(d, art.stars[i % 2], i === 1 ? -47 : 44, i === 2 ? 29 : -43 + i * 19, r, r, p * 53);
  }
}

export function drawFlight(art: Art, path: FlightPath, t: number, color: string) {
  'worklet';
  const d = begin(Math.max(flightCanvasHeight(path), path.width), 0);
  trail(d, art, path, t, color);
  d.canvas.translate(path.targetX, path.targetY);
  d.canvas.scale(path.jarSize / 100, path.jarSize / 100);
  if (t >= shelfLock) burst(d, art, t - flightImpact, path);
  return finish(d);
}
