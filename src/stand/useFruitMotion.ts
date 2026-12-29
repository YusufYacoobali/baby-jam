import { useEffect, useRef } from 'react';
import { Platform, type GestureResponderEvent } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { Easing, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { bumpedFruit, canDrop, inBowl, type Layout } from './layout';
import { bounce, invite, released, snap, type StandEffect, type StandMotion } from './motion';
import { acceptsWebClick, type WebClick } from './tap';

const web = Platform.OS === 'web';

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
  const handled = useSharedValue(false);
  const nativeDragEnd = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 12,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    activeCursor: 'grabbing',
    onBegin: () => {
      'worklet';
      idle.value = 0;
      handled.value = false;
      nativeDragEnd.value = 0;
      if (!reduced) press.value = withTiming(0.9, { duration: 62 });
    },
    onActivate: event => {
      'worklet';
      handled.value = true;
      if (picked || drag.value.id !== -1) return;
      press.value = 0;
      flight.value = 1;
      scale.value = withSpring(reduced ? 1 : 1.1, snap);
      x.value = origin.left + event.x;
      y.value = origin.top + event.y - size * 0.21;
      drag.value = { id, x: x.value, y: y.value };
      if (onEffect) scheduleOnRN(onEffect, 'lift', id);
    },
    onUpdate: event => {
      'worklet';
      if (drag.value.id !== id) return;
      const px = origin.left + event.x;
      const py = origin.top + event.y;
      x.value = px;
      y.value = py - size * 0.21;
      drag.value = { id, x: px, y: y.value };
      const speed = Number.isFinite(event.velocityX) ? event.velocityX : 0;
      if (!reduced) tilt.value = -5 + Math.max(-1, Math.min(1, speed / 1200)) * 15;
      const inside = !full && canDrop(bowl, px, py);
      if (over.value !== inside) {
        over.value = inside;
        hover.value = withTiming(inside ? 1 : 0, { duration: 105 });
      }
      const other = bumpedFruit(slots, selected, id, px, y.value);
      const last = lastBump.value;
      const now = Date.now();
      const direction = Math.sign(speed);
      const reversed = Math.abs(speed) > 220 && direction * last.direction < 0;
      if (other !== -1 && now - last.when > 155 && (other !== last.id || reversed)) {
        lastBump.value = { id: other, when: now, direction };
        if (!reduced) {
          bumped.value = other;
          bounce(kick, slots[other].x > px ? 1 : -1);
        }
        if (onEffect) scheduleOnRN(onEffect, 'bonk', other);
      } else if (other === -1 && last.id !== -1) {
        lastBump.value = { ...last, id: -1 };
      }
    },
    onDeactivate: event => {
      'worklet';
      if (!web) nativeDragEnd.value = Date.now();
      if (drag.value.id !== id) return;
      drag.value = released;
      over.value = false;
      hover.value = withTiming(0, { duration: 120 });
      const nearBowl = canDrop(bowl, origin.left + event.x, origin.top + event.y);
      const accepted = !event.canceled && nearBowl && !full;
      dropDepth.value = accepted ? Math.max(0, y.value - bowl.rimY) : -1;

      // On an accepted drop the selection effect takes over. The delayed
      // return also covers simultaneous touches racing for the last place.
      const wait = accepted ? 200 : 0;
      x.value = withDelay(wait, withSpring(slot.x, snap));
      y.value = withDelay(wait, withSpring(slot.y, { ...snap, damping: 24 }, finished => {
        if (finished) dropDepth.value = -1;
      }));
      tilt.value = withDelay(wait, withSpring(slot.tilt, snap));
      scale.value = withDelay(wait, withSpring(1, snap));
      if (accepted) {
        scheduleOnRN(onFruit, id);
      } else if (full && nearBowl && !event.canceled) {
        if (!reduced) bounce(impact);
        if (onEffect) scheduleOnRN(onEffect, 'full', id);
      }
    },
    onFinalize: () => {
      'worklet';
      invite(idle, reduced);
      press.value = withSpring(0, snap);
    },
  });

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

  function tap(event: GestureResponderEvent) {
    if (web) {
      const click = event.nativeEvent as typeof event.nativeEvent & WebClick;
      if (!acceptsWebClick(click, handled.value)) return;
    } else if (Date.now() - nativeDragEnd.value < 300) return;
    select();
  }

  // RN Web waits for a synthetic click. Mobile browsers can omit that click
  // on the first tap after a drag, but always deliver the finger release.
  function touchEnd() {
    if (handled.value) return;
    handled.value = true;
    select();
  }

  return {
    origin, slot, goal, picked, full, pan, tap, touchEnd: web ? touchEnd : undefined,
    x, y, scale, tilt, press, flight, lift, shimmer, dropDepth, overLip,
  };
}
