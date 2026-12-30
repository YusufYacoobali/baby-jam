import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion,
  withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { star, wrap } from '../../prototype/art.js';
import { showingDiscovery } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import { ink, Sprite } from './Art';
import { jamAward, type Batch, type JamAward } from './jamAward';
import { fittedName } from './layout';
import { littleCrown } from './props';
import { rewardImpact as hit, rewardDuration as end } from './rewardMotion';

const rebound = 565;
type Clock = SharedValue<number>;
type Part = { unit: number; clock: Clock };

// Tap-through, timeout and screen changes all stop the same clock. A native
// frame can arrive late on the JS thread, so only the active stamp may sound.
export function useJamCelebration(game: Batch, feedback: Feedback, clock: Clock, onDiscover: () => void) {
  const [award, setAward] = useState(() => jamAward(game));
  const collecting = showingDiscovery(game);
  const reduced = useReducedMotion();
  const phase = useRef(0);
  const impactAt = useRef(0);
  const dismissed = useRef(false);
  const dismiss = useCallback(() => {
    dismissed.current = true;
    phase.current = -1;
    setAward(null);
  }, []);
  const cue = useCallback((step: number) => {
    if (!award || phase.current < 0 || step <= phase.current) return;
    phase.current = step;
    if (step === 2) {
      // A busy JS thread may deliver both callbacks on the same frame.
      if (performance.now() - impactAt.current >= 100) feedback('settle', award.tier);
      return;
    }
    impactAt.current = performance.now();
    feedback(reduced ? 'cheer' : 'celebrate', award.tier);
    if (Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(award.message, { priority: 'low' });
    }
  }, [award, feedback, reduced]);
  useAnimatedReaction(() => clock.value, (t, previous) => {
    if (t >= hit && (previous ?? 0) < hit) scheduleOnRN(cue, 1);
    if (t >= rebound && (previous ?? 0) < rebound) scheduleOnRN(cue, 2);
  });
  useEffect(() => {
    if (!award || dismissed.current) return;
    if (collecting || (AppState.currentState && AppState.currentState !== 'active')) {
      dismiss();
      return;
    }
    phase.current = 0;
    // Never play a catch-up thump after a call, app switch or notification.
    const app = AppState.addEventListener('change', state => {
      if (state !== 'active') dismiss();
    });
    const shade = Platform.OS === 'android' && AppState.addEventListener('blur', dismiss);
    let quiet: ReturnType<typeof setTimeout> | undefined;
    if (reduced) quiet = setTimeout(() => cue(1), hit);
    else {
      feedback('windup', award.tier);
      clock.value = withTiming(end, { duration: end, easing: Easing.linear });
    }
    const clear = setTimeout(() => {
      if (dismissed.current) return;
      dismiss();
      if (award.tier) onDiscover();
    }, end);
    return () => {
      phase.current = -1;
      app.remove();
      if (shade) shade.remove();
      clearTimeout(quiet);
      clearTimeout(clear);
      cancelAnimation(clock);
      clock.value = 0;
      feedback('silenceReward');
    };
  }, [award, clock, reduced, feedback, cue, dismiss, onDiscover, collecting]);
  const show = !!award;
  const jarMotion = useAnimatedStyle(() => ({
    transform: [{ scale: !show || reduced ? 1 :
      interpolate(clock.value, [0, 155, 245, hit, 455, rebound, 810, 2720, 2990, end],
        [1, 1, 0.95, 0.76, 0.91, 0.84, 0.86, 0.86, 1.035, 1]) }],
  }));
  return { badge: award && { ...award, clock, reduced }, jarMotion, dismiss };
}

