import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withRepeat, withTiming,
} from 'react-native-reanimated';
import { Sprite } from '../ui/Art';
import { cabinet, cloud, ivy, sunshine, whisk, windowFrame } from './sceneryArt';

type Props = { width: number; height: number; unit: number; counter: number };
const ratio = 548 / 360;
const turn = Math.PI * 2;

export function Scenery({ width, height, unit, counter }: Props) {
  const margin = (width - unit) / 2;
  if (width < 560 || height < 452 || margin < Math.max(96, unit * 0.185)) return null;

  // The window and cupboard get their own strip of wall outside the stage.
  const size = Math.min(margin * 0.87, unit * 0.66);
  const inset = (margin - size) * 0.46;
  return <Sides size={size} inset={inset} unit={unit} counter={counter} />;
}

function Sides({ size, inset, unit, counter }: Omit<Props, 'width' | 'height'> & {
  size: number;
  inset: number;
}) {
  const still = useReducedMotion();
  const visible = counter >= unit * 0.55;
  const h = size * ratio;
  const px = size / 360;
  const zoom = Math.min(1, Math.max(0.78, counter * 0.89 / h));
  const top = Math.min(unit * 0.24, Math.max(unit * 0.045, (Math.min(unit * 1.22, counter) - h * zoom) * 0.41));

  const time = useSharedValue(0);
  const opacity = useSharedValue(visible ? 1 : 0);
  const scale = useSharedValue(zoom);
  const offset = useSharedValue(top);
  useEffect(() => {
    if (still || !visible) return;
    time.value = 0;
    time.value = withRepeat(withTiming(turn, { duration: 22000, easing: Easing.linear }), -1);
    return () => cancelAnimation(time);
  }, [time, still, visible]);
  useEffect(() => {
    // Follow the same rise and fall as the tabletop. Hide the props while
    // mashing, when there's only a sliver of wall behind the header.
    const timing = { duration: still ? 0 : 380, easing: Easing.out(Easing.cubic) };
    opacity.value = withTiming(visible ? 1 : 0, { duration: still ? 0 : visible ? 330 : 135 });
    scale.value = withTiming(zoom, timing);
    offset.value = withTiming(top, timing);
  }, [scale, opacity, offset, zoom, top, still, visible]);

  const panel = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: offset.value - (1 - scale.value) * h / 2 },
      { scale: scale.value },
    ],
  }));
  const sun = useAnimatedStyle(() => ({
    transform: [
      { translateY: Math.sin(time.value * 5) * 3 * px },
      { rotate: Math.sin(time.value * 3) * 5 + 'deg' },
    ],
  }));
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.sin(time.value * 2) * 9 * px }],
  }));
  const sway = useAnimatedStyle(() => ({
    transform: [{ rotate: Math.sin(time.value * 4) * 3 + 'deg' }],
  }));
  const swing = useAnimatedStyle(() => {
    const angle = Math.sin(time.value * 14) * Math.max(0, Math.cos(time.value * 2)) ** 2;
    return { transform: [{ rotate: angle * 5 + 'deg' }] };
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
      <Animated.View style={[s.side, { left: inset, width: size, height: h }, panel]}>
        <Sprite width={size} height={h} xml={windowFrame} />
        <Animated.View style={[s.side, { left: 60 * px, top: 141 * px }, sun]}>
          <Sprite width={102 * px} xml={sunshine} />
        </Animated.View>
        <Animated.View style={[s.side, { left: 204 * px, top: 181 * px }, drift]}>
          <Sprite width={90 * px} height={50 * px} xml={cloud} />
        </Animated.View>
        <Animated.View style={[s.hanging, { left: 3 * px, top: 394 * px }, sway]}>
          <Sprite width={90 * px} height={150 * px} xml={ivy} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[s.side, { right: inset, width: size, height: h }, panel]}>
        <Sprite width={size} height={h} xml={cabinet} />
        <Animated.View style={[s.hanging, { left: 144 * px, top: 381 * px }, swing]}>
          <Sprite width={72 * px} height={160 * px} xml={whisk} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  side: { position: 'absolute' },
  hanging: { position: 'absolute', transformOrigin: '50% 0%' },
});
