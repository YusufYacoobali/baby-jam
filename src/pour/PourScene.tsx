import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import type { Recipe, Texture } from '../game/game';
import {
  advancePour, focusPour, lidPose, liftPour, movePour, newPour, pourDuration, pourLayout,
  setFlow, touchPour, type Gravity,
} from '../game/pour';
import type { Feedback } from '../game/useFeedback';
import { contact, napkin } from '../stand/art';
import { Sprite } from '../ui/Art';
import { lidArt } from '../ui/jarArt';
import { drawPour } from './draw';
import { glassSprites } from './glass';
import { PourCue } from './PourCue';
import { PourSurface } from './PourSurface';
import { TiltInput, useTiltPermission } from './TiltInput';

const web = Platform.OS === 'web';
type Props = {
  width: number; height: number; header: number; recipe: Recipe; texture: Texture;
  feedback: Feedback; sound: boolean; onCollect: () => void;
};
type Effect = 'pour' | 'snap' | 'cancel' | 'full' | 'lid' | 'collect';
type Cue = 'touch' | 'lift' | 'paused';

export function PourScene({ width, height, header, recipe, texture, feedback, sound, onCollect }: Props) {
  const reduced = useReducedMotion();
  const layout = useMemo(() => pourLayout(width, height), [width, height]);
  const { jar, jarTop, centerX, lip } = layout;
  const art = useMemo(() => ({
    recipe, texture, reduced, glass: glassSprites(),
  }), [recipe, texture, reduced]);
  const clock = useSharedValue(newPour);
  const frame = useSharedValue(() => drawPour(newPour(), art, layout, header));
  const lastFrame = useSharedValue(-1);
  const lidClock = useSharedValue(0);
  const sample = useSharedValue<Gravity>({ x: 0, y: 0, z: 0, sequence: 0 });
  const [running, setRunning] = useState(false);
  const [active, setActive] = useState(true);
  const [cue, setCue] = useState<Cue>('touch');
  const previousCue = useSharedValue<Cue>('touch');
  const ask = useTiltPermission();
  const [sealing, setSealing] = useState(false);
  const previousSound = useRef(sound);
  const callbacks = useRef({ feedback, onCollect });
  const mounted = useRef(true);
  useLayoutEffect(() => { callbacks.current = { feedback, onCollect }; });
  const emit = useCallback((effect: Effect) => {
    if (!mounted.current) return;
    if (effect === 'collect') {
      callbacks.current.onCollect();
      return;
    }
    if (effect === 'full') {
      setSealing(true);
      callbacks.current.feedback('cancel');
      return;
    }
    if (effect === 'pour') setRunning(true);
    if (effect === 'snap' || effect === 'cancel') setRunning(false);
    callbacks.current.feedback(effect);
  }, []);

  useEffect(() => {
    mounted.current = true;
    function focus(active: boolean) {
      setActive(active);
      scheduleOnUI(() => {
        'worklet';
        lastFrame.value = -1;
        clock.value.sequence = sample.value.sequence;
        if (focusPour(clock.value, active)) scheduleOnRN(emit, 'cancel');
      });
    }
    const subscription = AppState.addEventListener('change', status => focus(status === 'active'));
    const blur = Platform.OS === 'android' && AppState.addEventListener('blur', () => focus(false));
    const resume = Platform.OS === 'android' && AppState.addEventListener('focus', () => {
      if (AppState.currentState === 'active') focus(true);
    });
    const visibility = () => focus(!document.hidden);
    if (web) document.addEventListener('visibilitychange', visibility);
    if ((web && document.hidden) || (AppState.currentState && AppState.currentState !== 'active')) {
      focus(false);
    }
    return () => {
      mounted.current = false;
      subscription.remove();
      if (blur) blur.remove();
      if (resume) resume.remove();
      if (web) document.removeEventListener('visibilitychange', visibility);
      callbacks.current.feedback('cancel');
      if (web) queueMicrotask(() => {
        if (!mounted.current) frame.value.dispose();
      });
    };
  }, [clock, emit, frame, lastFrame, sample]);

  useEffect(() => {
    if (sound && !previousSound.current && running && !sealing) emit('pour');
    previousSound.current = sound;
  }, [emit, running, sealing, sound]);

  const drawn = useSharedValue(-1);
  const size = width + ':' + height + ':' + header;
  const drawnSize = useSharedValue(size);
  useFrameCallback(useCallback(({ timestamp }: { timestamp: number }) => {
    'worklet';
    const state = clock.value;
    // A resumed UI thread can receive one very long frame before AppState.
    // Never credit an entire interruption to a stationary sensor or finger.
    const delta = lastFrame.value < 0 ? 0 : Math.min(400, timestamp - lastFrame.value);
    lastFrame.value = timestamp;
    if (!state.active || state.saved) return;
    const before = state.elapsed;
    const wasRunning = state.running;
    const event = advancePour(state, delta, sample.value);
    const nextCue = state.lastReading < 0 ? 'touch' : state.blocked ? 'paused' : 'lift';
    if (nextCue !== previousCue.value) {
      previousCue.value = nextCue;
      scheduleOnRN(setCue, nextCue);
    }
    if (before < pourDuration && state.elapsed >= pourDuration) scheduleOnRN(emit, 'full');
    else if (wasRunning !== state.running) scheduleOnRN(emit, state.running ? 'pour' : 'cancel');
    if (event) scheduleOnRN(emit, event);
    if (state.elapsed >= pourDuration) {
      lidClock.value = state.elapsed;
    }
    const resting = !state.running && state.elapsed < pourDuration && state.time - state.change > 850;
    // A paused jar still needs its first frame at the new size after resize.
    if (drawnSize.value === size) {
      if (resting && drawn.value >= state.change + 800) return;
      if (state.time - drawn.value < (reduced ? 40 : 15) && !event) return;
    } else drawnSize.value = size;
    const old = web ? frame.value : undefined;
    frame.value = drawPour(state, art, layout, header);
    old?.dispose();
    drawn.value = state.time;
  }, [art, clock, drawn, drawnSize, emit, frame, header, lastFrame, layout, lidClock, previousCue, reduced, sample, size]));

  function toggle() {
    'worklet';
    const state = clock.value;
    const play = !state.running;
    if (setFlow(state, play)) scheduleOnRN(emit, play ? 'pour' : 'snap');
  }
  function lift(cancelled: boolean) {
    'worklet';
    if (liftPour(clock.value, cancelled)) scheduleOnRN(emit, 'snap');
  }
  // Keep the centre of the accessibility target over the glass even on
  // unusually tall windows, while leaving the falling ribbon touchable.
  const top = Math.max(lip * 0.88, 2 * (jarTop + jar * 0.15) - height);
  const unit = 200 / jar;
  const gesture = usePanGesture({
    minDistance: 0, maxPointers: 1, shouldCancelWhenOutside: false,
    onBegin: event => {
      'worklet';
      if (event.pointerType === PointerType.KEY) {
        toggle();
        return;
      }
      const state = clock.value;
      if (state.down || !state.active || state.elapsed >= pourDuration) return;
      const x = (event.x - centerX) * unit + 100;
      const y = (event.y + top - jarTop) * unit;
      if (touchPour(state, x, y)) scheduleOnRN(emit, 'pour');
    },
    onUpdate: event => {
      'worklet';
      movePour(clock.value, (event.x - centerX) * unit + 100, (event.y + top - jarTop) * unit);
    },
    onTouchesUp: () => { 'worklet'; lift(false); },
    onTouchesCancel: () => { 'worklet'; lift(true); },
    onFinalize: event => { 'worklet'; lift(event.canceled); },
  });
  const accessible = () => scheduleOnUI(toggle);
  const lid = useAnimatedStyle(() => {
    const pose = lidPose(lidClock.value, reduced);
    return {
      opacity: pose.opacity,
      transform: [
        { translateX: jar * pose.x }, { translateY: jar * pose.y },
        { rotate: pose.degrees + 'deg' }, { scaleX: 1 + pose.squash }, { scaleY: 1 - pose.squash },
      ],
    };
  });

  const enter = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    enter.value = withSpring(1, { mass: 0.72, stiffness: 194, damping: 18 });
  }, [enter]);
  const arrival = useAnimatedStyle(() => ({
    opacity: Math.min(1, 0.35 + enter.value * 1.8),
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {active && !sealing && <TiltInput sample={sample} />}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, arrival]}>
        <View style={{ position: 'absolute', left: centerX - jar * 0.558, top: header + jarTop + jar * 0.789,
          transform: [{ rotate: '-3deg' }] }}>
          <Sprite xml={napkin} width={jar * 1.116} height={jar * 0.292} />
        </View>
        <View style={{ position: 'absolute', left: centerX - jar * 0.47, top: header + jarTop + jar * 0.875 }}>
          <Sprite xml={contact} width={jar * 0.94} height={jar * 0.133} />
        </View>
        <View style={StyleSheet.absoluteFill}>
          <PourSurface frame={frame} width={width} height={height + header} />
        </View>
        <Animated.View style={[{ position: 'absolute', left: centerX - jar / 2, top: header + jarTop }, lid]}>
          <Sprite xml={lidArt(recipe.color)} width={jar} />
        </Animated.View>
      </Animated.View>
      {!sealing && <GestureDetector gesture={gesture} touchAction="none" userSelect="none">
        <View accessible focusable accessibilityRole="button"
          accessibilityLabel={running ? 'Pause pouring' : 'Resume pouring'}
          accessibilityHint={cue === 'touch' ? 'Tap the glass to pause or resume. Drag the jam to make it sway.'
            : cue === 'paused' ? 'Tap the jar to resume, or lay the phone flat and raise it again.'
            : 'Raise the phone to pour. Lay it flat to pause. Tilt left or right to steer. Or tap the jar.'}
          onAccessibilityTap={accessible} accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={accessible} style={{ position: 'absolute', top: header + top, width, bottom: 0 }} />
      </GestureDetector>}
      {!running && !sealing && <PourCue layout={layout} header={header} mode={cue}
        color={recipe.color} ask={cue === 'touch' ? ask : undefined} />}
    </View>
  );
}
