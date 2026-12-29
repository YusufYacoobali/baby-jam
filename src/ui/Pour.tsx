import { useEffect, useLayoutEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useReducedMotion,
  useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { skin, wrap } from '../../prototype/art.js';
import { canPour, recipes, type Game, type Recipe, type Texture } from '../game/game';
import { liftJar, remainingPour } from '../game/pour';
import type { Feedback } from '../game/useFeedback';
import type { MashEntry } from '../mash/StartPad';
import { Toast } from '../toast/Toast';
import { ink, Sprite } from './Art';
import { gleam, jamArt, labelArt, lidArt, openGlass } from './jarArt';
import { MashBowl } from './MashBowl';
import { Glint, Shadow } from './Motion';
import type { ScreenProps } from './Rack';
import { standLayout } from './Stand';
import { mashLayout } from './layout';

type MashGame = Extract<Game, { screen: 'mash' }>;
const spring = { stiffness: 300, damping: 16, mass: 0.8 };

function usePour(ready: boolean, feedback: Feedback, onSave: () => void) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const stream = useSharedValue(0);
  const drip = useSharedValue(1);
  const lid = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const sealed = useSharedValue(false);
  const holding = useSharedValue(false);
  const auto = useSharedValue(false);
  const started = useSharedValue(0);
  const callbacks = useRef({ onSave, feedback });
  const mounted = useRef(true);
  useLayoutEffect(() => {
    callbacks.current = { onSave, feedback };
  }, [onSave, feedback]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      callbacks.current.feedback('cancel');
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    lid.value = withSpring(1, spring);
    if (!reduced) {
      wiggle.value = withRepeat(withSequence(
        withTiming(1, { duration: 170 }), withTiming(-1, { duration: 260 }),
        withTiming(0.8, { duration: 230 }), withTiming(0, { duration: 160 }),
        withDelay(1350, withTiming(0, { duration: 1 })),
      ), -1);
    }
  }, [ready, wiggle, lid, reduced]);

  function cue(kind: 'pour' | 'snap' | 'pop') {
    if (mounted.current) callbacks.current.feedback(kind);
  }
  function collect() {
    if (mounted.current) callbacks.current.onSave();
  }

  function snap() {
    'worklet';
    stream.value = withTiming(0, { duration: 164, easing: Easing.in(Easing.quad) });
    if (!reduced) {
      drip.value = 0;
      drip.value = withTiming(1, { duration: 275, easing: Easing.linear });
    }
  }

  function finish(success?: boolean) {
    'worklet';
    if (!success || sealed.value) return;
    sealed.value = true;
    holding.value = false;
    snap();
    cancelAnimation(wiggle);
    wiggle.value = withTiming(0, { duration: 100 });
    lid.value = withDelay(70, withTiming(0, { duration: 340, easing: Easing.in(Easing.quad) }, closed => {
      if (!closed) return;
      scheduleOnRN(collect);
    }));
  }

  function pour(automatic: boolean) {
    'worklet';
    // Progress is a game clock for hold-and-release. Reducing decorative
    // animation must not convert the first instant of a hold into a full jar.
    progress.value = withTiming(1, {
      duration: remainingPour(progress.value, automatic),
      easing: Easing.linear, reduceMotion: ReduceMotion.Never,
    }, finish);
  }
  function begin(instant: boolean) {
    'worklet';
    if (auto.value || sealed.value || holding.value || !ready) return;
    holding.value = !instant;
    auto.value = instant;
    started.value = Date.now();
    drip.value = 1;
    stream.value = withTiming(1, { duration: 130 });
    scheduleOnRN(cue, 'pour');
    pour(instant);
  }
  function lift(cancelled: boolean) {
    'worklet';
    if (!holding.value) return;
    holding.value = false;
    if (sealed.value || auto.value) return;
    if (liftJar(Date.now() - started.value, cancelled) === 'finish') {
      auto.value = true;
      cancelAnimation(progress);
      pour(true);
    } else {
      cancelAnimation(progress);
      snap();
      scheduleOnRN(cue, 'snap');
    }
  }
  const gesture = usePanGesture({
    enabled: ready,
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    onBegin: e => {
      'worklet';
      begin(e.pointerType === PointerType.KEY);
    },
    // A stationary finger can lift without activating a native pan recognizer.
    // Honour the raw lift before the recognizer reports the failed pan.
    onTouchesUp: () => {
      'worklet';
      lift(false);
    },
    onTouchesCancel: () => {
      'worklet';
      lift(true);
    },
    onFinalize: e => {
      'worklet';
      lift(e.canceled);
    },
  });
  const activate = () => scheduleOnUI(begin, true);
  return { progress, stream, drip, lid, wiggle, sealed, activate, gesture, reduced, cue };
}
type PourMotion = ReturnType<typeof usePour>;

