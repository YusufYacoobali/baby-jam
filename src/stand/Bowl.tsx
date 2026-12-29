import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { fruits } from '../game/game';
import { Sprite } from '../ui/Art';
import { back, contact, empty, glint, napkin, shelf, smallGlint, smiling, waiting } from './art';
import { pressedFruit, type Layout } from './layout';
import { bounce, invite, type StandEffect, type StandMotion } from './motion';

type CounterProps = {
  layout: Layout;
  motion: StandMotion;
  selected: number[];
  guide: boolean;
  onStart: (id?: number) => void;
  onEffect?: StandEffect;
};

function Twinkle({ motion, size, left, top, small }: {
  motion: StandMotion;
  size: number;
  left: number;
  top: number;
  small?: boolean;
}) {
  const { clock, reduced, hover, idle, impact } = motion;
  const shine = useAnimatedStyle(() => {
    const pulse = reduced ? 0 : Math.sin(clock.value * Math.PI * 2 * (small ? 13 : 9) + (small ? 2 : 0));
    return {
      transform: [
        { rotate: (pulse * 14 + (small ? 9 : -8)) + 'deg' },
        { scale: 1 + pulse * 0.17 + idle.value * 0.2 + hover.value * 0.28 + impact.value * 0.5 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[s.float, { left, top }, shine]}>
      <Sprite xml={small ? smallGlint : glint} width={size} height={size} />
    </Animated.View>
  );
}

export function Counter({ layout, motion, selected, guide, onStart, onEffect }: CounterProps) {
  const { bowl, shelves } = layout;
  const { reduced, idle, wave, impact, hover } = motion;
  const { x, y, width: w, height: h } = bowl;
  const busy = selected.length > 0;
  const face = useAnimatedStyle(() => ({
    opacity: hover.value > 0.55 ? 1 : 0,
  }));
  const bowlMotion = useAnimatedStyle(() => {
    const cue = busy && guide ? idle.value : 0;
    const squeeze = reduced ? 0 : impact.value * 0.128;
    const grow = hover.value * 0.062 + cue * 0.052;
    return {
      transform: [
        { translateY: h * (squeeze - grow) * 0.45 },
        { rotate: (cue * -3 + squeeze * 20) + 'deg' },
        { scaleX: 1 + squeeze * 0.64 + grow },
        { scaleY: 1 - squeeze + grow },
      ],
    };
  });
  const bowlBox = { left: x, top: y };
  const target = { left: x, top: y - 0.123 * w, width: w, height: 0.71 * w };

  return (
    <>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {shelves.map((row, i) => (
          <View key={i} style={[s.float, { left: row.x, top: row.y }]}>
            <View style={[s.shadow, { height: row.height * 0.46, top: row.height * 0.26 }]} />
            <Sprite xml={shelf} width={row.width} height={row.height} />
          </View>
        ))}
        <View style={[s.float, { left: x - w * 0.114, top: bowl.bottom - w * 0.235, transform: [{ rotate: '-3deg' }] }]}>
          <Sprite xml={napkin} width={w * 1.228} height={w * 0.321} />
        </View>
        <View style={[s.float, { left: x + w * 0.068, top: bowl.bottom - w * 0.074 }]}>
          <Sprite xml={contact} width={w * 0.864} height={w * 0.117} />
        </View>
      </View>
      <Animated.View pointerEvents="none" style={[s.float, bowlBox, bowlMotion]}>
        <Sprite xml={back} width={w} height={h} />
      </Animated.View>
      <Twinkle motion={motion} size={w * 0.116} left={x - w * 0.086} top={y + w * 0.056} />
      <Twinkle motion={motion} size={w * 0.089} left={x + w * 0.983} top={y - w * 0.02} small />
      <Animated.View pointerEvents="none" style={[s.float, s.front, bowlBox, bowlMotion]}>
        <Sprite xml={busy ? smiling : empty} width={w} height={h} />
        <Animated.View style={[StyleSheet.absoluteFill, face]}>
          <Sprite xml={waiting} width={w} height={h} />
        </Animated.View>
      </Animated.View>
      <Pressable style={[s.float, s.target, target]} accessibilityRole="button"
        accessibilityLabel={busy ? 'Start mashing' : 'Empty bowl'}
        accessibilityHint={busy ? 'Mash ' + selected.map(id => fruits[id].name).join(', ') : 'Pick up to three fruits, then tap the bowl'}
        onPressIn={() => {
          idle.value = 0;
          if (!reduced) impact.value = withTiming(0.85, { duration: 65 });
        }}
        onPressOut={() => {
          invite(idle, reduced);
          if (!reduced) bounce(impact);
        }}
        onPress={({ nativeEvent }) => {
          if (motion.drag.value.id !== -1) return;
          if (busy) {
            // RN Web sends a click with offsetX/Y. A keyboard activation has
            // no touch coordinates, so the mash bowl will choose a fruit.
            const touch = nativeEvent as typeof nativeEvent & { offsetX?: number; offsetY?: number };
            const px = touch?.locationX ?? touch?.offsetX ?? Number.NaN;
            const py = touch?.locationY ?? touch?.offsetY ?? Number.NaN;
            onStart(pressedFruit(bowl, selected, px + target.left, py + target.top));
          } else {
            onEffect?.('empty', 0);
            wave.value = 0;
            wave.value = withTiming(1, { duration: 750 });
          }
        }} />
    </>
  );
}

const s = StyleSheet.create({
  float: { position: 'absolute' },
  shadow: { position: 'absolute', left: '2%', width: '96%', backgroundColor: '#2589813e', borderRadius: 24 },
  front: { zIndex: 4 },
  target: { zIndex: 6 },
});
