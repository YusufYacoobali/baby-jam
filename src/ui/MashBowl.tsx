import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import { useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import type { Recipe } from '../game/game';
import { BowlSurface, separatePlate } from '../mash/BowlSurface';
import type { MashEntry } from '../mash/StartPad';
import { draw } from '../mash/draw';
import {
  SIDE, activate, localPoint, newMash, press, release, remainingScale, rub, tick, type MashEvent, type MashSound, type MashState,
} from '../mash/physics';
import { loadSprites } from '../mash/sprites';

const web = Platform.OS === 'web';

type Props = {
  size: number;
  recipe: Recipe;
  order?: number[];
  initialId?: number;
  entry?: MashEntry;
  disabled?: boolean;
  pourProgress?: SharedValue<number>;
  onTouch?: () => void;
  onBurst: (id: number) => void;
  onSilky: () => void;
  onFeedback: (kind: MashSound, id: number) => void;
};

export function MashBowl(props: Props) {
  return <Bowl key={props.recipe.key} {...props} />;
}

function update(state: MashState, entry: MashEntry | undefined, scale: number) {
  'worklet';
  tick(state, performance.now(), state.entry ? entry?.stroke.value : undefined, scale);
}

function Bowl(props: Props) {
  const { size, recipe, initialId, entry, disabled, pourProgress, onTouch } = props;
  const { ids, color } = recipe;
  const reduced = useReducedMotion();
  const scale = size / SIDE;
  const art = useMemo(() => loadSprites(ids), [ids]);
  const [crushed, setCrushed] = useState(0);
  const [silky, setSilky] = useState(false);
  const initial = () => newMash(ids, reduced, initialId, props.order, entry?.token);
  const bowl = useSharedValue(initial);
  // The fruit appear with the dish, even before the first animation tick.
  // Replaying the deterministic setup avoids reading shared state in render.
  const frame = useSharedValue(() => draw(initial(), art, color, 0, !separatePlate));
  const drawnAt = useSharedValue(-1);
  const drawnPour = useSharedValue(-1);
  const callbacks = useRef(props);
  const mounted = useRef(true);
  useLayoutEffect(() => { callbacks.current = props; });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Native wrappers release the final picture on their owning thread.
      // Web CanvasKit needs an explicit release after the last render.
      if (web) queueMicrotask(() => {
        if (!mounted.current) frame.value.dispose();
      });
    };
  }, [frame]);

  const emit = useCallback((events: MashEvent[]) => {
    if (!mounted.current) return;
    const { onBurst, onSilky, onFeedback } = callbacks.current;
    for (const { kind, id } of events) {
      if (kind === 'silky') {
        setSilky(true);
        onSilky();
      } else {
        onFeedback(kind, id);
        if (kind === 'burst') {
          setCrushed(n => n + 1);
          onBurst(id);
        }
      }
    }
  }, []);

  // Gestures and drawing use the same UI-runtime copy of the simulation.
  // React does not need to reconcile the particles or track finger movement.
  useFrameCallback(useCallback(() => {
    'worklet';
    const state = bowl.value;
    const pour = pourProgress?.value ?? 0;
    if (disabled || pour >= 1) release(state);
    update(state, entry, scale);
    if (state.events.length) {
      const events = state.events;
      state.events = [];
      scheduleOnRN(emit, events);
    }

    if (pour === drawnPour.value) {
      if (pour >= 1) return;
      const quiet = !state.down && state.time - state.touched > 1;
      if (quiet && state.time - drawnAt.value < (reduced ? 0.09 : 0.031)) return;
      if (quiet && reduced && drawnAt.value - state.touched > 3 &&
        (state.smoothAt < 0 || (state.bubbles.length === 7 && state.bubbles[6].born <= drawnAt.value))) return;
    }
    // A native Canvas commit can still be reading the old picture on the
    // JS thread. Let Skia release it when both runtimes drop their references.
    // CanvasKit's listener draws synchronously, so its WASM handle can go now.
    const previous = web ? frame.value : undefined;
    frame.value = draw(state, art, color, pour, !separatePlate);
    previous?.dispose();
    drawnAt.value = state.time;
    drawnPour.value = pour;
  }, [art, bowl, color, disabled, drawnAt, drawnPour, emit, entry, frame, pourProgress, reduced, scale]));

  const mash = usePanGesture({
    enabled: !disabled,
    minDistance: 0,
    maxPointers: 1,
    onBegin: event => {
      'worklet';
      const pour = pourProgress?.value ?? 0;
      const point = localPoint(event.x / scale, event.y / scale, pour);
      if (!point) return;
      update(bowl.value, entry, scale);
      if (bowl.value.entry) release(bowl.value);
      // Gesture Handler maps Enter and Space to the centre of the view.
      // Give these presses the next accessible target instead.
      if (event.pointerType === PointerType.KEY) activate(bowl.value);
      else press(bowl.value, point.x, point.y, scale * remainingScale(pour));
      if (onTouch) scheduleOnRN(onTouch);
    },
    onUpdate: event => {
      'worklet';
      const point = localPoint(event.x / scale, event.y / scale, pourProgress?.value);
      if (!point) return;
      update(bowl.value, entry, scale);
      rub(bowl.value, point.x, point.y);
    },
    onTouchesUp: () => {
      'worklet';
      // iOS can finish a perfectly still touch without activating its pan
      // recognizer. Count the last interval on the actual lift in that case.
      if (bowl.value.down) {
        update(bowl.value, entry, scale);
        release(bowl.value);
      }
    },
    onFinalize: event => {
      'worklet';
      if (!event.canceled && bowl.value.down) update(bowl.value, entry, scale);
      release(bowl.value);
    },
  });
  const accessiblePress = () => {
    if (disabled) return;
    onTouch?.();
    scheduleOnUI(() => {
      'worklet';
      update(bowl.value, entry, scale);
      if (bowl.value.entry) release(bowl.value);
      if ((pourProgress?.value ?? 0) < 1) activate(bowl.value);
    });
  };
  return (
    <GestureDetector gesture={mash}>
      <View accessible accessibilityRole="button" focusable={!disabled} accessibilityState={{ disabled }}
        accessibilityLabel={silky ? 'Pop bubbles' : crushed === ids.length ? 'Pop jam pieces' : 'Squish the fruit'}
        accessibilityValue={{ min: 0, max: ids.length, now: crushed }}
        accessibilityHint={crushed === ids.length ? 'Tap the jar to pour or keep stirring' : 'Tap, rub, or hold each fruit'}
        onAccessibilityTap={accessiblePress}
        accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={accessiblePress}
        style={{ width: size, height: size }}>
        <BowlSurface frame={frame} scale={scale} plate={art.bowl} />
      </View>
    </GestureDetector>
  );
}