// The little star jumps up from the jar and lands in its spot on the ribbon.
// The 400 × 300 sticker art and this cutout share the same silhouette.
const starBody = 'M191 20Q200 3 209 20L224 46L254 51Q272 54 259 68L236 89L241 119Q244 136 228 129L200 116L172 129Q156 136 159 119L164 89L141 68Q128 54 146 51L176 46Z';
const mascot = wrap(`
  <path d="${starBody}" fill="#ffdc23" stroke="#fffdf2" stroke-width="17"/>
  <path d="${starBody}" fill="#ffdc23" stroke="${ink}" stroke-width="5.3"/>
  <path d="M166 90Q197 108 234 90L239 119Q242 133 229 126L200 113L171 126Q158 132 161 119Z" fill="#ffab11"/>
  <path d="M187 40L193 29M152 59L168 56" fill="none" stroke="#fffdd7" stroke-width="5.5"/>
  <path d="M173 61Q180 49 186 61M214 61Q220 49 227 61" fill="none" stroke="${ink}" stroke-width="5.3"/>
  <path d="M170 69H176M224 69H230" stroke="#ff7390" stroke-width="8"/>
  <path d="M190 64Q200 66 210 64C210 80 190 80 190 64Z" fill="${ink}" stroke="${ink}" stroke-width="3"/>
  <path d="M194 73Q199 69 206 72Q200 77 194 73Z" fill="#ff7797"/>
`, '125 -3 150 150');

function JumpingStar({ unit, clock }: Part) {
  const leap = useAnimatedStyle(() => {
    const t = clock.value;
    const arc = [0, 60, 146, 222, 285, hit];
    return {
      // Swap to the printed star just before impact, as the faces align.
      opacity: t >= hit - 15 ? 0 : interpolate(t, [0, 60, 115, hit], [0, 0, 1, 1]),
      transform: [
        { translateY: unit * interpolate(t, arc, [140, 140, 56, 90, -15, -89], 'clamp') },
        { rotate: interpolate(t, arc, [-33, -33, 12, -9, -18, 3], 'clamp') + 'deg' },
        { scaleX: interpolate(t, arc, [0.1, 0.1, 1.05, 1.34, 1.14, 1.02], 'clamp') },
        { scaleY: interpolate(t, arc, [0.1, 0.1, 1.32, 0.82, 1.46, 1.08], 'clamp') },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: unit * 75 }, leap]}>
      <Sprite xml={mascot} width={150 * unit} />
    </Animated.View>
  );
}

const stars = [
  [49, 51, 53], [21, 16, 27], [113, 5, 34], [291, 5, 52], [357, 21, 30],
  [385, 43, 23], [376, 263, 48], [313, 294, 32], [104, 290, 45], [34, 283, 30],
] as const;
const glints = [star('#ffe532'), star('#fffbd2'), star('#ff85a4'), star('#fffdea')];
const shine = wrap(`
  <path d="M50 3Q53 46 91 50Q54 53 50 97Q45 54 9 50Q47 46 50 3Z" fill="#fff" stroke="#ffec96" stroke-width="3"/>
  <path d="M26 26L74 74M26 74L74 26" stroke="#fff" stroke-width="4"/>
`, '0 0 100 100');

function Spark({ index, unit, clock, discovery }: Part & { index: number; discovery: boolean }) {
  const [x, y, size] = stars[index];
  const flash = useAnimatedStyle(() => {
    const t = clock.value - hit - 22 * (index % 3);
    const rise = Math.min(1, Math.max(0, t / 420));
    const settle = 1 - (1 - rise) ** 3;
    const twinkle = Math.max(0, 1 - Math.abs(t - 570 - index * 146) / 210);
    return {
      opacity: Math.min(1, rise * 5),
      transform: [
        { translateX: unit * (200 - x) * (1 - settle) * 0.72 },
        { translateY: unit * ((150 - y) * (1 - settle) * 0.8 - 19 * Math.sin(Math.PI * rise)) },
        { rotate: ((index % 2 ? 1 : -1) * (74 * (1 - settle) + 13 * twinkle - 9)) + 'deg' },
        { scale: settle * (0.81 + 0.42 * twinkle + 0.34 * Math.sin(Math.PI * rise)) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: (x - size / 2) * unit, top: (y - size / 2) * unit }, flash]}>
      <Sprite xml={glints[size >= 40 ? (discovery ? 0 : 1) : 1 + index % 3]} width={size * unit} />
    </Animated.View>
  );
}

// Follow the arch of the gold lettering. Keep the glint off the recipe text.
function Gleam({ clock, unit, trail }: Part & { trail: boolean }) {
  const size = unit * (trail ? 25 : 51);
  const glint = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, (clock.value - (trail ? 1050 : 980)) / 670));
    const height = Math.sin(Math.PI * t);
    return {
      opacity: Math.min(1, height * 5),
      transform: [
        { translateX: unit * (350 * t - 175) },
        { translateY: unit * (102 - height * 22 + (trail ? 13 : 0)) },
        { rotate: (98 * t - 43) + 'deg' },
        { scale: (0.28 + 0.78 * Math.cos(3 * Math.PI * t) ** 2) * Math.min(1, height * 5) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: -size / 2 }, glint]}>
      <Sprite xml={shine} width={size} />
    </Animated.View>
  );
}

