import { useEffect, type ReactNode } from 'react';
import { Pressable, View, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { star } from '../../prototype/art.js';
import { Sprite } from './Art';

type ToyProps = PressableProps & {
  children: ReactNode;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
};

// Keep the hit box still while the illustration indents under a finger.
export function Toy({ children, style, contentStyle, ...props }: ToyProps) {
  const pressure = useSharedValue(0);
  const press = useAnimatedStyle(() => ({
    transform: [
      { translateY: 2 * pressure.value },
      { scaleX: 1 - pressure.value * 0.06 },
      { scaleY: 1 - pressure.value * 0.14 },
    ],
    opacity: 1 - pressure.value * 0.15,
  }));
  return (
    <Pressable accessibilityRole="button" hitSlop={4} {...props} style={style}
      onPressIn={() => { pressure.value = withTiming(1, { duration: 55 }); }}
      onPressOut={() => { pressure.value = withSpring(0, { stiffness: 480, damping: 16 }); }}>
      <Animated.View pointerEvents="none" style={[contentStyle, press]}>{children}</Animated.View>
    </Pressable>
  );
}

type ArrivalProps = {
  children: ReactNode;
  style?: ViewStyle;
  from?: number;
  scale?: number;
  delay?: number;
};

export function Arrival({ children, style, from = 14, scale = 0.87, delay = 0 }: ArrivalProps) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    t.value = withDelay(delay, withSpring(1, { mass: 0.77, stiffness: 225, damping: 19 }));
  }, [delay, reduced, t]);
  const motion = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.value * 2.25),
    transform: [{ translateY: (1 - t.value) * from }, { scale: scale + t.value * (1 - scale) }],
  }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}

export function Glint({ size, color, style, delay = 0 }: {
  size: number; color?: string; style?: ViewStyle; delay?: number;
}) {
  const reduced = useReducedMotion();
  const t = useSharedValue(reduced ? 0.75 : 0);
  useEffect(() => {
    if (reduced) return;
    t.value = withDelay(delay, withRepeat(withSequence(
      withTiming(1, { duration: 570, easing: Easing.out(Easing.sin) }),
      withTiming(0, { duration: 810, easing: Easing.inOut(Easing.sin) }),
    ), -1));
  }, [delay, reduced, t]);
  const motion = useAnimatedStyle(() => ({
    transform: [{ rotate: (18 * t.value - 9) + 'deg' }, { scale: 0.66 + t.value * 0.39 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, style, motion]}>
      <Sprite width={size} xml={star(color)} />
    </Animated.View>
  );
}

export function Shadow({ width, style }: { width: number; style?: ViewStyle }) {
  return (
    <View pointerEvents="none" style={[{
      position: 'absolute', bottom: 0, width, height: width * 0.14, borderRadius: 99,
      backgroundColor: '#9f472e4a', alignSelf: 'center', transform: [{ scaleY: 0.8 }],
    }, style]} />
  );
}
