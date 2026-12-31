import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { fruits } from '../game/game';
import { Sprite } from '../ui/Art';
import { characters, fruitShadow, glint, sparks } from './art';
import { fruitBase, fruitLayer, standLayers } from './layout';
import { snap } from './motion';
import { acceptsClick, type FruitClick } from './tap';
import { useFruitMotion, type FruitProps } from './useFruitMotion';

const turn = Math.PI * 2;
const clamp = (n: number) => {
  'worklet';
  return Math.max(-1, Math.min(1, n));
};

export function Produce(props: FruitProps) {
  const { id, hinted, guide, layout: { shelves }, motion } = props;
  const { reduced, clock, idle, wave, drag, kick, bumped, impact } = motion;
  const {
    origin, slot, goal, picked, full, gesture, select,
    x, y, scale, tilt, press, flight, lift, shimmer, dropDepth, overLip,
  } = useFruitMotion(props);
  const { size } = slot;
  const art = characters[id];
  const { eyeY } = art;

  const gaze = useDerivedValue(() => {
    const hand = drag.value;
    if (reduced || picked || hand.id === id || hand.id === -1) return withSpring(0, snap);
    return withSpring(clamp((hand.x - slot.x) / size), snap);
  });
  const body = useAnimatedStyle(() => {
    const t = clock.value * turn;
    const held = drag.value.id === id;
    const air = 4 * flight.value * (1 - flight.value);
    const lean = gaze.value;
    const bonk = bumped.value === id ? kick.value : 0;
    const nudge = guide && !held ? idle.value : 0;
    const requested = hinted && !picked && !held;
    const wiggle = requested && !reduced ? Math.sin(t * 43 + id) * Math.max(0, Math.sin(t * 9)) : 0;
    const waveTime = (wave.value * 2 - id * 0.2);
    const hop = waveTime > 0 && waveTime < 1 ? Math.sin(waveTime * Math.PI) : 0;
    const breathe = reduced || held ? 0 : Math.sin(t * (8 + id % 3) + id * 1.73);
    const squash = press.value * 0.16 + Math.abs(bonk) * 0.1 - breathe * 0.018;
    const dx = size * (lean * 0.064 + bonk * 0.117 + nudge * 0.104);
    const settling = picked ? impact.value * 0.094 : 0;
    const dy = size * (Math.abs(lean) * 0.013 + (hop + Math.abs(bonk)) * 0.112 + Math.abs(wiggle) * 0.06 - settling);
    const roll = tilt.value + lean * 8 + bonk * 16 + nudge * 19 + wiggle * 10 + breathe * 1.55;
    return {
      transform: [
        { translateX: x.value - slot.x + dx },
        { translateY: y.value - slot.y - air * lift.value - dy + size * squash * scale.value * 0.45 },
        { rotate: (roll + air * (id % 2 ? 17 : -18)) + 'deg' },
        { scaleX: scale.value * (1 + squash * 0.67 + air * 0.075) },
        { scaleY: scale.value * (1 - squash + air * 0.075) },
      ],
    };
  });
  // Updating transforms mustn't ask native layout to re-sort all siblings.
  const depth = useAnimatedStyle(() => {
    const inFront = drag.value.id === id || dropDepth.value >= 0 || (overLip.value && flight.value < 0.55);
    return { zIndex: fruitLayer(inFront, flight.value < 1) };
  });
  const blink = useDerivedValue(() => {
    const t = (clock.value * (4 + id % 3) + id * 0.308 + 0.2) % 1;
    return reduced ? 0 : Math.max(0, 1 - Math.abs(t - 0.5) * 56);
  });
  const eyes = useAnimatedStyle(() => {
    const looking = drag.value.id !== -1 && !reduced;
    return {
      transform: [
        { translateX: gaze.value * size * 0.03 },
        { translateY: size * (blink.value * eyeY + (looking ? clamp((drag.value.y - slot.y) / size) * 0.026 : 0)) },
        { scaleY: 1 - blink.value * 0.94 },
      ],
    };
  });
  const surprised = useDerivedValue(() =>
    drag.value.id === id || dropDepth.value >= 0 || flight.value < 0.88 || (bumped.value === id && Math.abs(kick.value) > 0.35));
  const delighted = useDerivedValue(() => picked && !surprised.value &&
    (shimmer.value < 1 || Math.abs(impact.value) > 0.35));
  const regular = useAnimatedStyle(() => ({ opacity: surprised.value || delighted.value ? 0 : 1 }));
  const happy = useAnimatedStyle(() => ({ opacity: delighted.value ? 1 : 0 }));
  const wow = useAnimatedStyle(() => ({ opacity: surprised.value ? 1 : 0 }));
  const hollow = useAnimatedStyle(() => ({
    opacity: picked ? 0.9 : drag.value.id === id ? 0.45 : 0,
    transform: [
      { rotate: slot.tilt + 'deg' },
      { scale: 0.86 - press.value * 0.11 + (picked && full ? Math.abs(impact.value) * 0.12 : 0) },
    ],
  }));
  const shade = useAnimatedStyle(() => ({
    opacity: drag.value.id === id ? 0 : Math.max(0, (flight.value - 0.65) * 2.5),
    transform: [{ translateX: x.value - slot.x }, { scale: scale.value }],
  }));
  const burst = useAnimatedStyle(() => {
    const bonk = bumped.value === id ? Math.max(0, (Math.abs(kick.value) - 0.2) / 0.8) : 0;
    return {
      opacity: Math.max(1 - shimmer.value ** 2, bonk),
      transform: [
        { translateX: x.value - slot.x }, { translateY: y.value - slot.y },
        { scale: bonk > 0 ? 1.45 - 0.4 * bonk : 0.45 + shimmer.value * 1.05 },
      ],
    };
  });

  return (
    <>
      <Animated.View pointerEvents="none" style={[s.ghost, {
        left: slot.x - size * 0.36,
        top: picked ? goal.y + goal.size * fruitBase[id] - size * 0.0495 : shelves[Math.floor(id / 3)].y,
      }, shade]}>
        <Sprite xml={fruitShadow} width={size * 0.72} height={size * 0.099} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.ghost, origin, hollow]}>
        <Sprite xml={art.ghost} width={size} height={size} />
      </Animated.View>
      <Animated.View pointerEvents="none" testID={`stand-fruit-${id}`} style={[s.float, origin, body, depth]}>
        <Sprite xml={art.body} width={size} height={size} />
        <Animated.View style={[StyleSheet.absoluteFill, regular]}>
          <Sprite xml={art.smile} width={size} height={size} />
          <Animated.View style={[StyleSheet.absoluteFill, eyes]}>
            <Sprite xml={art.eyes} width={size} height={size} />
          </Animated.View>
        </Animated.View>
        {picked && (
          <Animated.View style={[StyleSheet.absoluteFill, happy]}>
            <Sprite xml={art.happy} width={size} height={size} />
          </Animated.View>
        )}
        <Animated.View style={[StyleSheet.absoluteFill, wow]}>
          <Sprite xml={art.wow} width={size} height={size} />
        </Animated.View>
        {hinted && !picked && (
          <View style={[s.float, { top: size * 0.03, right: -size * 0.02 }]}>
            <Sprite xml={glint} width={size * 0.22} height={size * 0.22} />
          </View>
        )}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.burst, origin, burst]}>
        <Sprite xml={sparks} width={size} height={size} />
      </Animated.View>
      <GestureDetector gesture={gesture} touchAction="none" userSelect="none" enableContextMenu={false}>
        <View collapsable={false} accessible focusable accessibilityRole="button" accessibilityLabel={fruits[id].name}
          accessibilityState={{ selected: picked }} aria-pressed={picked}
          accessibilityHint={picked ? 'Return to the shelf' : full ? 'The bowl is full'
            : hinted ? 'Add to the bowl for this recipe' : 'Drag to the bowl or tap to add'}
          accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={select} onAccessibilityTap={select}
          onClick={event => {
            if (acceptsClick(event.nativeEvent as FruitClick, Platform.OS === 'web')) select();
          }}
          style={[s.hit, origin]} />
      </GestureDetector>
    </>
  );
}

const s = StyleSheet.create({
  float: { position: 'absolute' },
  hit: { position: 'absolute', zIndex: standLayers.controls, borderRadius: 24, cursor: 'pointer' },
  ghost: { position: 'absolute', zIndex: standLayers.shadow },
  burst: { position: 'absolute', zIndex: standLayers.sparkles },
});