function Chunk({ motion, length, width, i, recipe, texture }: {
  motion: PourMotion; length: number; width: number; i: number; recipe: Recipe; texture: Texture;
}) {
  const { progress, stream, reduced } = motion;
  const chunky = texture === 'chunky';
  const art = useAnimatedStyle(() => {
    const t = (progress.value * (chunky ? 2.45 : 2.1) + i / 3) % 1;
    const easing = t * t;
    return {
      opacity: reduced ? 0 : Math.min(stream.value, t * 6, (1 - t) * 6),
      transform: [
        { translateX: (i % 2 ? 0.15 : -0.15) * width * stream.value },
        { translateY: length * easing * stream.value },
        { rotate: (chunky ? t * 220 : 0) + 'deg' },
        { scale: stream.value * (0.72 + t * 0.27) },
      ],
    };
  });
  if (!chunky) {
    return <Animated.View style={[s.layer, {
      width: width * 0.145, height: width * 0.79, borderRadius: 15, backgroundColor: '#fffadbce',
    }, art]} />;
  }
  const color = skin[recipe.ids[i % recipe.ids.length]];
  const chunk = wrap(`
    <path d="M11 48Q18 14 56 11C90 7 97 53 80 74Q58 98 25 83Q4 73 11 48Z" fill="${color}" stroke="${ink}" stroke-width="7"/>
    <path d="M20 66Q57 80 83 43Q84 82 50 83Q32 84 20 66Z" fill="#631537" opacity=".24"/>
    <path d="M24 47Q27 32 43 28M55 26L56 26" stroke="#fff5bf" stroke-width="9" fill="none"/>
  `, '0 0 100 100');
  return <Animated.View style={[s.layer, art]}><Sprite width={width * 0.83} xml={chunk} /></Animated.View>;
}

function Drop({ motion, length, width, i, color }: {
  motion: PourMotion; length: number; width: number; i: number; color: string;
}) {
  const { progress, stream, drip } = motion;
  const tail = i === 0;
  const size = width * (tail ? 0.64 : i === 1 ? 0.42 : 0.35);
  const fling = useAnimatedStyle(() => {
    const t = tail ? drip.value : (progress.value * 3 + i * 0.29) % 1;
    const side = i % 2 ? -1 : 1;
    const lift = Math.sin(Math.PI * t);
    return {
      opacity: Math.min(1, lift * 4) * (tail ? Math.max(0, Math.min(1, (t - 0.31) * 7)) : stream.value ** 3),
      transform: [
        { translateX: tail ? 0 : side * (0.18 + t * 1.12) * width },
        { translateY: tail ? length * (0.24 + 0.68 * t * t) : length - width * (0.72 + lift * (0.88 + i * 0.19)) },
        { rotate: (tail ? 0 : side * (-23 + t * 110)) + 'deg' },
        { scaleY: tail ? 1.06 + lift * 0.63 : 1 },
      ],
    };
  });
  const drop = wrap(`
    <path d="M50 7C65 23 84 50 84 66A34 29 0 1 1 16 66C16 46 35 23 50 7Z" fill="${color}" stroke="${ink}" stroke-width="9"/>
    <path d="M33 61Q35 50 44 42" fill="none" stroke="#fffada" stroke-width="11"/>
  `, '0 0 100 100');
  return <Animated.View style={[s.layer, fling]}><Sprite width={size} xml={drop} /></Animated.View>;
}

