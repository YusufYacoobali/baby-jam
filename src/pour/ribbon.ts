// Coordinates are in the same 200-unit space as the jar. Both banks, the
// moving shine and the fold on the jam use one centreline, even at full lean.
export type Ribbon = {
  lip: number; surface: number; sway: number;
  flow: number; motion: number; time: number; chunky: boolean;
};

export function ribbonX(stream: Ribbon, t: number) {
  'worklet';
  const { sway, motion, time } = stream;
  const curve = t * (2 - t);
  const drift = Math.sin(2.3 * time - 3 * t) * 2.4 + Math.sin(7 * time - 10 * t) * 0.85;
  return 100 + sway * (15 + 15 * curve) + drift * motion * curve;
}

export function ribbonWidth(stream: Ribbon, t: number) {
  'worklet';
  const { flow, motion, time, chunky } = stream;
  const pulse = Math.cos(t * 13 - time * 9) + 0.48 * Math.sin(t * 24 - time * 12);
  const body = 7 + 6.8 * flow + (chunky ? 1.3 : 0);
  return body + 8 * (1 - t) ** 8 + 3.5 * t ** 14 + pulse * motion * (chunky ? 1.6 : 0.94);
}

// A start or stop travels down the same accelerating path. Keeping the previous
// release lets a quick re-tilt start pouring again while the tail is in flight.
export const fallTime = 280;

function progress(age: number) {
  'worklet';
  const t = Math.max(0, Math.min(1, age / fallTime));
  return t * (0.23 + 0.77 * t);
}

export function spans(time: number, running: boolean, start: number, stop: number, previous: number) {
  'worklet';
  const lead = progress(time - start);
  return {
    tail: progress(time - stop),
    end: running ? progress(time - previous) : lead,
    head: running ? lead : 0,
  };
}
