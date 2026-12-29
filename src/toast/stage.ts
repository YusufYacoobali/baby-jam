// One coordinate system for the puppet, spoon, and their touch targets, in any safe area.
export const stage = {
  width: 360, height: 440,
  toast: { x: 188, y: 174, pivot: 117 },
  spoon: { x: 193, y: 352 },
  jar: { x: 8, y: 303, size: 129 },
};
export const mouth = { x: stage.toast.x, y: stage.toast.y + 27 };

// The tip of the tilted handle extends 61 points below the scoop. Keep
// the entire illustration onscreen as it springs out of the new jar.
export const spoonStart = { x: stage.spoon.x, y: stage.spoon.y + 22 };

// Position a tiny flash just beyond the feature it invites the player to try.
// These are puppet-local coordinates, so a hint follows the breathing face.
export const accents = [
  { x: 80, y: 1 }, { x: 62, y: -51 }, { x: 48, y: -4 },
  { x: -78, y: -119 }, { x: -25, y: 48 }, { x: 126, y: -76 },
];

export function invitation(ids: readonly number[], time: number) {
  'worklet';
  const part = Math.floor(time);
  if (part < 0 || part >= ids.length) return { id: -1, amount: 0 };
  const t = Math.min(1, (time - part) * 3.75);
  const amount = t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
  return { id: ids[part], amount };
}

export type Point = { x: number; y: number };
export type Target = 'outside' | 'spoon' | 'toast' | 'crown' | 'bubble' | number;
export type Side = -1 | 1;

export const curls = [
  { x: -62, y: -92 }, { x: -28, y: -109 }, { x: 9, y: -98 }, { x: -24, y: -80 },
];

// Invert the puppet's ankle pivot, hop and squash for touches during a landing.
export function bodyPoint(p: Point, pose: { lift: number; tilt: number; stretch: number }) {
  'worklet';
  const x = p.x - stage.toast.x;
  const y = p.y - stage.toast.y - stage.toast.pivot + pose.lift;
  const s = Math.sin(pose.tilt);
  const c = Math.cos(pose.tilt);
  return {
    x: stage.toast.x + (x * c + y * s) / (1.84 - pose.stretch * 0.84),
    y: stage.toast.y + stage.toast.pivot + (y * c - x * s) / pose.stretch,
  };
}

export function curlAt(p: Point) {
  'worklet';
  const x = p.x - stage.toast.x;
  const y = p.y - stage.toast.y;
  let closest = 0;
  let distance = Infinity;
  for (let i = 0; i < curls.length; i++) {
    const d = (x - curls[i].x) ** 2 + (y - curls[i].y) ** 2;
    if (d < distance) {
      closest = i;
      distance = d;
    }
  }
  return closest;
}

export function fitStage(width: number, height: number) {
  const scale = Math.min(width / stage.width, height / stage.height);
  return {
    scale,
    x: (width - stage.width * scale) / 2,
    y: (height - stage.height * scale) / 2,
  };
}

export function overToast({ x, y }: Point) {
  'worklet';
  const dx = Math.abs(x - stage.toast.x);
  const dy = y - stage.toast.y;
  return (dx < 124 && dy > -115 && dy < 118)
    || (dx < 143 && dy > -7 && dy < 59) || (dx < 63 && dy > 96 && dy < 133);
}

export function bubblePoint(t: number) {
  'worklet';
  // A strand of breath pulls the bubble from the lips before it lifts off.
  return {
    x: mouth.x - 133 * (1 - (1 - t) ** 2),
    y: mouth.y - 42 * t - 101 * t * t,
  };
}

function near(p: Point, q: Point, radius: number) {
  'worklet';
  return (p.x - q.x) ** 2 + (p.y - q.y) ** 2 <= radius * radius;
}

// Fruit indices double as trait IDs. Hit regions extend beyond the artwork,
// but adjacent traits still need separate targets on three-fruit faces.
export function targetAt(p: Point, ids: number[], crowned: boolean, bubble: number, spoon: Point,
  local: Point = p, gaze?: Point): Target {
  'worklet';
  const dx = local.x - stage.toast.x;
  const dy = local.y - stage.toast.y;
  if (bubble > 0.18) {
    const b = bubblePoint(bubble);
    if (near(p, b, 52)) return 'bubble';
    if (ids.includes(3) && near(p, { x: b.x - 15, y: b.y + 54 }, 27)) return 'bubble';
  }
  if (crowned && Math.abs(dx - 42) < 57 && dy < -93 && dy > -171) return 'crown';
  if (ids.includes(3) && dy < -63 && dy > -148 && Math.abs(dx + 29) < 83) return 3;
  if (ids.includes(5) && Math.abs(dx) > 81 && Math.abs(dx) < 163 && dy < 15 && dy > -91) return 5;
  const x = Math.abs(dx - (gaze?.x ?? 0) * 8);
  const y = dy - (gaze?.y ?? 0) * 6;
  if (ids.includes(1) && x < 79 && y < -5 && y > -68) return 1;
  if (ids.includes(0) && x > 37 && x < 87 && y > -7 && y < 51) return 0;
  if (ids.includes(2) && x < 61 && y >= -12 && y < (ids.includes(4) ? 23 : 38)) return 2;
  if (ids.includes(4) && x < 39 && y >= 0 && y < 64) return 4;
  if (overToast(local)) return 'toast';
  // The jar can feed Toast too. A tap on either prop sends the spoon flying.
  if (p.x < stage.jar.x + stage.jar.size && p.y >= stage.jar.y - 8) return 'spoon';
  const along = p.x - spoon.x;
  if (along >= -56 && along < 173 && Math.abs(p.y - spoon.y - 0.3 * along) < 52) return 'spoon';
  return 'outside';
}

export function shuffleIndex(current: number, length: number, roll: number) {
  if (length <= 1) return 0;
  const candidate = Math.floor(roll * (current === -1 ? length : length - 1));
  return current === -1 || candidate < current ? candidate : candidate + 1;
}
