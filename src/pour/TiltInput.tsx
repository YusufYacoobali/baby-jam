import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SensorType, useAnimatedReaction, useAnimatedSensor, type SharedValue } from 'react-native-reanimated';
import type { Gravity } from '../game/pour';

export function useTiltPermission(): (() => void) | undefined {
  // Native gravity needs no in-game permission prompt.
  return undefined;
}

type Input = { sample: SharedValue<Gravity> };

function GravityInput({ sample }: Input) {
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 25, adjustToInterfaceOrientation: true });
  useAnimatedReaction(() => sensor.value, ({ x, y, z }, previous) => {
    // Reanimated shares sensor storage across mounts. Discard the initial
    // cached value so the last batch's angle cannot start this one.
    if (previous) sample.value = { x, y, z, sequence: sample.value.sequence + 1 };
  }, [sensor, sample]);
  return null;
}

function AccelerometerInput({ sample }: Input) {
  useEffect(() => {
    let attached = true;
    let sequence = sample.value.sequence;
    let subscription: { remove: () => void } | undefined;
    async function listen() {
      // Reanimated's Android ACCELEROMETER is linear acceleration with
      // gravity removed. Expo exposes the raw acceleration we need, in g.
      const { Accelerometer } = require('expo-sensors') as typeof import('expo-sensors');
      if (!await Accelerometer.isAvailableAsync() || !attached) return;
      const scale = Platform.OS === 'android' ? -9.81 : 9.81;
      Accelerometer.setUpdateInterval(40);
      subscription = Accelerometer.addListener(({ x, y, z }) => {
        if (attached) sample.value = { x: x * scale, y: y * scale, z: z * scale, sequence: ++sequence };
      });
    }
    void listen().catch(() => { /* Touch is always available. */ });
    return () => {
      attached = false;
      subscription?.remove();
    };
  }, [sample]);
  return null;
}

export function TiltInput({ sample }: Input) {
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const first = sample.value.sequence;
    const timer = setTimeout(() => {
      if (sample.value.sequence === first) setFallback(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [sample]);
  return fallback ? <AccelerometerInput sample={sample} /> : <GravityInput sample={sample} />;
}
