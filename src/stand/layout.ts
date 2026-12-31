export type Point = { x: number; y: number };
export type Seat = Point & { tilt: number; size: number };

// The centres are shared by the artwork, hit targets and gesture worklets.
// Each fruit rests on a different part of its 200 x 200 illustration.
export const fruitBase = [0.476, 0.468, 0.466, 0.464, 0.432, 0.464];
const angles = [4, -3, -5, 3, -8, 5];

// Fabric may detach and reinsert every sibling crossed by a zIndex change.
// On iOS detaching a gesture detector cancels its active touch. Keep all
// input surfaces above the entire range of animated, pointer-free artwork.
export const standLayers = {
  shadow: 1, fruit: 2, flying: 3, rim: 4, sparkles: 5, carried: 6, controls: 7,
} as const;

export function fruitLayer(carried: boolean, flying: boolean) {
  'worklet';
  return carried ? standLayers.carried : flying ? standLayers.flying : standLayers.fruit;
}

export function standLayout(width: number, height: number) {
  const unit = Math.min(width, height / 1.345);
  const size = unit * 0.292;
  const bowlWidth = unit * 0.705;
  const bottom = height - unit * 0.067;
  const bowl = {
    x: (width - bowlWidth) / 2,
    y: bottom - bowlWidth * 0.57,
    width: bowlWidth,
    height: bowlWidth * 0.59,
    bottom,
    rimY: bottom - bowlWidth * 0.36,
  };
  const plankWidth = Math.min(width * 0.97, unit * 1.08);
  const plankHeight = unit * 0.096;
  const row = size * 0.95 + plankHeight;
  const spare = bowl.y - bowlWidth * 0.11 - row * 2;
  const shelves = [0, 1].map(i => ({
    x: (width - plankWidth) / 2,
    y: size * 0.95 + row * i + spare * (i ? 0.55 : 0.18),
    width: plankWidth,
    height: plankHeight,
  }));
  const slots: Seat[] = fruitBase.map((base, id) => ({
    x: width / 2 + ((id % 3) - 1) * plankWidth * 0.319,
    y: shelves[Math.floor(id / 3)].y - size * base + 0.012 * unit,
    tilt: angles[id],
    size,
  }));
  return { width, height, unit, bowl, shelves, slots };
}

export type Layout = ReturnType<typeof standLayout>;
type Bowl = Layout['bowl'];

type Finger = { absoluteX: number; absoluteY: number };
export type Pickup = Finger & Point;
export const dragDistance = 6;

// Pan recognizers can reset translation when they activate. Measure travel
// from the actual touch-down instead, including a quick swipe's first move.
export function carriedFruit(slot: Seat, down: Pickup, finger: Finger) {
  'worklet';
  const dx = finger.absoluteX - down.absoluteX;
  const dy = finger.absoluteY - down.absoluteY;
  const distance = Math.hypot(dx, dy);
  const px = slot.x + down.x - slot.size / 2 + dx;
  const py = slot.y + down.y - slot.size / 2 + dy;
  // Follow the original grip, then centre the fruit above the fingertip so
  // a thumb on its edge doesn't cause a jump and its face stays visible.
  const lift = Math.min(1, distance / slot.size);
  return {
    px, py, distance,
    x: slot.x + dx + (down.x - slot.size / 2) * lift,
    y: slot.y + dy + (down.y - slot.size * 0.81) * lift,
  };
}

/** Nest the middle fruit a little higher to keep all three faces visible. */
export function inBowl(bowl: Bowl, index: number, count: number): Seat {
  const step = index - (count - 1) / 2;
  return {
    x: bowl.x + bowl.width * (0.5 + step * (count === 3 ? 0.262 : 0.312)),
    y: bowl.y + bowl.width * (count === 3 && index === 1 ? 0.061 : 0.13),
    tilt: count === 1 ? -7 : step * (count === 3 ? 14 : 22),
    size: bowl.width * (count === 3 ? 0.316 : count === 2 ? 0.35 : 0.38),
  };
}

/** Credit a fuzzy drop at either rim as well as a drop on a face in the bowl. */
export function canDrop(bowl: Bowl, x: number, y: number) {
  'worklet';
  return Math.abs(x - (bowl.x + bowl.width * 0.5)) <= bowl.width * 0.62 &&
    y >= bowl.y - bowl.width * 0.13 &&
    y <= bowl.bottom + bowl.width * 0.16;
}

/** Catch both the fingertip and the raised fruit when it covers the rim. */
export function canCatch(bowl: Bowl, point: ReturnType<typeof carriedFruit>) {
  'worklet';
  return canDrop(bowl, point.px, point.py) || canDrop(bowl, point.x, point.y);
}

export function pressedFruit(bowl: Bowl, ids: number[], x: number, y: number) {
  let distance = Infinity;
  let match: number | undefined;
  ids.forEach((id, i) => {
    const seat = inBowl(bowl, i, ids.length);
    const d = Math.hypot(x - seat.x, y - seat.y);
    if (d < seat.size * 0.59 && d < distance) {
      match = id;
      distance = d;
    }
  });
  return match;
}

/** Leave a little space for the squash and for irregular shapes like lemon. */
export function bumpedFruit(slots: Seat[], selected: number[], id: number, x: number, y: number) {
  'worklet';
  let nearest = -1;
  let limit = slots[id].size * 0.79;
  for (let i = 0; i < slots.length; i++) {
    if (id === i || selected.includes(i)) continue;
    const d = Math.hypot(x - slots[i].x, y - slots[i].y);
    if (d < limit) {
      nearest = i;
      limit = d;
    }
  }
  return nearest;
}
