import { useCallback, useEffect, useRef, type Dispatch } from 'react';
import { AccessibilityInfo, AppState, Platform, Pressable, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation, Easing, interpolate, useAnimatedReaction, useAnimatedStyle, useReducedMotion,
  withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { earnsCrown, findRecipe, recipes, showingCoronation, type Action } from '../game/game';
import type { Feedback } from '../game/useFeedback';
import { JarFlight } from './JarFlight';
import { DiscoveryShelf } from './Pantry';
import { discoveryLayers, flightEnd, flightImpact, flightRest, progress } from './flightMotion';
import type { Batch } from './jamAward';
import { pantryLayout } from './pantryLayout';

const lift = 165;
const tick = flightImpact + 240;
const quietDuration = 1180;
const handoff = flightImpact + 960;

type Props = {
  game: Batch; width: number; height: number; clock: SharedValue<number>;
  feedback: Feedback; dispatch: Dispatch<Action>;
};

// Keep this clock independent of the jar reveal. The player can begin decorating
// early, in which case we show the finished, personalized jar on the way out.
export function Discovery({ game, width, height, clock, feedback, dispatch }: Props) {
  const { save, recipe } = game;
  const reduced = useReducedMotion();
  // The lid has already recorded the new recipe at recent[0]. The previous
  // batch only sets the direction we scroll from, never where we land.
  const previous = reduced ? recipe : findRecipe(save.recent[1]);
  const layout = pantryLayout(width, height, recipe.index, recipes.length, previous?.index);
  const count = save.recent.length;
  const tier = count === recipes.length ? 2 : 1;
  const finale = earnsCrown(game);
  const lifted = showingCoronation(game);
  const duration = finale ? handoff : flightEnd;
  const message = `${recipe.name} added to My jams. ${count} of ${recipes.length}.`;
  const step = useRef(0);
  const lastBeat = useRef(0);
  const finish = useCallback((interrupted = false) => {
    if (step.current < 0) return;
    step.current = -1;
    dispatch({ type: finale && !interrupted ? 'startCoronation' : 'finishDiscovery' });
  }, [dispatch, finale]);

  const beat = useCallback((index: number) => {
    if (step.current < 0 || index <= step.current) return;
    if (index === 1 && clock.value >= flightImpact) return;
    step.current = index;
    const now = performance.now();
    // If a stalled frame crosses two thresholds, don't stack vibrations.
    if (index === 3 && now - lastBeat.current < 110) return;
    lastBeat.current = now;
    feedback(reduced ? 'shelfCalm' : index === 1 ? 'shelfLift' : index === 2 ? 'shelfHit' : 'shelfTick', tier);
    if (index === 2 && Platform.OS !== 'web') {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { priority: 'low' });
    }
  }, [feedback, reduced, message, tier, clock]);

  useAnimatedReaction(() => clock.value, (t, previous) => {
    if (reduced || lifted) return;
    const before = previous ?? 0;
    if (t >= flightImpact && before < flightImpact) scheduleOnRN(beat, 2);
    else if (t >= tick && before < tick) scheduleOnRN(beat, 3);
    else if (t >= lift && before < lift) scheduleOnRN(beat, 1);
  });
  useEffect(() => {
    // A skip from either the jar or the header should still present a full
    // shelf under the crown. A normal flight is already at this frame.
    if (lifted) {
      clock.value = handoff;
      return;
    }
    step.current = 0;
    if (AppState.currentState && AppState.currentState !== 'active') {
      finish(true);
      return;
    }
    const app = AppState.addEventListener('change', state => {
      if (state !== 'active') finish(true);
    });
    const shade = Platform.OS === 'android' && AppState.addEventListener('blur', () => finish(true));
    let quiet: ReturnType<typeof setTimeout> | undefined;
    if (reduced) quiet = setTimeout(() => beat(2), 95);
    else clock.value = withTiming(duration, { duration, easing: Easing.linear }, complete => {
      if (complete) scheduleOnRN(finish);
    });
    // A stopped animator (e.g. system settings changed mid-flight) must
    // never leave a player stuck behind a temporary shelf.
    const fallback = setTimeout(() => finish(), reduced ? quietDuration : duration + 300);
    return () => {
      step.current = -1;
      clearTimeout(fallback);
      clearTimeout(quiet);
      app.remove();
      if (shade) shade.remove();
      cancelAnimation(clock);
      feedback('shelfCancel');
    };
  }, [clock, beat, finish, reduced, feedback, lifted, duration]);

  const enter = useAnimatedStyle(() => {
    if (reduced) return { opacity: 1, transform: [{ translateY: 0 }] };
    const t = clock.value;
    const rise = 1 - progress(t, 30, 315);
    return {
      opacity: discoveryLayers(t).entrance,
      transform: [{ translateY: height * 0.18 * rise ** 3 }],
    };
  });
  const exit = useAnimatedStyle(() => {
    const t = reduced ? 0 : clock.value;
    const { hide } = discoveryLayers(t);
    return {
      opacity: 1 - hide,
      transform: [
        { translateY: height * interpolate(t, [flightRest, flightRest + 55, flightRest + 206], [0, -0.012, 0.12], 'clamp') },
        { scale: 1 - 0.105 * hide * hide },
      ],
    };
  });
  return (
    <Pressable style={StyleSheet.absoluteFill} testID="discovery" onPress={() => finish()}
      accessibilityRole="button" accessibilityLabel={message}
      accessibilityHint={`Spot ${recipe.index + 1}. ${finale ? 'Crown Toast' : game.discovery === 'serve' ? 'Continue to Toast' : 'Continue to label your jar'}`}
      aria-live={Platform.OS === 'web' ? 'polite' : undefined}>
      <Animated.View style={[StyleSheet.absoluteFill, exit]} pointerEvents="none">
        <Animated.View style={[StyleSheet.absoluteFill, enter]}>
          <DiscoveryShelf width={width} height={height} save={save} recipe={recipe} layout={layout} clock={clock} lifted={lifted} />
        </Animated.View>
        <JarFlight width={width} height={height} save={save} recipe={recipe} layout={layout} clock={clock} />
      </Animated.View>
    </Pressable>
  );
}