function Stream({ motion, length, width, recipe, texture }: {
  motion: PourMotion; length: number; width: number; recipe: Recipe; texture: Texture;
}) {
  const { progress, stream, reduced, cue } = motion;
  const chunky = texture === 'chunky';
  useAnimatedReaction(
    () => Math.floor(progress.value * 3.35),
    (next, last) => {
      if (last !== null && next > last && chunky) scheduleOnRN(cue, 'pop');
    },
  );
  const flow = useAnimatedStyle(() => {
    const t = stream.value;
    const swell = reduced ? 0 : Math.sin(progress.value * 46);
    return {
      opacity: Math.min(1, t * 3),
      transform: [
        { translateY: (t - 1) * length / 2 },
        { scaleY: t }, { scaleX: 0.24 + t * 0.77 + swell * 0.09 },
        { rotate: (swell * 1.15) + 'deg' },
      ],
    };
  });
  const ribbon = wrap(`
    <path d="M5 15C6 -1 94 -1 95 15C75 49 76 78 78 118Q85 170 80 215C75 274 98 281 95 291C89 303 16 299 5 291Q2 280 15 244Q25 184 18 139Q9 70 5 15Z" fill="${recipe.color}" stroke="${ink}" stroke-width="5"/>
    <path d="M69 19Q56 75 66 124Q72 171 68 210Q63 259 76 284" stroke="#581b47" opacity=".26" stroke-width="12" fill="none"/>
    <path d="M25 19Q36 42 34 76M32 91V101M35 180Q39 216 32 244" stroke="#fff1d6" opacity=".75" stroke-width="10" fill="none"/>
  `, '0 0 100 300', 'preserveAspectRatio="none"');
  return (
    <View pointerEvents="none" style={{ alignItems: 'center', width, height: length }}>
      <Animated.View style={[s.layer, flow]}>
        <Sprite xml={ribbon} width={width} height={length} />
      </Animated.View>
      {[0, 1, 2].map(i => (
        <Chunk key={i} i={i} width={width} length={length * 0.9} recipe={recipe} texture={texture} motion={motion} />
      ))}
      {!reduced && [0, 1, 2].map(i => (
        <Drop key={i} i={i} width={width} length={length} color={recipe.color} motion={motion} />
      ))}
    </View>
  );
}

