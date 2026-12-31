import { useEffect } from 'react';
import {
  Easing, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence,
  withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';

export type StandEffect = (kind: 'grab' | 'land' | 'bonk' | 'empty' | 'full', id: number) => void;

export const snap = { stiffness: 330, mass: 1, damping: 16 };
export const released = { id: -1, x: 0, y: 0 };
export type StandDrag = SharedValue<typeof released>;

export function bounce(amount: SharedValue<number>, strength = 1) {
  'worklet';
  amount.value = strength;
  amount.value = withSpring(0, snap);
}

export function invite(idle: SharedValue<number>, reduced: boolean) {
  'worklet';
  if (reduced) return;
  idle.value = 0;
  idle.value = withRepeat(withSequence(
    withDelay(3000, withTiming(1, { duration: 410 })),
    withTiming(0.7, { duration: 150 }),
    withTiming(1, { duration: 180 }),
    withTiming(0, { duration: 480 }),
  ), -1);
}

export function useStandMotion(drag: StandDrag) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(0);
  const idle = useSharedValue(0);
  const wave = useSharedValue(1);
  const bumped = useSharedValue(-1);
  const kick = useSharedValue(0);
  const impact = useSharedValue(0);
  const hover = useSharedValue(0);

  // Navigating away mid-drag can unmount the detector before deactivation.
  useEffect(() => () => { drag.value = released; }, [drag]);

  useEffect(() => {
    if (reduced) return;
    // One slow clock for all six characters. The animations loop at different
    // frequencies so they breathe, blink and wiggle independently.
    clock.value = withRepeat(withTiming(1, { duration: 24000, easing: Easing.linear }), -1);
    invite(idle, reduced);
  }, [clock, idle, reduced]);

  return { reduced, clock, idle, wave, drag, bumped, kick, impact, hover };
}

export type StandMotion = ReturnType<typeof useStandMotion>;
