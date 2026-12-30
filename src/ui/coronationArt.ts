import { ClipOp, Skia, type SkPicture } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';
import { begin, brush, dot, finish, oval, stamp, trace, type Drawing } from '../mash/paint';
import {
  crownEnd, crownImpact, crownLift, crownPose, crownShine, fruitY, heroPose, type CoronationLayout,
} from './coronationMotion';
import { progress } from './flightMotion';

const gold = '#ffdb25';
const cream = '#fffde1';
const foil = ['#ff4168', gold, '#18dcb1', '#9b7aff', '#49bfff', '#ff9332'];

// Stamp a curved piece of paper, a curling two-sided streamer or one of
// the two glints. Depth changes every frame but the artwork never does.
function sprite(shape: string, color: string, fold?: string, shine?: string) {
  const d = begin();
  const path = Skia.Path.MakeFromSVGString(shape)!;
  d.canvas.drawPath(path, brush(d, ink, 21));
  d.canvas.drawPath(path, brush(d, color));
  path.dispose();
  if (fold) {
    const back = Skia.Path.MakeFromSVGString(fold)!;
    d.canvas.drawPath(back, brush(d, '#732347', 0, 0.38));
    back.dispose();
  }
  if (shine) {
    const light = Skia.Path.MakeFromSVGString(shine)!;
    d.canvas.drawPath(light, brush(d, '#ffffff', 12, 0.82));
    light.dispose();
  }
  return finish(d);
}

function decorations() {
  const paper = foil.map(color => sprite(
    'M-88 -48Q-9 -19 88 -48L82 35Q-19 69 -88 35Z', color,
    'M-88 -48Q-61 -35 -17 -36L-9 49Q-58 48 -88 35Z', 'M9 -14L60 -23'));
  const curl = foil.map(color => sprite(
    'M-101 -20Q-44 -107 -13 -21Q2 17 20 -36Q45 -102 96 -27L73 -9Q52 -39 43 -6Q14 78 -35 5Q-52 -38 -79 7Z', color,
    'M-61 -53Q-28 -68 -13 -21Q3 9 15 26Q-20 40 -35 5Q-44 -21 -61 -53ZM41 -62Q65 -80 96 -27L73 -9Q59 -38 41 -62Z',
    'M-78 -25L-68 -34M15 -1L27 -27'));
  const stars = [gold, cream, '#ff86a7', '#82faff'].map(color => sprite(
    'M0 -96C12 -27 22 -14 87 0C19 17 12 29 0 96C-14 28 -20 16 -87 0C-23 -12 -14 -26 0 -96Z',
    color, 'M0 96C14 29 20 16 87 0Q11 2 0 96Z', 'M-20 -7L-6 -23'));
  const star = sprite(
    'M-15 -82Q-1 -106 15 -82L40 -40L87 -29Q112 -23 94 -2L59 30L61 75Q62 102 34 88L0 70L-41 88Q-66 95 -61 72L-57 28L-88 -6Q-107 -26 -78 -31L-39 -42Z',
    gold, 'M-57 40Q14 40 89 -20L57 30L61 75Q62 102 34 88L0 70L-41 88Q-66 95 -61 72Z', 'M-26 -25L-7 -59');
  // The crown sits on the canvas immediately below. Leave the band and
  // the pearls transparent here, even where a descending trail doubles back.
  const crown = Skia.Path.MakeFromSVGString(
    'M-44 6L-45 -28C-62 -34 -47 -57 -34 -46L-21 -30L-9 -57Q0 -70 9 -57L21 -30L34 -46C47 -57 62 -34 45 -28L44 6Q0 17 -44 6Z')!;
  return { paper, curl, stars, star, crown };
}

type Art = ReturnType<typeof decorations>;
let cached: Art | undefined;
export function coronationArt() {
  return cached ??= decorations();
}

type Face = { x: number; y: number; guests: number };

// Shrink each fleck smoothly as it approaches the expressive part of
// Toast or the lettering. The face moves with the puppet's ankle pivot.
function space(path: CoronationLayout, face: Face, x: number, y: number) {
  'worklet';
  const dx = Math.abs(x - face.x) / path.unit;
  const dy = Math.abs(y - face.y) / path.unit;
  const lane = Math.abs(x - path.cx) / path.unit;
  const title = Math.max(lane - 0.395, Math.abs((y - path.cy) / path.unit - 0.605) - 0.213);
  let clear = Math.min(progress(dx * dx + dy * dy * 1.3, 0.068, 0.107), progress(title, 0, 0.071));
  if (face.guests && lane < 0.49) {
    // Follow the smiling fruit along the arch above Toast. Leave space
    // for each face but let the paper drift between the fruit.
    const slot = Math.min(2.5, Math.floor(lane / 0.157) + 0.5);
    const gx = lane - slot * 0.157;
    const gy = (y - fruitY(path, slot)) / path.unit - 0.012;
    const near = 1 - progress(gx * gx + gy * gy, 0.0026, 0.009);
    clear *= 1 - face.guests * near;
  }
  return clear;
}

