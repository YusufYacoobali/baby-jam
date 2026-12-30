import { useEffect, useState } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { Gravity } from '../game/pour';

type MotionAccess = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export function useTiltPermission() {
  const [ask, setAsk] = useState(() => typeof window !== 'undefined' && window.isSecureContext &&
    navigator.maxTouchPoints > 0 &&
    typeof (window.DeviceOrientationEvent as MotionAccess | undefined)?.requestPermission === 'function');
  // Safari needs an explicit tap. Never open the prompt on entry or when a
  // player simply taps the glass, and leave touch enabled after any refusal.
  return ask ? async () => {
    setAsk(false);
    try {
      await (window.DeviceOrientationEvent as MotionAccess).requestPermission?.();
    } catch { /* touch stays available in restricted web views */ }
  } : undefined;
}

export function TiltInput({ sample }: { sample: SharedValue<Gravity> }) {
  useEffect(() => {
    const orient = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta == null || gamma == null) return;
      const pitch = beta * Math.PI / 180;
      const roll = gamma * Math.PI / 180;
      const horizontal = 9.81 * Math.cos(pitch);
      sample.value = {
        x: horizontal * Math.sin(roll), y: -9.81 * Math.sin(pitch), z: -horizontal * Math.cos(roll),
        sequence: sample.value.sequence + 1,
      };
    };
    window.addEventListener('deviceorientation', orient);
    return () => window.removeEventListener('deviceorientation', orient);
  }, [sample]);
  return null;
}
