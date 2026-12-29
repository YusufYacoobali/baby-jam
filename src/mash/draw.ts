import { ClipOp } from '@shopify/react-native-skia';
import { ink, skin } from '../../prototype/art.js';
import { arc, begin, brush, dot, finish, oval, stamp, trace, type Drawing } from './paint';
import { C, MASH_SECONDS, R, SIDE, WAVES, clamp, type MashState, type Whole } from './physics';
import type { MashSprites } from './sprites';

export const BLEED = 70;
const radToDeg = 180 / Math.PI;
const cream = '#fff9df';

function bounce(age: number) {
  'worklet';
  const t = clamp(age / 0.27);
  return 1 - (1 - t) ** 3 + Math.sin(Math.PI * t) * 0.145;
}

// These offsets mirror the face layout in prototype/art.js. Move the pupils
// inside the existing white eyes so neighbours can watch a squeeze or a swipe.
const eyesY = [11, 14, 16, 12, 14, 28];
function watch(d: Drawing, m: MashState, p: Whole, width: number, height: number) {
  'worklet';
  const dx = m.finger.x - p.x, dy = m.finger.y - p.y;
  const length = Math.max(65, Math.hypot(dx, dy));
  const scale = p.id === 3 ? 0.84 : 1;
  d.canvas.save();
  d.canvas.scale(width / 100, height / 100);
  d.canvas.translate(p.id === 3 ? -5 : 0, eyesY[p.id]);
  d.canvas.scale(scale, scale);
  for (let i = 0; i < 2; i++) {
    const x = i ? 24 : -24, y = i ? 0 : -2;
    const px = x + dx / length * 5.2, py = y + dy / length * 6.3;
    oval(d, x, y, 12.4, 14.4, '#fffefa');
    dot(d, px, py, 7, ink);
    dot(d, px + 2, py - 3, 2, cream);
  }
  d.canvas.restore();
}

function peachSqueeze(d: Drawing, p: Whole, width: number) {
  'worklet';
  for (const side of [-1, 1]) {
    const x = p.x + side * width * 0.74;
    const reach = side * p.dent * p.r;
    d.path.moveTo(x, p.y + 12)
      .cubicTo(x + reach * 0.37, p.y - 26, x + reach * 0.63, p.y + 16, x + reach * 0.24, p.y + p.dent * 96);
    const path = d.path.detach();
    d.canvas.drawPath(path, brush(d, '#f76658', 28 * p.dent + 6));
    d.canvas.drawPath(path, brush(d, '#ffbb87', 19 * p.dent + 4));
    d.canvas.drawPath(path, brush(d, cream, 6 * p.dent));
    path.dispose();
  }
}

