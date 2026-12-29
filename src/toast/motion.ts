import { useEffect } from 'react';
import {
  cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue,
  withRepeat, withTiming,
} from 'react-native-reanimated';
import { invitation } from './stage';

export type ToastMotion = ReturnType<typeof useToastMotion>;

export function useToastMotion(chunky = true, watchBowl = false, traits: readonly number[] = []) {
  const still = useReducedMotion();
  const clock = useSharedValue(0);
  const look = useSharedValue({ x: 0, y: 0 });
  const lick = useSharedValue(0);
  const reach = useSharedValue(0);
  const bite = useSharedValue(1);
  const bloom = useSharedValue(1);
  const heart = useSharedValue(0);
  const twirl = useSharedValue(0);
  const moustache = useSharedValue(0);
  const curl = useSharedValue(3);
  const pull = useSharedValue({ x: 0, y: 0 });
  const pucker = useSharedValue(0);
  const ear = useSharedValue(0);
  const wobble = useSharedValue(0);
  const side = useSharedValue(1);
  const quiet = useSharedValue(-1);
  const hint = useDerivedValue(() => invitation(traits, quiet.value));

  useEffect(() => {
    if (still) return;
    clock.value = withRepeat(withTiming(1, { duration: 8100, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [clock, still]);

  const gaze = useDerivedValue(() => {
    if (!watchBowl) return look.value;
    // A glance at the bowl, followed by a quick attempt to sneak a taste.
    const peek = Math.max(0, Math.min(1, (0.17 - Math.abs(clock.value - 0.49)) * 16));
    return { x: -0.14 - peek * 0.82, y: -peek * 0.48 };
  });

  // Keep the limbs and eyes in time. Crunch has three quick compressions
  // and a pause; slurping takes one long breath. Both lead into a little hop.
  const pose = useDerivedValue(() => {
    const t = clock.value;
    const b = bite.value;
    const chew = Math.sin(Math.min(1, b / 0.45) * Math.PI * (chunky ? 3 : 1)) ** 2;
    const jump = Math.sin(Math.min(1, Math.max(0, (b - 0.49) / 0.38)) * Math.PI);
    const land = Math.sin(Math.min(1, Math.max(0, (b - 0.87) / 0.13)) * Math.PI);
    const breathe = Math.sin(t * 6 * Math.PI);
    const sway = Math.sin(t * 4 * Math.PI);
    const blink = Math.min(1, Math.min(Math.abs(t - 0.24), Math.abs(t - 0.66), Math.abs(t - 0.71)) * 105);
    // A little smear lands by the smile. Only wipe it once the tongue reaches it.
    const sneaking = watchBowl ? (t - 0.39) * 4.75 : 0;
    const taste = lick.value > 0 && lick.value < 1 ? lick.value : sneaking;
    const smudge = Math.max(0, Math.min(1, taste * 8, (0.68 - taste) * 11));
    const tongue = Math.max(0, Math.min(1, (taste - 0.46) * 6.2, (0.89 - taste) * 7));
    return {
      chew, jump, breathe, sway, blink, smudge, lick: tongue,
      lift: jump * 22 + reach.value * -5,
      stretch: 1 + breathe * 0.012 + jump * 0.054 - land * 0.063 - chew * 0.087,
      tilt: 0.042 + sway * 0.026 + gaze.value.x * 0.088 - jump * 0.111 - chew * 0.068 - tongue * 0.058,
    };
  });
  return {
    still, chunky, clock, look, gaze, lick, reach, bite, bloom, heart, twirl,
    moustache, curl, pull, pucker, ear, wobble, side, pose, quiet, hint,
  };
}