// A band of the last jam's colour wrapped around a warm taper. Sample
// the crown's path in time so neither skipped frames nor resizing can
// separate it from its tail.
function comet(d: Drawing, art: Art, path: CoronationLayout, face: Face, t: number, color: string) {
  'worklet';
  const start = Math.max(crownLift, t - 385);
  const end = Math.min(t, crownImpact);
  if (start >= end) return;
  const unit = path.unit / 390;
  const power = Math.min(1, (end - start) / 160) * (1 - progress(t, crownImpact, crownImpact + 146));
  const points = [];
  for (let i = 0; i <= 16 && power > 0; i++) {
    const birth = start + (end - start) * i / 16;
    const pose = crownPose(birth, path);
    const x = pose.x + Math.sin(pose.angle) * pose.size * 0.14;
    const y = pose.y - Math.cos(pose.angle) * pose.size * 0.14;
    points.push({ x, y, dx: 0, dy: 0 });
  }
  // Trace both banks of the ribbon along the local normal. It tapers
  // smoothly to a point at the oldest sample, even on the curved ascent.
  for (let i = 1; i < points.length; i++) {
    const before = points[i - 1];
    const after = points[Math.min(i + 1, 16)];
    const vx = after.x - before.x;
    const vy = after.y - before.y;
    const width = unit * Math.sin(i * Math.PI / 32) / Math.max(0.01, Math.sqrt(vx * vx + vy * vy));
    points[i].dx = -vy * width;
    points[i].dy = vx * width;
  }
  for (let j = 0; j < 3 && points.length; j++) {
    const radius = j === 0 ? 19 : j === 1 ? 13 : 6;
    d.path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      d.path.lineTo(p.x - p.dx * radius, p.y - p.dy * radius);
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      d.path.lineTo(p.x + p.dx * radius, p.y + p.dy * radius);
    }
    d.path.close();
    trace(d, j === 0 ? color : j === 1 ? gold : cream, 0, j === 0 ? 0.66 * power : power);
  }
  for (let i = 0; i < 18; i++) {
    const elapsed = (t + i * 23) % 414;
    const born = t - elapsed;
    if (born < crownLift || born > crownImpact - 75) continue;
    const p = elapsed / 414;
    const pose = crownPose(born, path);
    const spread = unit * (13 + 83 * p);
    const x = pose.x + spread * Math.cos(i * 2.4);
    const y = pose.y - pose.size * 0.11 + spread * Math.sin(i * 2.4) + 38 * unit * p * p;
    const r = (5 + i % 5 * 2.5) * unit * Math.sin(Math.PI * p) * space(path, face, x, y);
    if (i % 4) stamp(d, art.stars[i % 3], x, y, r, r, i * 27 + p * 82);
    else dot(d, x, y, r * 0.4, cream);
  }
}

type Crown = ReturnType<typeof crownPose>;

// Outward shimmer, then a closing ring of stars winds up the dive.
function charge(d: Drawing, art: Art, c: Crown, t: number, unit: number) {
  'worklet';
  const p = progress(t, 388, crownImpact - 170);
  if (!p || p === 1) return;
  const pulse = Math.sin(p * Math.PI);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + 2.2 * p;
    const x = c.x + Math.cos(a) * c.size * (0.51 + pulse * 0.19);
    const y = c.y + Math.sin(a) * c.size * (0.39 + pulse * 0.13) - c.size * 0.2;
    const size = unit * pulse * (i % 2 ? 10 : 18) * (0.73 + 0.27 * Math.sin(i * 4.2 + t * 0.017));
    stamp(d, art.stars[i % 4], x, y, size, size, p * 95);
  }
}

