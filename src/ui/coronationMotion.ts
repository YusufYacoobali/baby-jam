// The 41st discovery has its own clock. All coordinates are in screen points
// apart from the puppet's local pose (the same 117-unit ankle pivot as Toast).
export const crownLift = 90;
export const crownCharge = 660;
export const crownDive = 1140;
export const crownImpact = 1450;
export const crownShine = 1950;
export const crownRest = 3200;
export const crownEnd = 3600;

function portion(t: number, a: number, b: number) {
  'worklet';
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

function ease(t: number, a: number, b: number) {
  'worklet';
  const p = portion(t, a, b);
  return p * p * (3 - 2 * p);
}

function bump(t: number, a: number, b: number) {
  'worklet';
  const p = portion(t, a, b);
  return 4 * p * (1 - p);
}

// The final tally has a fixed text area so font metrics cannot move the
// launch point between platforms. Its edges are inside the 93% title bar.
export function crownCounter(unit: number, heading: number) {
  const pad = unit * 0.031;
  const size = heading * 0.47;
  const width = 2 * (pad + 3) + size + 5 + heading * 0.96;
  return { width, size, x: unit * 0.965 - width + pad + 3 + size / 2, y: (heading - 6) / 2 };
}

export function coronationLayout(
  width: number, height: number, left: number, top: number, room: number, unit: number, stageY: number, heading: number,
) {
  const tally = crownCounter(unit, heading);
  return {
    width, height, unit, top, room, cx: left + unit / 2, cy: top + room * 0.545,
    scale: unit * 0.58 / 215,
    startX: left + tally.x, startY: top + stageY + tally.y + tally.size * 0.23, startSize: tally.size,
  };
}

export type CoronationLayout = ReturnType<typeof coronationLayout>;

// The chorus makes an arch above the crown. Hold the middle pair back
// until the crest of Toast's biggest jump, particularly on short phones.
export function fruitY(path: CoronationLayout, lane: number) {
  'worklet';
  return path.cy - Math.min(path.room * 0.434, path.unit * 0.875) + lane * lane * path.unit * 0.03;
}

// A sharp squat and two ballistic hops. Feet push off and touch down at
// the same height, with the squashes between hops absorbing the impacts.
export function heroPose(t: number) {
  'worklet';
  const enter = 1 - ease(t, 208, 655);
  const hello = bump(t, 555, 722);
  const settle = bump(t, 722, 899);
  const windup = bump(t, 930, crownImpact);
  const catchIt = bump(t, crownImpact, 1590);
  const leap = bump(t, 1590, 1998);
  const land = bump(t, 1998, 2134);
  const hop = bump(t, 2134, 2418);
  const bounce = bump(t, 2418, 2560);
  const breathe = ease(t, 2490, 2700) * Math.sin((t - 2530) * 0.005);
  return {
    lift: -enter * 635 + hello * 16 + leap * 65 + hop * 22,
    tilt: -0.1 * enter - 0.067 * hello + 0.047 * settle - 0.087 * windup
      + 0.05 * catchIt + 0.121 * leap - 0.102 * hop + 0.023 * breathe,
    stretch: 1 + 0.06 * hello - 0.08 * settle + 0.043 * windup - 0.234 * catchIt
      + 0.061 * leap - 0.139 * land + 0.04 * hop - 0.067 * bounce + 0.012 * breathe,
    jump: Math.max(hello * 0.45, leap, hop * 0.73),
  };
}

// The crown's origin is the centre of its band. In the air, a curved sweep
// out of the pantry becomes an almost weightless pause, then a fast dive.
// On contact it switches to the exact local-to-screen transform of the crust.
export function crownPose(t: number, path: CoronationLayout) {
  'worklet';
  const { startX, startY, startSize, unit, cx, cy, scale } = path;
  const seatX = cx + 7 * scale;
  const seatY = cy - 104 * scale;
  const seatSize = 143 * scale;
  if (t < crownImpact) {
    const wind = bump(t, 0, crownLift);
    const fly = ease(t, crownLift, crownCharge);
    const arc = Math.sin(fly * Math.PI);
    const float = bump(t, crownCharge, crownDive);
    const dive = portion(t, crownDive, crownImpact);
    const drop = dive * dive;
    const turn = ease(t, crownDive, crownImpact);
    const across = ease(t, crownCharge, crownDive);
    const aimX = cx + unit * (-0.086 + across * 0.134);
    const aimY = cy - unit * (0.519 + 0.047 * float);
    const big = unit * (0.526 - float * 0.047);
    return {
      x: startX + fly * (aimX - startX) - 0.146 * unit * arc + (seatX - aimX) * turn,
      y: startY + fly * (aimY - startY) + unit * (0.121 * arc + 0.015 * wind) + (seatY - aimY) * drop,
      size: startSize * (1 - fly - wind * 0.16) + big * fly + (seatSize - big) * turn,
      angle: 0.17 * wind + 0.43 * arc - 0.19 * fly + 0.308 * across - 0.073 * turn,
    };
  }
  const { lift, tilt, stretch } = heroPose(t);
  const dx = 7 * (1.84 - 0.84 * stretch);
  const dy = -221 * stretch;
  const wobble = Math.sin((t - crownImpact) * 0.036) * Math.exp(-(t - crownImpact) / 292);
  return {
    x: cx + (dx * Math.cos(tilt) - dy * Math.sin(tilt)) * scale,
    y: cy + (117 - lift + dx * Math.sin(tilt) + dy * Math.cos(tilt)) * scale,
    size: seatSize * (1 + 0.071 * wobble),
    angle: tilt + 0.045 + 0.236 * wobble,
  };
}