function Glass({ size, recipe, texture, motion, ready }: {
  size: number; recipe: Recipe; texture: Texture; motion: PourMotion; ready: boolean;
}) {
  const { progress, wiggle, stream, lid, gesture, activate } = motion;
  const shake = useAnimatedStyle(() => {
    const impulse = wiggle.value * (1 - stream.value);
    return {
      transform: [
        { translateY: -Math.abs(impulse) * 0.04 * size },
        { rotate: impulse * 5 + 'deg' },
      ],
    };
  });
  const lidPose = useAnimatedStyle(() => {
    const t = lid.value;
    return {
      transform: [
        { translateX: -size * 0.75 * t },
        { translateY: size * (0.62 * t - 0.6 * Math.sin(t * Math.PI)) },
        { rotate: -t * 15 + 'deg' }, { scale: 1 - t * 0.35 },
      ],
    };
  });
  const fill = useAnimatedStyle(() => ({
    transform: [
      { translateY: size * 0.42 * (1 - progress.value) },
      { scaleY: Math.max(0.001, progress.value) },
    ],
    opacity: Math.min(1, progress.value * 8),
  }));
  const glints = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - stream.value * 3 - progress.value * 0.92),
  }));
  const label = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.min(1, progress.value * 7) }],
    opacity: Math.min(1, progress.value * 8),
  }));
  return (
    <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
      <View style={{ width: size, height: size }} accessible accessibilityRole="button"
        accessibilityLabel={ready ? 'Pour jam' : 'Empty jar'}
        accessibilityState={{ disabled: !ready }} aria-disabled={!ready}
        accessibilityHint="Tap for a full jar or hold and lift to pause"
        focusable={ready} onAccessibilityTap={activate}
        accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={activate}>
        <Shadow width={size * 0.94} />
        <Animated.View pointerEvents="none" style={[s.glass, shake]}>
          <Sprite xml={openGlass} width={size} />
          <Animated.View style={[s.layer, fill]}>
            <Sprite xml={jamArt(recipe, texture)} width={size} />
          </Animated.View>
          <View style={s.layer}>
            <Sprite xml={gleam} width={size} />
          </View>
          <Animated.View style={[s.layer, label]}>
            <Sprite xml={labelArt(recipe)} width={size} />
          </Animated.View>
          {ready && <Animated.View style={[StyleSheet.absoluteFill, glints]}>
            <Glint size={size * 0.2} style={{ top: size * 0.19, left: -size * 0.11 }} />
            <Glint size={size * 0.14} delay={440} style={{ top: size * 0.09, right: -size * 0.01 }} />
          </Animated.View>}
        </Animated.View>
        <Animated.View pointerEvents="none" style={[s.layer, lidPose]}>
          <Sprite xml={lidArt(ready ? recipe.color : '#ecb889')} width={size} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

export function MashStation({ game, layout, height, dispatch, feedback, entry }: Omit<ScreenProps, 'game'> & {
  game: MashGame; height: number; entry?: MashEntry;
}) {
  const { w } = layout;
  const { recipe, texture, initialId } = game;
  const { size, top, jar, jarTop, lip, mouth } = mashLayout(w, height);
  const ready = canPour(game);
  const pour = usePour(ready, feedback, () => {
    feedback('lid');
    dispatch({ type: 'collect' });
  });
  const { progress, stream } = pour;
  // Match the location and foreshortening of the side-view bowl on the first
  // frame. The bowl remains opaque as the player looks down into it.
  const { bowl } = standLayout(w, layout.stand);
  const fromY = bowl.rimY - top - size * 0.5;
  const fromScale = bowl.width / size;
  const zoom = useSharedValue(pour.reduced ? 1 : 0);
  useEffect(() => {
    zoom.value = withSpring(1, { mass: 0.77, stiffness: 225, damping: 19 });
  }, [zoom]);
  const camera = useAnimatedStyle(() => ({
    transform: [
      { translateY: fromY * (1 - zoom.value) },
      { scaleX: fromScale + (1 - fromScale) * zoom.value },
      { scaleY: fromScale * 0.48 + (1 - fromScale * 0.48) * zoom.value },
    ],
  }));
  const squeeze = useAnimatedStyle(() => ({
    transform: [
      { translateY: size * (0.025 * stream.value + 0.018 * progress.value) },
      { scaleY: 1 - 0.11 * stream.value },
    ],
  }));
  const width = size * 0.105;
  return (
    <View style={{ width: w, height, alignItems: 'center' }}>
      <Animated.View style={[s.layer, { top }, camera]}>
        <Animated.View style={squeeze}>
          <MashBowl size={size} recipe={recipe} initialId={initialId} entry={entry} order={game.selected} pourProgress={progress}
            onFeedback={feedback} onBurst={id => dispatch({ type: 'burst', id })}
            onSilky={() => dispatch({ type: 'silky' })} />
        </Animated.View>
      </Animated.View>
      <View style={{ position: 'absolute', top: jarTop, right: -jar * 0.04 }}>
        <Toast watchBowl size={Math.min(w * 0.318, jar)} recipe={game.face}
          crowned={game.save.recent.length === recipes.length} onPress={() => feedback('boing', 0)}
          onShuffle={next => dispatch({ type: 'shuffle', key: next.key })} />
      </View>
      <View style={{ position: 'absolute', top: lip }} pointerEvents="none">
        <Stream motion={pour} width={width} length={mouth - lip + jar * 0.16} recipe={recipe} texture={texture} />
      </View>
      <View style={{ position: 'absolute', top: jarTop }}>
        <Glass size={jar} recipe={recipe} texture={texture} ready={ready} motion={pour} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  layer: { position: 'absolute', top: 0 },
  glass: { width: '100%', height: '100%' },
});
