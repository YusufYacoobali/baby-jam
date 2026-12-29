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

export type Point = { x: number; y: number };
export type Target = 'outside' | 'spoon' | 'toast' | 'crown' | 'play';
export type Side = -1 | 1;
export type ToastMode = 0 | 1 | 2;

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

export function targetAt(p: Point, crowned: boolean, spoon: Point, local: Point = p): Target {
  'worklet';
  const dx = local.x - stage.toast.x;
  const dy = local.y - stage.toast.y;
  if (crowned && Math.abs(dx - 42) < 57 && dy < -93 && dy > -171) return 'crown';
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

// Patches attach to the bread. The inverse pose above keeps strokes under
// the finger as Toast breathes, reaches and dances.
export function onBread(local: Point): Point {
  'worklet';
  return {
    x: Math.max(-75, Math.min(75, local.x - stage.toast.x)),
    y: Math.max(-85, Math.min(77, local.y - stage.toast.y)),
  };
}

// A brush is a round dab with a 23-point radius. Sample the complete
// segment (even between widely spaced input frames) and skip covered
// centres. The stored path stays bounded across long scribbling sessions.
export function paintStroke(dabs: Point[], from: Point, to: Point) {
  'worklet';
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
  let points = dabs;
  for (let i = 1; i <= count && points.length < 225; i++) {
    const x = from.x + dx * i / count;
    const y = from.y + dy * i / count;
    let fresh = true;
    for (const dot of points) {
      if ((dot.x - x) ** 2 + (dot.y - y) ** 2 < 81) {
        fresh = false;
        break;
      }
    }
    if (fresh) {
      if (points === dabs) points = dabs.slice();
      points.push({ x, y });
    }
  }
  return points;
}

export const smears = [{ x: -51, y: 23 }, { x: 47, y: 16 }, { x: 4, y: 56 }];
export const allSmears = (1 << smears.length) - 1;

// A towel clears a spot if it sweeps past it, even in a single quick move.
export function wipe(mask: number, from: Point, to: Point) {
  'worklet';
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = dx * dx + dy * dy;
  for (let i = 0; i < smears.length; i++) {
    const x = smears[i].x - from.x;
    const y = smears[i].y - from.y;
    const t = d === 0 ? 0 : Math.max(0, Math.min(1, (x * dx + y * dy) / d));
    if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= 32 * 32) mask &= ~(1 << i);
  }
  return mask;
}

export function nextBeat(last: number, now: number, count: number) {
  'worklet';
  return last >= 0 && now - last < 800 ? Math.min(4, count + 1) : 1;
}
