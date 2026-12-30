import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, type Dispatch } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue,
  withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { fruits, recipes, type Action } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import { CoronationToast } from '../toast/CoronationToast';
import { Fruit, Sprite } from './Art';
import { CoronationFX } from './CoronationFX';
import { sun } from './coronationBackdrop';
import {
  crownCharge, crownDive, crownEnd, crownImpact, crownLift, crownRest, crownShine, fruitY,
  type CoronationLayout,
} from './coronationMotion';
import { progress } from './flightMotion';
import type { Batch } from './jamAward';
import { rewardImpact, rewardMotion } from './rewardMotion';

type Props = { game: Batch; path: CoronationLayout; dispatch: Dispatch<Action>; feedback: Feedback };
type Motion = { path: CoronationLayout; clock: SharedValue<number> };

const celebration = `All ${recipes.length} jams discovered! Toast earned the crown.`;
const cues = ['crownLift', 'crownCharge', 'crownDive', 'crownHit', 'crownShine'] as const;

function useCoronation(feedback: Feedback, dispatch: Dispatch<Action>) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(reduced ? 3100 : 0);
  const last = useRef(-1);
  const finish = useCallback(() => {
    if (last.current === cues.length) return;
    last.current = cues.length;
    dispatch({ type: 'finishDiscovery' });
  }, [dispatch]);

  const beat = useCallback((n: number) => {
    // If JS stalls, let the current beat win. Never queue missed pulses.
    if (n <= last.current) return;
    const at = [crownLift, crownCharge, crownDive, crownImpact, crownShine][n];
    if (!reduced && clock.value - at > 185) return;
    last.current = n;
    feedback(reduced ? 'crownCalm' : cues[n]);
    if (n === 3 && Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(celebration, { priority: 'low' });
    }
  }, [clock, feedback, reduced]);
  useAnimatedReaction(() => clock.value, (t, prev) => {
    if (reduced) return;
    const before = prev ?? 0;
    if (before < crownShine && t >= crownShine) scheduleOnRN(beat, 4);
    else if (before < crownImpact && t >= crownImpact) scheduleOnRN(beat, 3);
    else if (before < crownDive && t >= crownDive) scheduleOnRN(beat, 2);
    else if (before < crownCharge && t >= crownCharge) scheduleOnRN(beat, 1);
    else if (before < crownLift && t >= crownLift) scheduleOnRN(beat, 0);
  });
  useEffect(() => {
    last.current = -1;
    if (AppState.currentState && AppState.currentState !== 'active') {
      finish();
      return;
    }
    const app = AppState.addEventListener('change', state => {
      if (state !== 'active') finish();
    });
    const shade = Platform.OS === 'android' && AppState.addEventListener('blur', finish);
    let quiet: ReturnType<typeof setTimeout> | undefined;
    if (reduced) quiet = setTimeout(() => beat(3), crownLift);
    else clock.value = withTiming(crownEnd, { duration: crownEnd, easing: Easing.linear }, complete => {
      if (complete) scheduleOnRN(finish);
    });
    const fallback = setTimeout(finish, reduced ? 1650 : crownEnd + 300);
    return () => {
      last.current = cues.length;
      clearTimeout(quiet);
      clearTimeout(fallback);
      app.remove();
      if (shade) shade.remove();
      cancelAnimation(clock);
      feedback('crownCancel');
    };
  }, [clock, beat, feedback, finish, reduced]);
  return { clock, finish, reduced };
}

// A victory lap for all six ingredients, with the middle pair arriving last.
function Guest({ path, clock, id }: Motion & { id: number }) {
  const { unit, cx } = path;
  const lane = id - (fruits.length - 1) / 2;
  const size = unit * 0.171;
  const start = crownImpact + 138 + (2.5 - Math.abs(lane)) * 155;
  const y = fruitY(path, lane);
  const move = useAnimatedStyle(() => {
    const t = clock.value - start;
    const rise = progress(t, 0, 335);
    const hop = Math.sin(rise * Math.PI);
    const life = Math.sin((t - 334) * 0.008 + lane * 1.4) * progress(t, 334, 510);
    return {
      opacity: progress(t, 0, 98),
      transform: [
        { translateX: unit * lane * 0.058 * (1 - rise) ** 2 },
        { translateY: unit * (0.087 * (1 - rise) ** 2 - 0.022 * hop + 0.014 * life) },
        { rotate: (lane * 8.7 - 39 * hop * Math.sign(lane) + 10 * life) + 'deg' },
        { scale: interpolate(t, [0, 215, 337, 452], [0.1, 1.095, 0.9, 1], 'clamp') },
      ],
    };
  });
  return (
    <Animated.View style={[{
      position: 'absolute', left: cx + lane * unit * 0.157 - size / 2, top: y - size / 2,
    }, move]}>
      <Fruit id={id} size={size} happy />
    </Animated.View>
  );
}

