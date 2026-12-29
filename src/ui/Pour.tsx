import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useReducedMotion,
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
import { Arrival, Glint, Shadow } from './Motion';
import type { ScreenProps } from './Rack';
import { mashLayout } from './layout';

type MashGame = Extract<Game, { screen: 'mash' }>;
const spring = { stiffness: 300, damping: 16, mass: 0.8 };

function usePour(ready: boolean, feedback: Feedback, onSave: () => void) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const stream = useSharedValue(0);
  const lid = useSharedValue(0);
  const wiggle = useSharedValue(0);
  const sealed = useSharedValue(false);
  const holding = useSharedValue(false);
  const auto = useSharedValue(false);
  const started = useSharedValue(0);
  const callbacks = useRef({ onSave, feedback });
  callbacks.current = { onSave, feedback };
  const mounted = useRef(true);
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

  function cue(kind: 'pour' | 'snap') {
    if (mounted.current) callbacks.current.feedback(kind);
  }
  function collect() {
    if (mounted.current) callbacks.current.onSave();
  }

  function finish(success?: boolean) {
    'worklet';
    if (!success || sealed.value) return;
    sealed.value = true;
    holding.value = false;
    stream.value = withTiming(0, { duration: 140 });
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
      stream.value = withTiming(0, { duration: 160, easing: Easing.in(Easing.quad) });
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
  return { progress, stream, lid, wiggle, sealed, activate, gesture, reduced };
}
type PourMotion = ReturnType<typeof usePour>;

function Chunk({ motion, length, width, i, recipe, texture }: {
  motion: PourMotion; length: number; width: number; i: number; recipe: Recipe; texture: Texture;
}) {
  const { progress, stream, reduced } = motion;
  const chunky = texture === 'chunky';
  const art = useAnimatedStyle(() => {
    const t = (progress.value * (chunky ? 3.4 : 2.5) + i / 3) % 1;
    const easing = t * t;
    return {
      opacity: reduced ? 0 : Math.min(stream.value, t * 6, (1 - t) * 6),
      transform: [
        { translateX: (i % 2 ? 0.15 : -0.15) * width },
        { translateY: length * easing },
        { rotate: (chunky ? t * 220 : 0) + 'deg' },
        { scale: stream.value * (0.72 + t * 0.27) },
      ],
    };
  });
  const drop = chunky ? {
    width: width * 0.79, height: width * 0.73, borderRadius: width * 0.29,
    backgroundColor: skin[recipe.ids[i % recipe.ids.length]], borderWidth: 2, borderColor: ink,
  } : {
    width: width * 0.19, height: width * 0.9, borderRadius: 15, backgroundColor: '#fffadbce',
  };
  return <Animated.View style={[s.layer, drop, art]} />;
}

function Stream({ motion, length, width, recipe, texture }: {
  motion: PourMotion; length: number; width: number; recipe: Recipe; texture: Texture;
}) {
  const { progress, stream, reduced } = motion;
  const flow = useAnimatedStyle(() => {
    const t = stream.value;
    const swell = reduced ? 0 : Math.sin(progress.value * 46);
    return {
      opacity: Math.min(1, t * 3),
      transform: [
        { translateY: (t - 1) * length / 2 },
        { scaleY: t }, { scaleX: 0.5 + t * 0.51 + swell * 0.09 },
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
  const label = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.min(1, progress.value * 7) }],
    opacity: Math.min(1, progress.value * 8),
  }));
  return (
    <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
      <View style={{ width: size, height: size }} accessible accessibilityRole="button"
        accessibilityLabel={ready ? 'Pour jam' : 'Empty jar'}
        accessibilityState={{ disabled: !ready }} accessibilityHint="Tap for a full jar or hold and lift to pause"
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
          <Animated.View style={[s.layer, lidPose]}>
            <Sprite xml={lidArt(ready ? recipe.color : '#ecb889')} width={size} />
          </Animated.View>
          {ready && <>
            <Glint size={size * 0.2} style={{ top: size * 0.19, left: -size * 0.11 }} />
            <Glint size={size * 0.14} delay={440} style={{ top: size * 0.09, right: -size * 0.01 }} />
          </>}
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
  const squeeze = useAnimatedStyle(() => ({
    transform: [
      { translateY: size * (0.025 * stream.value + 0.018 * progress.value) },
      { scaleY: 1 - 0.11 * stream.value },
    ],
  }));
  const width = size * 0.105;
  return (
    <View style={{ width: w, height, alignItems: 'center' }}>
      <Arrival from={height * 0.36} scale={0.59} style={{ position: 'absolute', top }}>
        <Animated.View style={squeeze}>
          <MashBowl size={size} recipe={recipe} initialId={initialId} entry={entry} order={game.selected} pourProgress={progress}
            onFeedback={feedback} onBurst={id => dispatch({ type: 'burst', id })}
            onSilky={() => dispatch({ type: 'silky' })} />
        </Animated.View>
      </Arrival>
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
