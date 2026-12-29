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