function Prize({ path: { unit, cx, cy, room }, clock }: Motion) {
  const size = Math.min(unit * 0.955, room * 0.505);
  const pop = useAnimatedStyle(() => {
    const t = clock.value - crownImpact;
    const beat = [85, 263, 395, 515, 664];
    return {
      opacity: progress(t, 83, 180),
      transform: [
        { translateY: unit * interpolate(t, beat, [0.2, -0.032, 0.012, -0.007, 0], 'clamp') },
        { rotate: interpolate(t, beat, [9, -5, 2.5, -2, -1.4], 'clamp') + 'deg' },
        { scaleX: interpolate(t, beat, [0.11, 1.055, 0.95, 1.022, 1], 'clamp') },
        { scaleY: interpolate(t, beat, [0.24, 1.19, 0.87, 1.065, 1], 'clamp') },
      ],
    };
  });
  return (
    <Animated.View testID="jam-champ" style={[{
      position: 'absolute', left: cx - size / 2, top: cy + unit * 0.398,
    }, pop]}>
      <Image source={require('../../assets/jam-champ.webp')} contentFit="contain"
        accessible={false} alt="" style={{ width: size, height: size * 0.44 }} />
    </Animated.View>
  );
}

export function Coronation({ game, path, feedback, dispatch }: Props) {
  const { clock, reduced, finish } = useCoronation(feedback, dispatch);
  const { unit, height, cy, cx } = path;
  const color = game.recipe.color;
  const hide = useAnimatedStyle(() => ({ opacity: 1 - progress(clock.value, crownRest + 220, crownEnd) }));
  const camera = useAnimatedStyle(() => {
    const t = clock.value;
    const { x, y, rotation, scale } = rewardMotion(t - crownImpact + rewardImpact, 2, unit);
    return { transform: [{ translateX: x }, { translateY: y }, { rotate: rotation + 'deg' }, { scale }] };
  });
  const bow = useAnimatedStyle(() => {
    const t = clock.value;
    const drop = progress(t, crownRest + 58, crownRest + 275);
    return {
      opacity: 1 - progress(t, crownRest + 80, crownRest + 212),
      transform: [
        { translateY: unit * (0.3 * drop ** 2 - 0.035 * progress(t, crownRest, crownRest + 58)) },
        { scale: 1 + 0.025 * progress(t, crownRest, crownRest + 58) - drop * drop * 0.28 },
      ],
    };
  });
  const light = useAnimatedStyle(() => ({
    opacity: progress(clock.value, 85, 400),
    transform: [
      { rotate: (clock.value * 0.008) + 'deg' },
      { scale: 1.08 - 0.08 * progress(clock.value, crownImpact, crownImpact + 425) },
    ],
  }));
  const glow = useAnimatedStyle(() => ({
    opacity: progress(clock.value, 85, 390),
    backgroundColor: '#fc698a',
  }));
  const halo = Math.max(unit * 2.47, Math.min(height * 1.4, unit * 3.25));
  return (
    <Pressable testID="coronation" accessibilityRole="button" accessibilityLabel={celebration}
      accessibilityHint={game.discovery === 'crownServe' ? 'Continue to Toast' : 'Continue to label your jar'}
      aria-live={Platform.OS === 'web' ? 'polite' : undefined} onPress={finish} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, hide]} pointerEvents="none" aria-hidden>
        <Animated.View style={[StyleSheet.absoluteFill, glow]} />
        <Animated.View style={[StyleSheet.absoluteFill, camera]}>
          <Animated.View style={[{ position: 'absolute', left: cx - halo / 2, top: cy - halo / 2 }, light]}>
            <Sprite xml={sun} width={halo} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, bow]}>
            {fruits.map((_, id) => <Guest key={id} id={id} path={path} clock={clock} />)}
            <CoronationToast path={path} clock={clock} color={color} reduced={reduced} />
            <Prize path={path} clock={clock} />
            {!reduced && <CoronationFX path={path} clock={clock} color={color} />}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
