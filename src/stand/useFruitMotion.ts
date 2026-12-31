import { useEffect, useRef } from 'react';
import {
  PointerType, usePanGesture, useSimultaneousGestures, useTapGesture, type PanGestureActiveEvent,
} from 'react-native-gesture-handler';
import { Easing, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { bumpedFruit, canCatch, carriedFruit, dragDistance, inBowl, type Layout, type Pickup } from './layout';
import { bounce, invite, released, snap, type StandEffect, type StandMotion } from './motion';

export type FruitProps = {
  id: number;
  selected: number[];
  hinted: boolean;
  guide: boolean;
  layout: Layout;
  motion: StandMotion;
  onFruit: (id: number) => void;
  onEffect?: StandEffect;
};

export function useFruitMotion({ layout, id, selected, onFruit, onEffect, motion }: FruitProps) {
  const { slots, bowl } = layout;
  const slot = slots[id];
  const { size } = slot;
  const index = selected.indexOf(id);
  const picked = index !== -1;
  const full = selected.length === 3;
  const goal = picked ? inBowl(bowl, index, selected.length) : slot;
  const { reduced, idle, drag, kick, bumped, impact, hover } = motion;

  // Keep the touch surface on the shelf. Only the illustration flies away.
  const origin = { left: slot.x - size / 2, top: slot.y - size / 2, width: size, height: size };
  const x = useSharedValue(goal.x);
  const y = useSharedValue(goal.y);
  const scale = useSharedValue(goal.size / size);
  const tilt = useSharedValue(goal.tilt);
  const press = useSharedValue(0);
  const flight = useSharedValue(1);
  const lift = useSharedValue(0);
  const shimmer = useSharedValue(1);
  const dropDepth = useSharedValue(-1);
  const overLip = useSharedValue(false);
  const wasPicked = useRef<boolean | null>(null);

  useEffect(() => {
    const previous = wasPicked.current;
    wasPicked.current = picked;
    if (previous === null) return;
    if (previous === picked) {
      // Redistribute previous fruit as their neighbours arrive or leave.
      x.value = withSpring(goal.x, snap);
      y.value = withSpring(goal.y, snap);
      scale.value = withSpring(goal.size / size, snap);
      tilt.value = withSpring(goal.tilt, snap);
      return;
    }
    const depth = dropDepth.value;
    const fromDrag = depth >= 0;
    overLip.value = fromDrag;
    dropDepth.value = -1;
    const duration = fromDrag ? 185 + Math.min(80, depth) : picked ? 355 : 320;
    const timing = { duration, easing: Easing.out(Easing.quad) };
    x.value = withTiming(goal.x, timing);
    y.value = withTiming(goal.y, picked && !fromDrag ? { duration, easing: Easing.in(Easing.quad) } : timing);
    scale.value = withTiming(goal.size / size, timing);
    tilt.value = withTiming(goal.tilt, timing);
    // A release low on the bowl hops up in front of the lip before falling in.
    lift.value = fromDrag ? size * 0.24 + depth * 0.35 : size * (picked ? 0.53 : 0.42);
    shimmer.value = 1;
    flight.value = 0;
    flight.value = withTiming(1, { duration, easing: Easing.linear }, ended => {
      'worklet';
      if (!ended) return;
      if (!reduced) {
        bounce(press);
        shimmer.value = 0;
        shimmer.value = withTiming(1, { duration: 425, easing: Easing.out(Easing.quad) });
      }
      if (picked) {
        if (!reduced) bounce(impact);
        if (onEffect) scheduleOnRN(onEffect, 'land', id);
      }
    });
  }, [goal.x, goal.y, goal.tilt, goal.size, size, picked]);

  const over = useSharedValue(false);
  const lastBump = useSharedValue({ id: -1, when: 0, direction: 0 });
  const grip = useSharedValue<Pickup | null>(null);
  const tapOrigin = useSharedValue<Pickup | null>(null);

  function select() {
    if (drag.value.id !== -1) return;
    if (full && !picked) {
      if (!reduced) {
        bounce(impact);
        bounce(press);
      }
      onEffect?.('full', id);
      return;
    }
    onFruit(id);
  }

  function move(event: PanGestureActiveEvent) {
    'worklet';
    if (!grip.value || picked || (drag.value.id !== -1 && drag.value.id !== id)) return;
    const point = carriedFruit(slot, grip.value, event);
    if (drag.value.id !== id) {
      if (point.distance < dragDistance) return;
      tapOrigin.value = null;
      press.value = 0;
      flight.value = 1;
      dropDepth.value = -1;
      scale.value = withSpring(reduced ? 1 : 1.12, snap);
      if (onEffect) scheduleOnRN(onEffect, 'grab', id);
    }
    x.value = point.x;
    y.value = point.y;
    drag.value = { id, x: point.x, y: point.y };
    const speed = Number.isFinite(event.velocityX) ? event.velocityX : 0;
    if (!reduced) tilt.value += (-4 + Math.max(-1, Math.min(1, speed / 1200)) * 17 - tilt.value) * 0.36;
    const inside = !full && canCatch(bowl, point);
    if (over.value !== inside) {
      over.value = inside;
      hover.value = withTiming(inside ? 1 : 0, { duration: 105 });
    }
    const other = bumpedFruit(slots, selected, id, point.x, point.y);
    const last = lastBump.value;
    const now = Date.now();
    const direction = Math.sign(speed);
    const reversed = Math.abs(speed) > 220 && direction * last.direction < 0;
    if (other !== -1 && now - last.when > 155 && (other !== last.id || reversed)) {
      lastBump.value = { id: other, when: now, direction };
      if (!reduced) {
        bumped.value = other;
        bounce(kick, slots[other].x > point.x ? 1 : -1);
      }
      if (onEffect) scheduleOnRN(onEffect, 'bonk', other);
    } else if (other === -1 && last.id !== -1) {
      lastBump.value = { ...last, id: -1 };
    }
  }

  function release(finger?: { absoluteX: number; absoluteY: number }) {
    'worklet';
    const down = grip.value;
    if (!down) return;
    grip.value = null;
    const point = finger && carriedFruit(slot, down, finger);
    const held = drag.value.id === id;
    if (!held) {
      if (!point || drag.value.id !== -1) return;
      if (point.distance < dragDistance) return;
      // A very fast swipe can arrive as down → up without a MOVE frame.
      if (picked || !canCatch(bowl, point)) return;
    }
    drag.value = released;
    over.value = false;
    hover.value = withTiming(0, { duration: 120 });
    const nearBowl = point && canCatch(bowl, point);
    const accepted = nearBowl && !full;
    if (accepted) {
      x.value = point.x;
      y.value = point.y;
    }
    dropDepth.value = accepted ? Math.max(0, y.value - bowl.rimY) : -1;

    // Let the selection effect take over on a hit. The return also covers
    // simultaneous releases racing for the last place.
    const wait = accepted ? 200 : 0;
    x.value = withDelay(wait, withSpring(slot.x, snap));
    y.value = withDelay(wait, withSpring(slot.y, { ...snap, damping: 24 }, finished => {
      if (finished) dropDepth.value = -1;
    }));
    tilt.value = withDelay(wait, withSpring(slot.tilt, snap));
    scale.value = withDelay(wait, withSpring(1, snap));
    if (accepted) {
      scheduleOnRN(onFruit, id);
    } else if (full && nearBowl) {
      if (!reduced) bounce(impact);
      if (onEffect) scheduleOnRN(onEffect, 'full', id);
    }
  }

  // UIKit can fail a motionless pan before its touch-up callback. Give taps
  // their own recognizer on the same stationary target. Only a tap selects
  // in place, and only a drag can drop a fruit into the bowl.
  const tap = useTapGesture({
    maxDistance: dragDistance,
    maxDuration: 5000,
    onTouchesDown: event => {
      'worklet';
      tapOrigin.value = drag.value.id === -1 && event.numberOfTouches === 1
        ? event.changedTouches[0] : null;
    },
    onTouchesUp: event => {
      'worklet';
      // A fast swipe can cross the entire screen with no MOVE event.
      const down = tapOrigin.value;
      const up = event.changedTouches[0];
      if (!down || !up || Math.hypot(up.absoluteX - down.absoluteX, up.absoluteY - down.absoluteY) >= dragDistance) {
        tapOrigin.value = null;
      }
    },
    onActivate: event => {
      'worklet';
      if (event.pointerType !== PointerType.KEY && tapOrigin.value && drag.value.id === -1) scheduleOnRN(select);
    },
    onFinalize: () => { 'worklet'; tapOrigin.value = null; },
  });
  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    activeCursor: 'grabbing',
    onBegin: event => {
      'worklet';
      if (drag.value.id !== -1 || event.numberOfPointers > 1) return;
      // On web the accessible button sends a click for Enter and Space.
      if (event.pointerType === PointerType.KEY) return;
      const { x, y, absoluteX, absoluteY } = event;
      grip.value = { x, y, absoluteX, absoluteY };
      idle.value = 0;
      if (!reduced) press.value = withTiming(0.9, { duration: 62 });
    },
    onActivate: move,
    onUpdate: move,
    // Read UP directly to keep the true release point on fast drags.
    onTouchesUp: event => {
      'worklet';
      release(event.changedTouches[0]);
    },
    onTouchesCancel: () => { 'worklet'; release(); },
    onFinalize: event => {
      'worklet';
      release(event.canceled ? undefined : event);
      invite(idle, reduced);
      press.value = withSpring(0, snap);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);

  return {
    origin, slot, goal, picked, full, gesture, select,
    x, y, scale, tilt, press, flight, lift, shimmer, dropDepth, overLip,
  };
}