function impact(d: Drawing, art: Art, path: CoronationLayout, face: Face, age: number) {
  'worklet';
  if (age < 0 || age > 1040) return;
  const u = path.unit;
  const hit = crownPose(crownImpact, path);
  const p = progress(age, 0, 278);
  const radius = u * (0.17 + 0.39 * (1 - (1 - p) ** 3));
  if (p < 1) {
    // Flatten the shockwave along the band, then let its rim race away
    // in a shower of little flares. Leave open air above the eyes.
    const y = hit.y - p * u * 0.135;
    const fade = (1 - p) ** 2;
    oval(d, hit.x, y, radius, radius * 0.145, '#ffac00', u * (0.045 - 0.03 * p), fade);
    oval(d, hit.x, y, radius, radius * 0.145, cream, u * (0.023 - 0.02 * p), fade);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const distance = radius * (0.85 + i % 3 * 0.13);
      const x = hit.x + distance * dx;
      const sy = hit.y + Math.min(0.27, dy) * distance * 0.83 - u * 0.08;
      if (dy > 0 && Math.abs(dx) < 0.6) continue;
      const stroke = brush(d, i % 3 ? cream : gold, (0.006 + 0.014 * fade) * u, 1 - p);
      d.canvas.drawLine(x, sy, x + dx * u * 0.114 * fade, sy + dy * u * 0.082 * fade, stroke);
    }
  }
  for (let i = 0; i < 25; i++) {
    const life = progress(age, i * 13 % 90, 666 + i * 73 % 368);
    if (life <= 0 || life >= 1) continue;
    const a = 0.37 - 3.88 * (i + Math.sin(i) * 0.49) / 24;
    const r = u * (0.17 + (0.11 + (i * 43 % 19) / 100) * (1 - (1 - life) ** 4));
    const x = hit.x + r * Math.cos(a);
    const y = hit.y + r * Math.sin(a) - u * (0.08 - 0.22 * life * life);
    const size = u * (0.017 + (i % 4) * 0.009) * Math.min(1, life * 7, (1 - life) * 2.5) * space(path, face, x, y);
    if (i % 5 === 2) dot(d, x, y, size * 0.42, cream);
    else stamp(d, i % 5 ? art.stars[i % 2] : art.star, x, y, size, size, i * 91 + 132 * life);
  }
}

// Two salvos with different launch heights and paper weights. Upward
// velocity dissipates quickly. The long, slower fall allows the pieces
// to tumble, turning edge-on in a small crosswind.
function cannons(d: Drawing, art: Art, path: CoronationLayout, face: Face, t: number, second: boolean) {
  'worklet';
  const age = t - (second ? crownShine : crownImpact);
  if (age <= 0) return;
  const u = path.unit;
  const count = second ? 42 : 58;
  for (let i = 0; i < count; i++) {
    const seed = i + (second ? 93 : 0);
    const side = i % 2 ? 1 : -1;
    const seconds = (age - (seed * 41 % 161)) / 1000;
    if (seconds <= 0) continue;
    const apex = 0.47 + seed * 0.073 % 0.4;
    const rise = Math.min(1, seconds / apex);
    const descend = Math.max(0, seconds - apex);
    const start = second ? 1.02 : 0.79;
    const altitude = start - (seed * 71 % 41 - 5) * 0.01;
    const y = path.height * (start - altitude * (1 - (1 - rise) ** 3)
      + descend * descend * (0.49 + (seed * 0.057 % 0.47)));
    if (y > path.height + u * 0.09) continue;
    const sway = Math.sin(seed + seconds * (6 + seed % 4));
    const reach = (seed * 0.239 % 1) ** 2 * 0.64 + 0.063;
    const travel = reach * (1 - Math.exp(-seconds * 2.98));
    const x = path.width * ((side + 1) * 0.5 - side * (travel - 0.015)) + u * 0.046 * sway;
    const clear = space(path, face, x, y);
    if (!clear) continue;
    const curl = seed % 7 === 0;
    const size = u * clear * Math.min(1, seconds * 11) * (0.012 + seed * 0.017 % 0.018) * (curl ? 1.75 : 1);
    const spin = seed * 73 + side * seconds * (curl ? 111 : 277 + seed * 17 % 178);
    const fold = 0.18 + 0.82 * Math.abs(Math.cos(seed + seconds * 8));
    if (seed % 8 === 1) stamp(d, art.star, x, y, size, size, spin * 0.54);
    else stamp(d, (curl ? art.curl : art.paper)[seed % foil.length], x, y, size * (curl ? 1.5 : 1), size * fold, spin);
  }
}

export function drawCoronation(art: Art, path: CoronationLayout, t: number, color: string): SkPicture {
  'worklet';
  const d = begin(Math.max(path.width, path.height), 0);
  if (t <= crownLift || t >= crownEnd) return finish(d);
  const crown = crownPose(t, path);
  const hero = heroPose(t);
  const pivot = 117 * path.scale;
  const face = {
    x: path.cx + pivot * hero.stretch * Math.sin(hero.tilt),
    y: path.cy + pivot * (1 - hero.stretch * Math.cos(hero.tilt)) - hero.lift * path.scale,
    guests: progress(t, crownImpact + 125, crownImpact + 279),
  };
  const c = d.canvas;
  const scale = crown.size / 100;
  const degrees = crown.angle * 180 / Math.PI;
  c.translate(crown.x, crown.y);
  c.rotate(degrees, 0, 0);
  c.scale(scale, scale);
  c.clipPath(art.crown, ClipOp.Difference, true);
  c.scale(1 / scale, 1 / scale);
  c.rotate(-degrees, 0, 0);
  c.translate(-crown.x, -crown.y);
  comet(d, art, path, face, t, color);
  charge(d, art, crown, t, path.unit / 390);
  impact(d, art, path, face, t - crownImpact);
  cannons(d, art, path, face, t, false);
  cannons(d, art, path, face, t, true);
  return finish(d);
}
