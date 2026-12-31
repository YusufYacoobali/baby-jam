import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { wrap } from '../../prototype/art.js';
import type { PourLayout } from '../game/pour';
import { ink, paper, Sprite } from '../ui/Art';
import { Toy } from '../ui/Motion';

const arrow = '<path d="M46 78Q23 74 22 43L11 45Q5 46 9 39L24 16Q27 12 31 15L51 34Q56 39 49 40L38 42Q34 62 49 74Q53 79 46 78Z" ' +
  'fill="#ffda31" stroke="' + ink + '" stroke-width="4.6"/>';
const arrows = wrap(arrow + '<g transform="translate(200 0) scale(-1 1)">' + arrow + '</g>', '0 0 200 100');

function phone(color: string) {
  return wrap(
    '<rect x="21" y="5" width="58" height="90" rx="14" fill="#fa6690" stroke="' + ink + '" stroke-width="5"/>' +
    '<rect x="28" y="13" width="44" height="71" rx="8" fill="#fff9de" stroke="' + ink + '" stroke-width="3.5"/>' +
    '<rect x="40" y="10" width="20" height="9" rx="4" fill="' + ink + '"/>' +
    '<path d="M49 29Q50 27 52 30C54 37 66 45 66 56C66 78 34 78 34 56C34 45 45 37 49 29Z" fill="' + color +
    '" stroke="' + ink + '" stroke-width="3.8"/>' +
    '<path d="M41 50L45 44" fill="none" stroke="#fffdf1" stroke-width="4"/>' +
    '<path d="M43 56V58M57 56V58" stroke="' + ink + '" stroke-width="4.4"/>' +
    '<path d="M47 61Q50 66 53 61" stroke="' + ink + '" stroke-width="2.6" fill="none"/>', '0 0 100 100');
}

const tap = wrap(
  '<g stroke="' + ink + '" stroke-width="5">' +
  '<path d="M46 7V17M20 18L28 25M12 41L23 40M68 16L61 24" fill="none"/>' +
  '<path d="M38 62V34C38 23 53 23 53 34V49C54 42 67 42 67 51C69 46 79 47 79 56C82 53 91 55 91 64' +
  'C91 86 81 95 62 95Q47 95 35 83L22 66C16 57 26 51 32 56Z" fill="' + paper + '"/>' +
  '<path d="M53 49V58M67 51V60M79 56V63" stroke-width="4"/></g>', '0 0 100 100');

type Props = {
  layout: PourLayout; header: number; mode: 'touch' | 'lift' | 'paused'; color: string; ask?: () => void;
};

export function PourCue({ layout, header, mode, color, ask }: Props) {
  const { jar, jarTop, lip, w } = layout;
  const size = Math.min(jar * 0.31, (jarTop - lip + jar * 0.21) * 0.45);
  const showPhone = mode === 'lift' || !!ask;
  const top = header + (lip + jarTop) / 2 - size * (mode !== 'touch' || ask ? 0.95 : 0.74);
  const art = useMemo(() => showPhone ? phone(color) : tap, [color, showPhone]);
  const reduced = useReducedMotion();
  const phase = useSharedValue(0);
  const opacity = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) return;
    const swing = (to: number, duration: number) => withTiming(to, { duration, easing: Easing.inOut(Easing.sin) });
    opacity.value = withDelay(230, withTiming(1, { duration: 145 }));
    phase.value = withRepeat(withSequence(
      withDelay(480, swing(1, 440)), withDelay(630, swing(0, 440)),
    ), -1);
    return () => {
      cancelAnimation(phase);
      cancelAnimation(opacity);
    };
  }, [opacity, phase, reduced]);
  const appear = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: (1 - opacity.value) * 9 }],
  }));
  const lift = useAnimatedStyle(() => ({
    transform: showPhone ? [
      { perspective: size * 3.5 },
      // Keep the bottom edge planted as the screen tilts up from the table.
      { translateY: size * 0.42 },
      { rotateX: (reduced ? 0 : 69 * (1 - phase.value)) + 'deg' },
      { translateY: -size * 0.42 },
    ] : [{ rotate: '-9deg' }, { translateY: size * 0.08 * phase.value }],
  }));
  const content = (
    <View style={{ alignItems: 'center' }}>
      <View style={{ height: size, width: size * 2, alignItems: 'center' }}>
        {showPhone && <Sprite xml={arrows} width={2 * size} height={size} />}
        <Animated.View style={[{ position: 'absolute' }, lift]}>
          <Sprite xml={art} width={size} />
        </Animated.View>
      </View>
      <Text maxFontSizeMultiplier={1.1} style={[s.text,
        { fontSize: size * 0.31, lineHeight: size * 0.46 },
        !!ask && { borderRadius: size * 0.28, paddingHorizontal: size * 0.24,
          backgroundColor: '#ffdc43', borderColor: ink, borderWidth: size * 0.039 }]}>
        {ask ? 'Enable tilt' : mode === 'lift' ? 'Lift to pour' : mode === 'paused' ? 'Tap to resume' : 'Tap the jar'}
      </Text>
      {mode !== 'touch' && <Text maxFontSizeMultiplier={1.1}
        style={[s.text, { fontSize: size * 0.235, lineHeight: size * 0.35 }]}>
        {mode === 'lift' ? 'Lay flat to pause' : 'Or lay flat, then lift'}
      </Text>}
    </View>
  );
  return (
    <Animated.View pointerEvents={ask ? 'box-none' : 'none'} aria-hidden={!ask}
      style={[{ position: 'absolute', width: w, top, alignItems: 'center' }, appear]}>
      {ask ? <>
        <Toy accessibilityLabel="Enable tilt" onPress={ask}>{content}</Toy>
        <Text pointerEvents="none" maxFontSizeMultiplier={1.1}
          style={[s.text, { fontSize: size * 0.24, lineHeight: size * 0.37 }]}>or tap the jar</Text>
      </> : content}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  text: { textAlign: 'center', fontFamily: 'Fredoka', color: ink, includeFontPadding: false },
});