function whole(d: Drawing, m: MashState, art: MashSprites, p: Whole, index: number, hint: boolean) {
  'worklet';
  const active = m.target === index;
  const motion = !m.reduced;
  const t = m.time;
  const { id, r, x, y } = p;
  const age = t - p.touchedAt;
  const kick = motion ? Math.exp(-age * 11) : 0;
  const nudge = hint && motion ? Math.sin((t - m.touched - 3) * 5) ** 8 : 0;
  const idle = motion ? Math.sin(4.2 * t + id * 1.7) * 0.022 : 0;
  const swell = id === 1 ? (p.dent ** 2) * 0.27 : 0;
  const width = r * (1 + p.dent * 0.31 + kick * 0.09 + idle + nudge * 0.058 + swell);
  const height = r * (1 - p.dent * 0.51 - kick * 0.14 - idle + nudge * 0.058 + swell);
  const cx = x + (active ? clamp((m.finger.x - x) / r, -1, 1) * 9 : 0);
  const cy = y + (r - height) * 0.67 - nudge * 7;
  const angle = (index % 2 ? 1 : -1) * 5 +
    (motion ? Math.sin(3 * t + id) * 2.4 + p.rock * Math.cos(t * 29) * 11 + nudge * 6 : 0);
  if (hint) {
    const pulse = m.reduced ? 0.55 : (t - m.touched - 3) % 1;
    dot(d, x, y, r * (0.85 + pulse * 0.36), '#ffac38', 10, 1 - pulse);
    stamp(d, art.sparkle, x - r * 0.83, y - r * 0.55, 19 + nudge * 5);
    stamp(d, art.sparkle, x + r * 0.67, y - r * 0.86, 14 + nudge * 7);
  }
  oval(d, x, y + r * 0.81, r * 0.72, 0.15 * r, '#8e4423', 0, 0.21);
  if (id === 2 && p.dent > 0.18) peachSqueeze(d, p, width);
  const faces = art.fruit[id];
  const watching = !active && m.down && motion;
  const face = active || age < 0.18 ? faces.press
    : p.pressure || watching ? faces.wow
    : motion && Math.sin(2.15 * t + index * 1.7) > 0.965 ? faces.happy : faces.rest;
  d.canvas.save();
  d.canvas.translate(cx, cy);
  d.canvas.rotate(angle, 0, 0);
  if (active) d.canvas.skew(clamp((m.finger.x - x) / r, -1, 1) * -0.18, 0);
  stamp(d, face, 0, 0, width, height);
  if (watching && age >= 0.18) watch(d, m, p, width, height);
  if (id === 5 && p.pressure > 0.3) {
    d.path.moveTo(-width * 0.48, height * 0.25).lineTo(-width * 0.62, height * 0.38)
      .lineTo(-width * 0.5, height * 0.48).lineTo(-width * 0.66, height * 0.61);
    trace(d, '#538336', 5.8);
  }
  d.canvas.restore();
  if (p.pressure < 0.2) return;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256 + 0.33 + (motion ? 0.08 * Math.sin(t * 12) : 0);
    const size = (2 + p.dent * 9) * (i % 2 ? 0.76 : 1.13);
    stamp(d, id === 0 && i % 2 ? art.pip : faces.juice,
      cx + Math.cos(a) * width * 1.01, cy + Math.sin(a) * height * 1.02,
      size * 1.37, size, a * radToDeg);
  }
}

// Start with broad sweeps of each fruit's colour. As the jam is stirred,
// wind the bands tighter, then fold in a single glossy, continuous thread.
function ribbons(d: Drawing, m: MashState, base: string) {
  'worklet';
  const t = m.reduced ? 0 : m.time;
  const smooth = m.smoothAt < 0 ? 0 : m.reduced ? 1 : clamp((m.time - m.smoothAt) / 0.42);
  const turn = m.reduced ? 0 : m.angle;
  const pull = m.down ? 1 : clamp(1 - (m.time - m.touched) / 0.32);
  const dx = clamp((m.finger.x - C) * 0.38, -80, 80) * pull;
  const dy = clamp((m.finger.y - C) * 0.38, -80, 80) * pull;
  const bands = Math.max(2, m.whole.length);
  const folded = m.active / MASH_SECONDS;
  const twist = 1.85 + folded * 4.16 + clamp(m.stirred / 1390) * (1 - folded) * 1.6 + smooth * 2.2;
  dot(d, C, C, R, base);
  for (let i = 0; i < bands + 1; i++) {
    const shine = i === bands;
    if (shine && !smooth) continue;
    const phase = turn + i * Math.PI * 2 / bands;
    const id = m.whole[i % m.whole.length].id;
    const color = shine ? cream : skin[id];
    let x = C + dx, y = C + dy;
    d.path.moveTo(x, y);
    for (let j = 1; j <= 34; j++) {
      const k = j / 34;
      const a = phase + k * (shine ? 12.38 : twist)
        + Math.sin(t * 2.4 + phase + k * 6) * 0.13;
      const radius = k * 311;
      const nx = C + dx * (1 - k) + radius * Math.cos(a);
      const ny = C + dy * (1 - k) + radius * Math.sin(a);
      d.path.quadTo(x, y, (x + nx) * 0.5, (y + ny) * 0.5);
      x = nx;
      y = ny;
    }
    const path = d.path.detach();
    const width = shine ? 26 : 80 - folded * 18 - smooth * 17;
    d.canvas.save();
    d.canvas.translate(0, shine ? 8 : 12);
    d.canvas.drawPath(path, brush(d, '#510e3e', width + 5, shine ? smooth * 0.18 : 0.14));
    d.canvas.restore();
    d.canvas.drawPath(path, brush(d, color, width, shine ? smooth * 0.44 : 0.9 - 0.54 * smooth));
    if (shine) {
      d.canvas.translate(0, -9);
      d.canvas.drawPath(path, brush(d, cream, 5, smooth * 0.44));
      d.canvas.translate(0, 9);
    }
    path.dispose();
  }
}

