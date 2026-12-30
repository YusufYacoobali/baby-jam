import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue,
  withTiming, type SharedValue,
} from 'react-native-reanimated';
import { star } from '../../prototype/art.js';
import type { Feedback } from '../game/useFeedback';
import { ink, Sprite } from './Art';
import { jamAward, type Batch, type JamAward } from './jamAward';
import { fittedName } from './layout';
import { littleCrown } from './props';

const stamp = 230;
const duration = 2480;

// Only a newly filled jar earns a stamp. Editing from Toast never starts the
// clock. A real timeout also clears the art when motion is switched off.
export function useJamCelebration(game: Batch, feedback: Feedback) {
  const [award, setAward] = useState(() => jamAward(game));
  const clock = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!award) return;
    if (!reduced) clock.value = withTiming(duration, { duration, easing: Easing.linear });
    const cue = setTimeout(() => {
      feedback('celebrate', award.tier);
      if (Platform.OS !== 'web') {
        AccessibilityInfo.announceForAccessibilityWithOptions(award.message, { priority: 'low' });
      }
    }, stamp);
    const clear = setTimeout(() => setAward(null), duration);
    return () => {
      clearTimeout(cue);
      clearTimeout(clear);
      cancelAnimation(clock);
    };
  }, [award, clock, reduced, feedback]);
  const show = !!award;
  const jarMotion = useAnimatedStyle(() => ({
    transform: [{ scale: !show || reduced ? 1 :
      interpolate(clock.value, [0, 90, 310, 2120, 2400, duration], [1, 1, 0.86, 0.86, 1.025, 1]) }],
  }));
  return { badge: award && { ...award, clock, reduced }, jarMotion, dismiss: () => setAward(null) };
}

// Anchor each star to the outline of the sticker in its 400 × 300 artboard.
// The stagger makes each flash travel around the edge after the initial burst.
const stars = [
  [49, 51, 53], [21, 16, 27], [113, 5, 34], [291, 5, 52], [357, 21, 30],
  [385, 43, 23], [376, 263, 48], [313, 294, 32], [104, 290, 45], [34, 283, 30],
] as const;
const glints = [star('#ffe532'), star('#fffbd2'), star('#ff85a4'), star('#fffdea')];

function Spark({ index, unit, clock, discovery }: {
  index: number; unit: number; clock: SharedValue<number>; discovery: boolean;
}) {
  const [x, y, size] = stars[index];
  const flash = useAnimatedStyle(() => {
    const t = clock.value - stamp - 28 * (index % 3);
    const rise = Math.min(1, Math.max(0, t / 425));
    const settle = 1 - (1 - rise) ** 3;
    const twinkle = Math.max(0, 1 - Math.abs(t - 500 - index * 105) / 210);
    return {
      opacity: Math.min(1, rise * 5),
      transform: [
        { translateX: unit * (200 - x) * (1 - settle) * 0.72 },
        { translateY: unit * ((150 - y) * (1 - settle) * 0.8 - 23 * Math.sin(Math.PI * rise)) },
        { rotate: ((index % 2 ? 1 : -1) * (74 * (1 - settle) + 13 * twinkle - 9)) + 'deg' },
        { scale: settle * (0.82 + 0.42 * twinkle + 0.26 * Math.sin(Math.PI * rise)) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: (x - size / 2) * unit, top: (y - size / 2) * unit }, flash]}>
      <Sprite xml={glints[size >= 40 ? (discovery ? 0 : 1) : 1 + index % 3]} width={size * unit} />
    </Animated.View>
  );
}

export function JamCelebration({ clock, reduced, caption, tier, title, message, width, centerY }: JamAward & {
  clock: SharedValue<number>; reduced: boolean; width: number; centerY: number;
}) {
  const unit = width / 400;
  const motion = useAnimatedStyle(() => {
    if (reduced) return { transform: [{ rotate: '-4deg' }] };
    const t = clock.value;
    const scale = interpolate(t, [0, 85, stamp, 350, 465, 610, 2090, 2180, duration],
      [0.15, 0.15, 1.042, 0.95, 1.017, 1, 1, 1.025, 0.35]);
    return {
      opacity: interpolate(t, [0, 85, 158, 2210, 2410, duration], [0, 0, 1, 1, 0, 0]),
      transform: [
        { translateY: unit * interpolate(t, [0, stamp, 2150, duration], [46, 0, 0, 37]) },
        { rotate: interpolate(t, [0, 85, stamp, 395, 590, 2120, duration], [-17, -17, 3, -6, -4, -4, 9]) + 'deg' },
        { scale },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" role="status" aria-live="polite" accessibilityLabel={message}
      style={[s.sticker, { width, height: 300 * unit, top: centerY - 155 * unit }, motion]}>
      {/* Die-cut Fredoka lettering and ribbon. Both captions remain live text. */}
      <Image source={require('../../assets/congrats.webp')} contentFit="fill" priority="high"
        accessible={false} alt="" aria-hidden draggable={false} pointerEvents="none" style={StyleSheet.absoluteFill} />
      <Text style={[s.type, { top: 174 * unit, lineHeight: 44 * unit, width: 233 * unit,
        fontSize: fittedName(title, 233 * unit, 31 * unit) }]}
        numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>{title}</Text>
      <Text style={[s.type, { top: 228 * unit, lineHeight: 36 * unit, width: 94 * unit,
        fontSize: fittedName(caption, 92 * unit, 21 * unit) }]}
        numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>{caption}</Text>
      {!reduced && stars.map((_, i) => (
        <Spark key={i} index={i} clock={clock} unit={unit} discovery={!!tier} />
      ))}
      {tier === 2 && (
        <View style={{ position: 'absolute', top: -39 * unit, left: 160 * unit, transform: [{ rotate: '10deg' }] }}>
          <Sprite xml={littleCrown} width={78 * unit} />
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  sticker: { position: 'absolute', alignItems: 'center' },
  type: { position: 'absolute', color: ink, fontFamily: 'Fredoka', textAlign: 'center', includeFontPadding: false },
});