function Crown({ clock, unit, reduced }: Part & { reduced: boolean }) {
  const bounce = useAnimatedStyle(() => {
    const t = reduced ? end : clock.value;
    const arc = [0, 405, rebound, 695, 807, 960, end];
    return {
      opacity: interpolate(t, [0, 405, 520, end], [0, 0, 1, 1]),
      transform: [
        { translateY: unit * interpolate(t, arc, [-16, -16, 7, -3, 3, 0, 0]) },
        { rotate: interpolate(t, arc, [-28, -28, 15, 4, 13, 10, 10]) + 'deg' },
        { scale: interpolate(t, arc, [0.3, 0.3, 1.09, 0.96, 1.04, 1, 1]) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: -32 * unit }, bounce]}>
      <Sprite xml={littleCrown} width={72 * unit} />
    </Animated.View>
  );
}

export function JamCelebration({ clock, reduced, caption, tier, title, message, width, centerY }: JamAward & {
  clock: Clock; reduced: boolean; width: number; centerY: number;
}) {
  const unit = width / 400;
  const motion = useAnimatedStyle(() => {
    if (reduced) return { transform: [{ rotate: '-4deg' }] };
    const t = clock.value;
    const beats = [0, 220, 284, hit, 448, rebound, 706, 824, 970, 2690, 2780, 2920, end];
    const punch = 1.06 + tier * 0.032;
    return {
      opacity: interpolate(t, [0, 220, 325, 2850, 3050, end], [0, 0, 1, 1, 0, 0]),
      transform: [
        { translateY: unit * interpolate(t, beats, [90, 90, 29, 0, 16, -7, 4, -1, 0, 0, -7, 14, 70]) },
        { rotate: interpolate(t, beats, [-19, -19, -12, 3, -9, 0, -6, -3, -4, -4, -7, 3, 16]) + 'deg' },
        { scaleX: interpolate(t, beats, [0.12, 0.12, 0.48, 1.026, 0.87, 1.015, 0.98, 1.009, 1, 1, 1.02, 0.78, 0.16]) },
        { scaleY: interpolate(t, beats, [0.07, 0.07, 0.62, punch, 0.83, 1.07, 0.97, 1.011, 1, 1, 1.045, 0.69, 0.18]) },
      ],
    };
  });
  return (
    <View pointerEvents="none" role="status" aria-live="polite" accessibilityLabel={message}
      style={[s.sticker, { width, height: 300 * unit, top: centerY - 155 * unit }]}>
      <Animated.View style={[s.sticker, StyleSheet.absoluteFill, motion]}>
        {!reduced && stars.map((_, i) => (
          <Spark key={i} index={i} clock={clock} unit={unit} discovery={!!tier} />
        ))}
        {/* Die-cut Fredoka lettering and ribbon. Both captions remain live text. */}
        <Image source={require('../../assets/congrats.webp')} contentFit="fill" priority="high"
          accessible={false} alt="" aria-hidden draggable={false} pointerEvents="none" style={StyleSheet.absoluteFill} />
        <Text style={[s.type, { top: 174 * unit, lineHeight: 44 * unit, width: 233 * unit,
          fontSize: fittedName(title, 233 * unit, 31 * unit) }]}
          numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>{title}</Text>
        <Text style={[s.type, { top: 228 * unit, lineHeight: 36 * unit, width: 94 * unit,
          fontSize: fittedName(caption, 92 * unit, 21 * unit) }]}
          numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>{caption}</Text>
        {!reduced && <Gleam clock={clock} unit={unit} trail={false} />}
        {!reduced && tier > 0 && <Gleam clock={clock} unit={unit} trail />}
        {tier === 2 && <Crown clock={clock} unit={unit} reduced={reduced} />}
      </Animated.View>
      {!reduced && <JumpingStar unit={unit} clock={clock} />}
    </View>
  );
}

const s = StyleSheet.create({
  sticker: { position: 'absolute', alignItems: 'center' },
  type: { position: 'absolute', color: ink, fontFamily: 'Fredoka', textAlign: 'center', includeFontPadding: false },
});