function liquid(d: Drawing, m: MashState, art: MashSprites, color: string) {
  'worklet';
  const age = m.time - m.poolAt;
  if (m.poolAt < 0 || age < 0.3) {
    for (const f of m.whole) {
      if (f.burstAt < 0) continue;
      const size = f.r * 1.47 * (m.reduced ? 1 : bounce(m.time - f.burstAt + 0.052));
      stamp(d, art.fruit[f.id].splat, f.x, f.y, size, size, f.id * 37);
    }
  }
  if (m.poolAt < 0) return;
  const c = d.canvas;
  const scale = m.reduced ? 1 : 1 - 0.84 * (1 - clamp(age / 0.29)) ** 3;
  c.save();
  c.translate(C * (1 - scale), C * (1 - scale));
  c.scale(scale, scale);
  // The outer clip already covers the settled pool.
  if (scale < 1) c.clipPath(art.interior, ClipOp.Intersect, true);
  ribbons(d, m, color);
  const angle = m.reduced ? 0 : m.angle * radToDeg;
  c.save();
  c.rotate(angle * 0.51, C, C);
  c.drawPicture(art.gold);
  c.rotate(angle * 0.47, C, C);
  c.drawPicture(art.dark);
  c.restore();
  arc(d, C, C, R - 11, 8, 162, '#530b36', 19, 0.22);
  arc(d, C, C, R - 18, 201, 35, cream, 14, 0.79);
  arc(d, C, C, R - 18, 244, 6, cream, 12, 0.79);
  arc(d, C, C, R - 21, 48, 23, cream, 8, 0.44);
  c.restore();
}

