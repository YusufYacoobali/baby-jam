import { Skia, TileMode, type SkPicture } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';
import { begin, brush, dot, finish, trace } from '../mash/paint';
import type { JamAward } from './jamAward';
import { rewardImpact } from './rewardMotion';

const colors = ['#ff315d', '#ffe02e', '#3ddba4', '#b573ff', '#ff9641', '#44bbff', '#fffadc'];
const cream = '#fffce0';
const clamp = (t: number) => {
  'worklet';
  return Math.max(0, Math.min(1, t));
};

// Folded paper and a few longer curling streamers. Record these once so
// turning a piece edge-on only needs a scale and a rotation.
function paper(color: string, streamer: boolean) {
  const d = begin(56, -28);
  if (streamer) {
    d.path.moveTo(-18, -4).cubicTo(-9, -17, 1, 9, 12, -5)
      .lineTo(18, 2).cubicTo(6, 19, -6, -6, -13, 4).close();
  } else {
    d.path.moveTo(-8, -5).quadTo(-3, -2, 9, -5).lineTo(8, 4)
      .quadTo(-2, 7, -9, 4).close();
  }
  const path = d.path.detach();
  d.canvas.drawPath(path, brush(d, color));
  d.canvas.drawPath(path, brush(d, ink, 1.9));
  path.dispose();
  if (streamer) d.path.moveTo(-14, -5).quadTo(-10, -8, -4, -3);
  else d.path.moveTo(-5, -1.5).lineTo(1, -1.3);
  trace(d, '#ffffff', 2, 0.7);
  return finish(d);
}

function lights() {
  const light = (colors: string[]) => Skia.Shader.MakeRadialGradient(
    Skia.Point(0, 0), 240, colors.map(c => Skia.Color(c)), [0, 0.5, 0.75, 1], TileMode.Clamp,
  );
  // Two compound paths keep all the rays to two draws. The outer ends
  // taper softly into the kitchen so the flash has no hard frame edge.
  const rays = (offset: number, spread: number) => {
    const path = Skia.PathBuilder.Make();
    for (let i = 0; i < 15; i++) {
      const a = Math.PI * 2 * (i + offset) / 15;
      const length = 225 + 14 * Math.sin(i * 3.8);
      const width = spread * (1 + Math.cos(i * 2.8) * 0.23);
      path.moveTo(76 * Math.cos(a), 76 * Math.sin(a))
        .lineTo(153 * Math.cos(a - width), 153 * Math.sin(a - width))
        .lineTo(length * Math.cos(a), length * Math.sin(a))
        .lineTo(153 * Math.cos(a + width), 153 * Math.sin(a + width)).close();
    }
    const result = path.detach();
    path.dispose();
    return result;
  };
  return {
    wash: light(['#fff99b', '#fff797', '#ffcb3988', '#ffbf4300']),
    gold: light(['#ffb400', '#ffc40c', '#ffeb4a', '#ffe03400']),
    cream: light([cream, '#ffffff', '#fffcdf', '#fffce000']),
    wide: rays(0.03, 0.157), narrow: rays(0.56, 0.077),
    paper: colors.map(c => paper(c, false)), ribbons: colors.map(c => paper(c, true)),
  };
}

let cached: ReturnType<typeof lights> | undefined;
export function starBurstArt() {
  return cached ??= lights();
}
type Art = ReturnType<typeof lights>;

function confetti(d: ReturnType<typeof begin>, art: Art, tier: JamAward['tier'], age: number, rim: number) {
  'worklet';
  const count = 24 + 10 * tier;
  for (let i = 0; i < count; i++) {
    // A golden angle distributes every tier evenly without random positions
    // changing when the scene redraws or the phone resizes.
    const a = i * 2.39996 + 0.29;
    const t = (age - i * 47 % 128 + 52) * 0.001;
    if (t <= 0) continue;
    const flight = 1.24 + (i * 17 % 59) * 0.01;
    const size = Math.min(clamp(t * 10), clamp((flight - t) * 3.7));
    if (!size) continue;
    const throwOut = 1 - (1 - clamp(t * 2.9)) ** 4;
    const reach = (0.58 + 0.42 * throwOut) * (0.85 + (i * 7 % 16) * 0.01);
    const fall = t * t * (157 + i * 41 % 143);
    const flutter = Math.sin(a + t * (6 + i % 5));
    const x = Math.cos(a) * 186 * reach * (1 - 0.11 * t) + (7 + 12 * t) * flutter;
    const up = Math.sin(a) < 0;
    const y = Math.sin(a) * (up ? rim - 16 : rim + 13) * reach
      + fall - (up ? 11 : 22) * Math.sin(Math.min(1, t * 1.1) * Math.PI);
    const scale = size * (0.75 + (i * 29 % 44) * 0.01);
    const ringlet = i % 5 === 0;
    const pieces = ringlet ? art.ribbons : art.paper;
    d.canvas.save();
    d.canvas.translate(x, y);
    d.canvas.rotate(i * 67 + t * (i % 2 ? 1 : -1) * (ringlet ? 128 : 301), 0, 0);
    d.canvas.scale(scale, scale * (0.27 + 0.73 * Math.abs(flutter)));
    d.canvas.drawPicture(pieces[i % pieces.length]);
    d.canvas.restore();
  }
}

export function drawStarBurst(art: Art, clock: number, width: number, height: number,
  centerY: number, tier: JamAward['tier']): SkPicture {
  'worklet';
  const d = begin(Math.max(width, height), 0);
  const c = d.canvas;
  const unit = Math.min(width / 400, height / 610);
  const rim = Math.min(214, centerY / unit);
  const age = clock - rewardImpact;
  c.translate(width / 2, centerY);
  c.scale(unit, unit);
  const bloom = 1 - (1 - clamp((age + 110) / 235)) ** 3;
  const glow = bloom * clamp((1450 + tier * 180 - age) / 1080);
  if (glow > 0) {
    c.save();
    const size = 0.41 + 0.61 * bloom + 0.04 * Math.sin(clamp(age / 470) * Math.PI);
    c.scale(size * 0.825, size * rim / 253);
    c.rotate(9 * bloom + age * 0.009, 0, 0);
    const paint = brush(d, cream, 0, glow * 0.85);
    paint.setShader(art.wash);
    c.drawCircle(0, 0, 240, paint);
    paint.setAlphaf(glow);
    paint.setShader(art.gold);
    c.drawPath(art.wide, paint);
    paint.setShader(art.cream);
    c.drawPath(art.narrow, paint);
    paint.setShader(null);
    c.restore();
  }
  if (age > 0 && age < 425) {
    const t = age / 425;
    c.save();
    c.scale(0.815, rim / 245);
    dot(d, 0, 0, 112 + 132 * (1 - (1 - t) ** 3), cream, 13 - 11 * t, 1 - t);
    c.restore();
  }
  confetti(d, art, tier, age, rim);
  return finish(d);
}
