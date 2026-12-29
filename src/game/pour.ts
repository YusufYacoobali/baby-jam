// Time is measured from the beginning of this uninterrupted touch. A short
// press runs on its own. Longer presses can be stopped as many times as desired.
export const tapLimit = 225;
export const holdDuration = 1670;
export const tapDuration = 960;

export function liftJar(elapsed: number, cancelled: boolean) {
  'worklet';
  return !cancelled && elapsed < tapLimit ? 'finish' : 'pause';
}

export function remainingPour(progress: number, automatic: boolean) {
  'worklet';
  const remaining = Math.max(0, 1 - progress);
  return Math.round(remaining * (automatic ? tapDuration : holdDuration));
}

// Positions are relative to a full jar. A spring may run past 1 as the lid
// lands. Turn that overshoot into a small bounce back up from the counter.
export function lidPose(progress: number) {
  'worklet';
  const t = Math.min(1, Math.max(0, progress));
  const hop = Math.min(0.2, Math.max(0, progress - 1));
  return {
    x: -0.75 * t - 0.12 * hop,
    y: 0.52 * t - 0.56 * Math.sin(t * Math.PI) - 0.58 * hop,
    degrees: -15 * t - 36 * hop,
    scale: 1 - 0.35 * t + 0.08 * hop,
  };
}
