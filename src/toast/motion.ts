import { useEffect } from 'react';
import {
  cancelAnimation, Easing, useDerivedValue, useReducedMotion, useSharedValue,
  withRepeat, withTiming,
} from 'react-native-reanimated';
import { allSmears, type Point } from './stage';

export type ToastMotion = ReturnType<typeof useToastMotion>;

export function useToastMotion(chunky = true, watchBowl = false, crowned = false) {
  const still = useReducedMotion();
  const clock = useSharedValue(0);
  const look = useSharedValue({ x: 0, y: 0 });
  const lick = useSharedValue(0);
  const reach = useSharedValue(0);
  const bite = useSharedValue(1);
  const bloom = useSharedValue(1);
  const wobble = useSharedValue(0);
  const side = useSharedValue(1);
  const beat = useSharedValue(1);
  const streak = useSharedValue(1);
  const confetti = useSharedValue(1);
  const dabs = useSharedValue<Point[]>([]);
  const stains = useSharedValue(allSmears);
  const touch = useSharedValue<Point>({ x: 0, y: 0 });
  const rubbing = useSharedValue(0);
  const tickle = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    clock.value = withRepeat(withTiming(1, { duration: 8100, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [clock, still]);

  const gaze = useDerivedValue(() => {
    if (!watchBowl) return look.value;
    const peek = Math.max(0, Math.min(1, (0.17 - Math.abs(clock.value - 0.49)) * 16));
    return { x: -0.14 - peek * 0.82, y: -peek * 0.48 };
  });

  const pose = useDerivedValue(() => {
    const t = clock.value;
    const b = bite.value;
    const chew = Math.sin(Math.min(1, b / 0.45) * Math.PI * (chunky ? 3 : 1)) ** 2;
    const hop = Math.sin(Math.min(1, Math.max(0, (b - 0.49) / 0.38)) * Math.PI);
    const land = Math.sin(Math.min(1, Math.max(0, (b - 0.87) / 0.13)) * Math.PI);
    const breathe = Math.sin(t * 6 * Math.PI);
    const sway = Math.sin(t * 4 * Math.PI);
    const blink = Math.min(1, Math.min(Math.abs(t - 0.24), Math.abs(t - 0.66), Math.abs(t - 0.71)) * 105);
    const taste = lick.value > 0 && lick.value < 1 ? lick.value : watchBowl ? (t - 0.39) * 4.75 : 0;
    const tongue = Math.max(0, Math.min(1, (taste - 0.46) * 6.2, (0.89 - taste) * 7));
    // Two quick compressions bracket a ballistic jump. Consecutive taps
    // add a little height and kick the opposite foot forward.
    const k = beat.value;
    const a = Math.min(1, Math.max(0, (k - 0.13) / 0.68));
    const bounce = 4 * a * (1 - a);
    const squash = k < 0.13 ? Math.sin(k / 0.13 * Math.PI)
      : k > 0.81 ? Math.sin((k - 0.81) / 0.19 * Math.PI) : 0;
    const lean = side.value * bounce;
    // If a dance tap overlaps a bite, transfer the remaining upward motion
    // into the dance. Summing both peaks would cut off the crown.
    const rise = crowned ? hop * (1 - bounce) : hop;
    return {
      chew, jump: Math.max(hop, bounce), breathe, sway, blink, lick: tongue, lean,
      lift: rise * 22 - reach.value * 5 + bounce * (23 + 3 * streak.value),
      stretch: 1 + breathe * 0.012 + rise * 0.054 - land * 0.063 - chew * 0.087
        + 0.04 * bounce - 0.115 * squash - tickle.value * 0.031,
      tilt: 0.032 + sway * 0.024 + gaze.value.x * 0.065 - hop * 0.098 - chew * 0.046
        - tongue * 0.044 + lean * (0.12 + streak.value * 0.018),
    };
  });
  return {
    still, chunky, clock, look, gaze, lick, reach, bite, bloom, wobble, side, pose,
    beat, streak, confetti, dabs, stains, touch, rubbing, tickle,
  };
}
