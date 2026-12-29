import { useLayoutEffect, useRef, useState } from 'react';
import { PointerType, usePanGesture } from 'react-native-gesture-handler';
import {
  clamp, Easing, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { recipes, type Recipe, type Texture } from '../game/game';
import { useToastMotion } from './motion';
import {
  bodyPoint, bubblePoint, curlAt, fitStage, mouth, overToast, shuffleIndex, spoonStart, stage, targetAt, type Point, type Target,
} from './stage';

export type ToastEffect = 'crunch' | 'slurp' | 'boing' | 'heartbeat' | 'bubble' | 'pop' | 'shuffle';
export type TastingProps = {
  width: number;
  height: number;
  recipe: Recipe;
  texture: Texture;
  crowned: boolean;
  newCrown?: boolean;
  /** Position of the just-sealed glass, in local stage points. */
  jarStart?: Point & { size: number };
  initialFace?: Recipe;
  traitsActive: boolean;
  onEffect?: (kind: ToastEffect, id?: number) => void;
  onBite?: () => void;
  onShuffle?: (face: Recipe) => void;
};

const spring = { damping: 12, stiffness: 245, mass: 0.76 };
const elastic = { damping: 7, stiffness: 245, mass: 0.72 };
const rest = { x: 0, y: 0 };
const watchSpoon = { x: 0.15, y: 0.62 };

function invite(hint: SharedValue<number>, still: boolean) {
  'worklet';
  if (still) return;
  hint.value = withDelay(3000, withRepeat(withSequence(
    withTiming(1, { duration: 440 }), withTiming(0, { duration: 370 }),
    withDelay(4200, withTiming(0, { duration: 1 })),
  ), -1));
}

export function useTasting({ width, height, recipe, texture, crowned, newCrown, jarStart, initialFace, traitsActive, onEffect, onBite, onShuffle }: TastingProps) {
  // Returning from the pantry restores the toys already in play. Picking a
  // jar, even the same one, always lets the first tap offer a fresh bite.
  const [face, setFace] = useState(traitsActive ? initialFace : undefined);
  const resume = useRef(traitsActive);
  const ids = face?.ids ?? [];
  const lemon = recipe.ids.includes(4);
  const { scale, x: left, y: top } = fitStage(width, height);
  const motion = useToastMotion(texture === 'chunky', false, ids);
  const { still, look, reach, bite, bloom, heart, twirl, moustache, curl, pull, pucker, ear, wobble,
    side, lick, pose, gaze, quiet } = motion;
  const position = useSharedValue<Point>(still ? stage.spoon : spoonStart);
  const lift = useSharedValue(0);
  const loaded = useSharedValue(1);
  const hint = useSharedValue(0);
  const flight = useSharedValue(0);
  const poppedAt = useSharedValue<Point>(rest);
  const pop = useSharedValue(1);
  const busy = useSharedValue(false);
  const target = useSharedValue<Target>('outside');
  const pickup = useSharedValue<Point>(stage.spoon);
  const from = useSharedValue<Point>(rest);
  const mounted = useRef(true);
  const fresh = !!jarStart;

  useLayoutEffect(() => {
    mounted.current = true;
    position.value = withDelay(fresh ? 160 : 0, withSpring(stage.spoon, spring));
    if (!resume.current) {
      look.value = watchSpoon;
      invite(hint, still);
    }
    return () => { mounted.current = false; };
  }, [position, look, hint, still, fresh]);

  useLayoutEffect(() => {
    if (!newCrown || still) return;
    wobble.value = withDelay(440, withSequence(
      withTiming(-0.92, { duration: 160 }), withSpring(0, elastic),
    ));
  }, [newCrown, still, wobble]);

  // After a bite, show each new toy once. Any touch cancels the invitation.
  // Keeping this on the animation clock avoids timers surviving a new batch.
  function inviteTraits(count: number) {
    'worklet';
    if (still || !count) return;
    quiet.value = -1;
    quiet.value = withDelay(3000, withSequence(
      withTiming(0, { duration: 1 }), withTiming(count, { duration: count * 2900, easing: Easing.linear }),
    ));
  }

  // A new batch can start while a callback from the previous bite is in flight.
  function sound(kind: ToastEffect, fruit?: number) {
    if (mounted.current) onEffect?.(kind, fruit);
  }
  function consume() {
    if (!mounted.current) return;
    setFace(recipe);
    onBite?.();
    onEffect?.(texture === 'chunky' ? 'crunch' : 'slurp');
  }
  function shuffle() {
    if (!mounted.current) return;
    const next = recipes[shuffleIndex((face ?? initialFace)?.index ?? -1, recipes.length, Math.random())];
    setFace(next);
    onShuffle?.(next);
    onEffect?.('shuffle');
    inviteTraits(next.ids.length);
  }

  function popBubble() {
    'worklet';
    if (flight.value <= 0) return;
    poppedAt.value = bubblePoint(flight.value);
    flight.value = 0;
    pop.value = 0;
    pop.value = withTiming(1, { duration: 310, easing: Easing.out(Easing.quad) });
    if (ids.includes(3)) {
      curl.value = 0;
      pull.value = { x: -13, y: -20 };
      pull.value = withSpring(rest, elastic);
    }
    if (ids.includes(0)) {
      heart.value = 0.66;
      heart.value = withSpring(0, elastic);
    }
    scheduleOnRN(sound, 'pop', 4);
  }

  function blow() {
    'worklet';
    pucker.value = 1;
    pucker.value = withSpring(0, spring);
    flight.value = 0;
    flight.value = withTiming(1, { duration: 1010, easing: Easing.out(Easing.quad) });
    if (!still) {
      look.value = withSequence(
        withTiming({ x: -0.86, y: 0.06 }, { duration: 195 }),
        withTiming({ x: -0.62, y: -0.68 }, { duration: 430 }),
        withDelay(215, withTiming(rest, { duration: 280 })),
      );
    }
    scheduleOnRN(sound, 'bubble', 4);
  }

  // Only the contact frame changes the face. The gesture, not a timer,
  // determines when the bite starts. Cancelling a drag never takes a bite.
  function feed() {
    'worklet';
    if (busy.value) return;
    busy.value = true;
    target.value = 'outside';
    flight.value = 0;
    hint.value = 0;
    const near = overToast(position.value);
    const duration = near ? 140 : 340;
    lift.value = withTiming(1, { duration: 115 });
    look.value = withTiming(rest, { duration });
    reach.value = withTiming(1, { duration: near ? 70 : 180 });
    position.value = withTiming(mouth, { duration, easing: Easing.out(Easing.quad) }, arrived => {
      if (!arrived) {
        busy.value = false;
        return;
      }
      scheduleOnRN(consume);
      inviteTraits(recipe.ids.length);
      reach.value = withTiming(0, { duration: 70 });
      loaded.value = withSequence(
        withTiming(0, { duration: 75 }), withDelay(420, withSpring(1, spring)),
      );
      lift.value = withDelay(140, withTiming(0, { duration: 300 }));
      position.value = withDelay(105, withTiming(stage.spoon, {
        duration: 420, easing: Easing.out(Easing.back(1.1)),
      }));
      bloom.value = 0;
      bloom.value = withDelay(350, withSpring(1, spring));
      if (!still) {
        lick.value = withDelay(650, withTiming(1, { duration: lemon ? 1870 : 1460, easing: Easing.linear }));
      }
      bite.value = 0;
      bite.value = withTiming(1, { duration: 880, easing: Easing.linear }, done => {
        if (done && lemon && !flight.value) blow();
        busy.value = false;
      });
    });
  }

  function begin(hit: Target, p: Point, local: Point = p) {
    'worklet';
    quiet.value = -1;
    // The new traits are already visible during the hop. Let the player
    // touch them immediately, while the spoon is still returning.
    if (busy.value && !(typeof hit === 'number' && bite.value > 0.42 && bite.value < 1)) return;
    from.value = p;
    target.value = hit;
    side.value = local.x < stage.toast.x ? -1 : 1;
    hint.value = 0;
    if (hit === 'spoon' || hit === 'toast' || hit === 'crown' || hit === 4) lick.value = 0;
    switch (hit) {
      case 'spoon':
        pickup.value = position.value;
        lift.value = withTiming(1, { duration: 130 });
        reach.value = withTiming(0.46, { duration: 130 });
        break;
      case 'toast':
        reach.value = withTiming(0.76, { duration: 170 });
        break;
      case 'crown':
        flight.value = 0;
        wobble.value = 1;
        wobble.value = withSpring(0, elastic);
        bloom.value = 0.15;
        bloom.value = withSpring(1, spring);
        scheduleOnRN(shuffle);
        break;
      case 'bubble':
        popBubble();
        break;
      case 0:
        heart.value = still ? 1 : withSequence(
          withTiming(1, { duration: 92 }), withTiming(0.1, { duration: 103 }),
          withTiming(0.86, { duration: 91 }), withSpring(0, spring),
        );
        scheduleOnRN(sound, 'heartbeat', 0);
        break;
      case 1:
        if (still) twirl.value = 0.42;
        break;
      case 2:
        moustache.value = 0.26;
        break;
      case 3:
        curl.value = curlAt(local);
        pull.value = { x: 0, y: -7 };
        break;
      case 4:
        blow();
        break;
      case 5:
        ear.value = 0.32;
        break;
    }
  }

  function drag(p: Point) {
    'worklet';
    if (busy.value && typeof target.value !== 'number') return;
    const dx = p.x - from.value.x;
    const dy = p.y - from.value.y;
    if (target.value === 4 && Math.hypot(dx, dy) < 18) return;
    let focus = p;
    switch (target.value) {
      case 'spoon': {
        focus = {
          x: clamp(pickup.value.x + dx, 40, 315),
          y: clamp(pickup.value.y + dy, 40, 396),
        };
        position.value = focus;
        const d = Math.hypot(focus.x - mouth.x, focus.y - mouth.y);
        if (d < 38) {
          feed();
          return;
        }
        reach.value = 0.34 + 0.66 * Math.max(0, 1 - d / 190);
        break;
      }
      case 2:
        moustache.value = clamp((Math.abs(dx) * 0.6 - dy) / 46, -0.5, 1.14);
        break;
      case 3:
        pull.value = { x: clamp(dx * 0.71, -46, 58), y: clamp(dy * 0.66, -34, 32) };
        break;
      case 5:
        ear.value = clamp(dy / 41, -0.7, 1.36);
        break;
    }
    const x = focus.x - stage.toast.x;
    const y = focus.y - stage.toast.y;
    const d = Math.max(56, Math.hypot(x, y));
    look.value = { x: x / d, y: y / d };
  }

  function release(p: Point, canceled: boolean) {
    'worklet';
    if (busy.value && typeof target.value !== 'number') return;
    const hit = target.value;
    const tap = Math.hypot(p.x - from.value.x, p.y - from.value.y) < 18;
    target.value = 'outside';
    if (!canceled && ((hit === 'toast' && tap) ||
      (hit === 'spoon' && (tap || overToast(p) || overToast(position.value))))) {
      feed();
      return;
    }
    if (hit === 'spoon') {
      position.value = withSpring(stage.spoon, spring);
      lift.value = withTiming(0, { duration: 200 });
    }
    if (still) {
      heart.value = 0;
      twirl.value = 0;
    }
    if (hit === 1 && !canceled && tap) {
      twirl.value = 0;
      twirl.value = withTiming(1, { duration: 720, easing: Easing.inOut(Easing.quad) });
    }
    if (hit === 2) {
      moustache.value = tap && !canceled
        ? withSequence(withTiming(1, { duration: 100 }), withDelay(135, withSpring(0, elastic)))
        : withSpring(0, elastic);
    }
    if (hit === 3) {
      if (tap && !canceled) pull.value = { x: -10, y: -29 };
      pull.value = withSpring(rest, elastic);
    }
    if (hit === 5) {
      if (tap && !canceled) ear.value = 1.15;
      ear.value = withSpring(0, elastic);
    }
    if (!canceled && (hit === 1 || hit === 2 || hit === 3 || hit === 5)) {
      scheduleOnRN(sound, 'boing', hit);
    }
    if (hit !== 4 || !tap || canceled) look.value = withTiming(ids.length ? rest : watchSpoon, { duration: 325 });
    reach.value = withTiming(0, { duration: 135 });
    if (!ids.length && hit !== 'crown') invite(hint, still);
  }

  const gesture = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    onBegin: event => {
      'worklet';
      if (event.pointerType === PointerType.KEY) return; // Handled by the stage keyboard action.
      const p = { x: (event.x - left) / scale, y: (event.y - top) / scale };
      const local = bodyPoint(p, pose.value);
      begin(targetAt(p, ids, crowned, flight.value, position.value, local, gaze.value), p, local);
    },
    onUpdate: event => {
      'worklet';
      drag({ x: (event.x - left) / scale, y: (event.y - top) / scale });
    },
    // A completely stationary tap can fail native pan recognition before
    // its first MOVE. Raw UP and CANCEL distinguish it from interruption.
    onTouchesUp: event => {
      'worklet';
      if (event.pointerType === PointerType.KEY) return;
      const touch = event.changedTouches[0];
      if (touch) release({ x: (touch.x - left) / scale, y: (touch.y - top) / scale }, false);
    },
    onTouchesCancel: () => {
      'worklet';
      release(from.value, true);
    },
  });

  function activate(hit: Target) {
    'worklet';
    begin(hit, mouth);
    release(mouth, false);
  }

  return {
    // Keep an earlier expression on screen, but let the very first tap
    // anywhere on the face feed the new jam before enabling its traits.
    face, displayFace: face ?? initialFace, motion, gesture,
    spoon: { position, lift, loaded, hint, bite },
    flight, poppedAt, pop,
    activate: (hit: Target) => scheduleOnUI(activate, hit),
  };
}