function trail(d: Drawing, m: MashState, art: MashSprites) {
  'worklet';
  // One translucent stroke per gesture avoids dark seams where short
  // segments overlap. Its groove fills behind the finger as samples age.
  const points = m.trail;
  for (let i = 0; i < points.length; i++) {
    if (i === points.length - 1 || points[i + 1].first) continue;
    d.path.moveTo(points[i].x, points[i].y);
    while (i + 1 < points.length && !points[i + 1].first) {
      const a = points[++i], b = points[i + 1];
      if (!b || b.first) d.path.lineTo(a.x, a.y);
      else d.path.quadTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const fade = clamp(1 - (m.time - points[i].born) / 0.42);
    const path = d.path.detach();
    d.canvas.drawPath(path, brush(d, '#65133f', fade * 42, 0.24 * fade));
    d.canvas.translate(0, -9);
    d.canvas.drawPath(path, brush(d, cream, fade * 13, 0.64 * fade));
    d.canvas.translate(0, 9);
    path.dispose();
  }
  for (const seed of m.seeds) {
    const fade = clamp((0.96 - (m.time - seed.born)) / 0.38);
    stamp(d, art.pip, seed.x, seed.y, 8.4 * fade, 9.6 * fade, seed.angle);
  }
}

function bits(d: Drawing, m: MashState, art: MashSprites) {
  'worklet';
  const t = m.reduced ? 0 : m.time;
  const invite = !m.down && m.poolAt >= 0 && m.readyAt < 0 && m.time - m.touched > 3;
  for (const p of m.pieces) {
    const radius = p.r * (m.reduced ? 1 : bounce(m.time - p.born));
    const stretch = Math.sin(t * 4 + p.x * 0.2) * 0.038;
    if (invite && p === m.pieces[0]) {
      const pulse = m.reduced ? 0.35 : (t - m.touched - 3) % 1;
      dot(d, p.x, p.y, radius * (1.08 + pulse * 0.77), cream, 8, 1 - pulse);
      stamp(d, art.sparkle, p.x - radius * 0.93, p.y - radius * 0.97, 13 + pulse * 6);
    }
    stamp(d, art.fruit[p.id].pieces[p.kind], p.x, p.y, radius * (1 + stretch),
      radius * (1 - stretch), p.angle * radToDeg + Math.sin(t * 2.9 + p.y) * 7);
    if (!m.reduced && p.kind >= 3 && m.time - p.born < 0.48) {
      const shine = Math.sin(Math.PI * (m.time - p.born) / 0.48);
      stamp(d, art.sparkle, p.x + radius * 0.76, p.y - radius * 0.84, shine * 16);
    }
  }
  for (const b of m.bubbles) {
    const scale = m.reduced ? 1 : bounce(m.time - b.born) * (1 + 0.065 * Math.sin(t * 5 + b.x));
    stamp(d, art.bubble, b.x, b.y, b.r * scale);
    if (!m.reduced) {
      const age = (t - b.born) % 4.8;
      if (age < 0.36) stamp(d, art.sparkle, b.x - b.r * 0.6, b.y - b.r * 0.68, 12 * Math.sin(age * Math.PI / 0.36));
    }
  }
}

function effects(d: Drawing, m: MashState, art: MashSprites) {
  'worklet';
  for (const ring of m.rings) {
    const age = m.time - ring.born;
    const k = clamp(age / (ring.big ? 0.59 : 0.29));
    if (k >= 1) continue;
    const r = ring.r * (m.reduced ? 0.92 : 0.52 + k * 1.65);
    const { x, y } = ring;
    dot(d, x, y, r, cream, (1 - k) * 14, 1 - k);
    if (ring.id === 1 && ring.big) {
      dot(d, x, y, r * 0.73, '#81e9ff', 12, 1 - k);
      dot(d, x, y, r * 0.48, cream, 5, 1 - k);
    }
  }
  for (const p of m.drops) {
    const age = m.time - p.born;
    const k = age / p.life;
    const x = p.x + p.vx * age, y = p.y + p.vy * age + 509 * age ** 2;
    // Fast lemon jets can travel beyond the canvas before evaporating.
    const room = BLEED + Math.min(x, y, SIDE - x, SIDE - y);
    const r = p.r * (1 - k * k) * clamp(room / 46);
    if (r < 0.1) continue;
    const a = Math.atan2(p.vy + 1018 * age, p.vx) * radToDeg;
    const fruit = art.fruit[p.id];
    if (p.kind === 'ribbon') {
      d.path.moveTo(x, y).quadTo(x - p.vx * 0.055, y + 24 - p.vy * 0.08,
        x - p.vx * 0.15, y - p.vy * 0.15);
      trace(d, '#ffab84', r * 1.85);
      stamp(d, fruit.juice, x, y, r * 1.3, r, a);
    } else if (p.kind === 'star') stamp(d, art.sparkle, x, y, r * 1.48, r * 1.48, k * 280);
    else if (p.kind === 'daisy') stamp(d, fruit.pieces[3], x, y, r * 1.53, r * 1.53, k * 120);
    else if (p.kind === 'seed') stamp(d, art.pip, x, y, r * 1.2, r * 1.25, a + k * 240);
    else if (p.kind === 'cube' || p.kind === 'grape') {
      stamp(d, fruit.pieces[p.kind === 'cube' ? 2 : 0], x, y, r * 1.4, r * 1.4, k * 240);
    } else stamp(d, fruit.juice, x, y, r * (p.id === 4 ? 2 : 1.4), r, a);
  }
}

function rim(d: Drawing, m: MashState, art: MashSprites) {
  'worklet';
  for (const p of m.whole) {
    if (p.burstAt < 0 || m.time - p.burstAt < 0.18) continue;
    const a = p.id * 2.4 + 2.7;
    const dx = Math.cos(a), dy = Math.sin(a);
    const r = m.reduced ? 1 : bounce(m.time - p.burstAt - 0.18);
    stamp(d, art.fruit[p.id].juice, C + dx * 274, C + dy * 274, 17 * r, 13 * r, 74);
    if (r > 0) dot(d, C + dx * 273 - 18, C + dy * 273 + 15, 5 * r, skin[p.id], 0);
  }
}

// A glossy golden thread fills the pink rim with every motion. Each pip
// marks the next pocket of fruit. The glint follows the end of the thread.
function progress(d: Drawing, m: MashState, art: MashSprites) {
  'worklet';
  if (m.poolAt < 0) return;
  const r = 293;
  const fraction = m.active / MASH_SECONDS;
  if (fraction > 0) {
    arc(d, C, C, r, -90, fraction * 360, '#e97923', 13);
    arc(d, C, C, r, -90, fraction * 360, '#ffdc38', 10);
    arc(d, C, C, r + 3, -90, fraction * 360, '#fff5a1', 3);
  }
  for (let i = 1; i < WAVES; i++) {
    const a = Math.PI * 2 * i / WAVES;
    const x = C + Math.sin(a) * r, y = C - Math.cos(a) * r;
    if (i > m.wave) {
      dot(d, x, y, 8, '#bf3656');
      dot(d, x, y, 5, cream);
    } else {
      const pulse = m.reduced || i < m.wave ? 0 : Math.sin(Math.PI * clamp((m.time - m.waveAt) / 0.56));
      stamp(d, art.sparkle, x, y, 14 + pulse * 15);
    }
  }
  const turn = fraction * Math.PI * 2;
  const x = C + Math.sin(turn) * r, y = C - Math.cos(turn) * r;
  const pop = m.reduced || m.readyAt < 0 ? 0 : Math.sin(Math.PI * clamp((m.time - m.readyAt) / 0.53));
  stamp(d, art.sparkle, x, y, 21 + pop * 12);
}

export function draw(m: MashState, art: MashSprites, color: string, includePlate = true) {
  'worklet';
  const d = begin(SIDE + BLEED * 2, 0);
  const c = d.canvas;
  c.translate(BLEED, BLEED);
  if (includePlate && !m.reduced) {
    let force = 0;
    for (const p of m.whole) {
      if (p.burstAt >= 0) force = Math.max(force, Math.exp(-13 * (m.time - p.burstAt)));
    }
    c.translate(6 * force * Math.sin(118 * m.time), 7 * force * Math.sin(151 * m.time));
  }
  if (includePlate) c.drawPicture(art.bowl);
  if (m.burstCount) {
    c.save();
    c.clipPath(art.interior, ClipOp.Intersect, true);
    liquid(d, m, art, color);
    trail(d, m, art);
    bits(d, m, art);
    c.restore();
  }
  rim(d, m, art);
  progress(d, m, art);
  let invite = m.target < 0 && m.time - m.touched >= 3;
  for (let i = 0; i < m.whole.length; i++) {
    const p = m.whole[i];
    if (p.burstAt >= 0) continue;
    whole(d, m, art, p, i, invite);
    invite = false;
  }
  if (m.rings.length || m.drops.length) effects(d, m, art);
  return finish(d);
}
