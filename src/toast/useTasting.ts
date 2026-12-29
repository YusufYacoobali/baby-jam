import { useLayoutEffect, useRef, useState } from 'react';
import { PointerType, usePanGesture } from 'react-native-gesture-handler';
import {
  clamp, Easing, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { recipes, type JarLabel, type Recipe, type Texture } from '../game/game';
import { useToastMotion } from './motion';
import {
  allSmears, bodyPoint, fitStage, mouth, nextBeat, onBread, overToast, paintStroke, shuffleIndex,
  smears, spoonStart, stage, targetAt, wipe, type Point, type Target, type ToastMode,
} from './stage';

export type ToastEffect = 'crunch' | 'slurp' | 'boing' | 'pick' | 'pop' | 'shuffle';
export type TastingProps = {
  width: number;
  height: number;
  recipe: Recipe;
  texture: Texture;
  crowned: boolean;
  mode?: ToastMode;
  /** Also cue the spoon when the selected tool is pressed a second time. */
  modePress?: number;
  label?: JarLabel;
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

export function useTasting({ width, height, recipe, texture, crowned, mode = 0, modePress = 0, newCrown, jarStart,
  initialFace, traitsActive, onEffect, onBite, onShuffle }: TastingProps) {
  const [face, setFace] = useState(traitsActive ? initialFace : undefined);
  const resume = useRef(traitsActive);
  const { scale, x: left, y: top } = fitStage(width, height);
  const motion = useToastMotion(texture === 'chunky');
  const { still, look, reach, bite, bloom, wobble, side, lick, pose, beat, streak, confetti,
    dabs, stains, touch, rubbing, tickle } = motion;
  const position = useSharedValue<Point>(still ? stage.spoon : spoonStart);
  const lift = useSharedValue(0);
  const loaded = useSharedValue(1);
  const hint = useSharedValue(0);
  const busy = useSharedValue(false);
  const active = useSharedValue(!!face);
  const toy = useSharedValue<ToastMode>(mode);
  const lastPress = useSharedValue(modePress);
  const paintRow = useSharedValue(0);
  const lastBeat = useSharedValue(-1);
  const lastSound = useSharedValue(0);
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
  }

  function jump(delay = 0) {
    'worklet';
    if (still) return;
    beat.value = 1;
    beat.value = withDelay(delay, withSequence(
      withTiming(0, { duration: 1 }),
      withTiming(1, { duration: 492 - 22 * streak.value, easing: Easing.linear }),
    ));
    confetti.value = 1;
    confetti.value = withDelay(delay + 12, withSequence(
      withTiming(0, { duration: 1 }), withTiming(1, { duration: 585, easing: Easing.linear }),
    ));
  }

  function refresh(delay: number) {
    'worklet';
    active.value = true;
    dabs.value = [];
    paintRow.value = 0;
    stains.value = allSmears;
    streak.value = 1;
    lastBeat.value = -1;
    bloom.value = 0;
    bloom.value = withDelay(delay, withSpring(1, spring));
    if (toy.value === 2) jump(delay ? 833 : 0);
  }

  function changeMode(next: ToastMode, press: number) {
    'worklet';
    const changed = toy.value !== next;
    if (!changed && lastPress.value === press) return;
    lastPress.value = press;
    toy.value = next;
    if (!active.value) {
      if (busy.value || target.value !== 'outside' || still) return;
      // Let the spoon nod towards Toast once without taking a bite.
      hint.value = withSequence(
        withTiming(1, { duration: 220 }),
        withTiming(0, { duration: 285 }),
      );
      look.value = withSequence(
        withTiming({ x: 0.09, y: 1 }, { duration: 155 }),
        withTiming(watchSpoon, { duration: 320 }),
      );
      return;
    }
    if (!changed) return;
    if (target.value === 'play') target.value = 'outside';
    rubbing.value = 0;
    tickle.value = 0;
    beat.value = 1;
    confetti.value = 1;
    look.value = rest;
    lick.value = 0;
    bloom.value = 0.56;
    bloom.value = withSpring(1, spring);
    // Keep the child's painting and any half-cleaned spots while exploring.
    if (next === 1 && !stains.value) stains.value = allSmears;
    if (next === 2) jump();
  }
  useLayoutEffect(() => {
    scheduleOnUI(changeMode, mode, modePress);
  }, [mode, modePress]);

  // Only actual spoon contact changes the topping. A missed drag springs back.
  function feed() {
    'worklet';
    if (busy.value) return;
    busy.value = true;
    target.value = 'outside';
    beat.value = 1;
    confetti.value = 1;
    lick.value = 0;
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
      refresh(240);
      reach.value = withTiming(0, { duration: 70 });
      loaded.value = withSequence(
        withTiming(0, { duration: 75 }), withDelay(420, withSpring(1, spring)),
      );
      lift.value = withDelay(140, withTiming(0, { duration: 300 }));
      position.value = withDelay(105, withTiming(stage.spoon, {
        duration: 420, easing: Easing.out(Easing.back(1.1)),
      }));
      if (!still && toy.value !== 1) {
        lick.value = withDelay(620, withTiming(1, { duration: 1180, easing: Easing.linear }));
      }
      bite.value = 0;
      bite.value = withTiming(1, { duration: 880, easing: Easing.linear }, () => { busy.value = false; });
    });
  }

  function bounce() {
    'worklet';
    const now = Date.now();
    if (lastBeat.value >= 0 && now - lastBeat.value < 95) return;
    streak.value = nextBeat(lastBeat.value, now, streak.value);
    lastBeat.value = now;
    side.value = -side.value;
    if (still) confetti.value = 0.45;
    else jump();
    scheduleOnRN(sound, 'boing', (recipe.ids[0] + streak.value - 1) % 6);
  }

  function rub(local: Point, start: boolean) {
    'worklet';
    const p = onBread(local);
    const previous = start ? p : touch.value;
    touch.value = p;
    side.value = p.x < 0 ? -1 : 1;
    if (toy.value === 0) {
      const before = dabs.value;
      const next = paintStroke(before, previous, p);
      if (next.length !== before.length) dabs.value = next;
      if (before.length < 30 && next.length >= 30) jump();
      if (start) {
        scheduleOnRN(sound, 'pick', recipe.ids[0]);
        lastSound.value = Date.now();
      } else if (next.length > before.length && Date.now() - lastSound.value > 230) {
        scheduleOnRN(sound, 'pop', recipe.ids[0]);
        lastSound.value = Date.now();
      }
    } else {
      const before = stains.value;
      const next = wipe(before, previous, p);
      if (next !== before) {
        stains.value = next;
        scheduleOnRN(sound, 'pop', recipe.ids[0]);
        if (!next) jump(70);
      }
    }
  }

  function begin(hit: Target, p: Point, local: Point = p) {
    'worklet';
    if (hit === 'toast' && active.value && !(toy.value === 1 && !stains.value)) hit = 'play';
    if (busy.value && !(hit === 'play' && bite.value > 0.48 && bite.value < 1)) return;
    from.value = p;
    target.value = hit;
    hint.value = 0;
    lick.value = 0;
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
        wobble.value = 1;
        wobble.value = withSpring(0, elastic);
        refresh(0);
        scheduleOnRN(shuffle);
        break;
      case 'play':
        tickle.value = 1;
        if (toy.value === 2) {
          bounce();
        } else {
          rubbing.value = withTiming(1, { duration: 90 });
          rub(local, true);
        }
        break;
    }
  }

  function drag(p: Point) {
    'worklet';
    if (target.value === 'outside') return;
    const dx = p.x - from.value.x;
    const dy = p.y - from.value.y;
    let focus = p;
    if (target.value === 'spoon') {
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
    } else if (target.value === 'play') {
      if (toy.value === 2) {
        if (Math.abs(dx) > 42 && Date.now() - lastBeat.value > 158) {
          from.value = p;
          bounce();
        }
      } else rub(bodyPoint(p, pose.value), false);
    }
    const x = focus.x - stage.toast.x;
    const y = focus.y - stage.toast.y;
    const d = Math.max(68, Math.hypot(x, y));
    look.value = { x: x / d, y: y / d };
  }

  function release(p: Point, canceled: boolean) {
    'worklet';
    const hit = target.value;
    if (hit === 'outside') return;
    const tap = Math.hypot(p.x - from.value.x, p.y - from.value.y) < 18;
    target.value = 'outside';
    if (!canceled && ((hit === 'toast' && (tap || overToast(p))) ||
      (hit === 'spoon' && (tap || overToast(p) || overToast(position.value))))) {
      feed();
      return;
    }
    if (hit === 'spoon') {
      position.value = withSpring(stage.spoon, spring);
      lift.value = withTiming(0, { duration: 200 });
    } else if (hit === 'play') {
      if (!canceled && !tap && toy.value !== 2) rub(bodyPoint(p, pose.value), false);
      if (still) confetti.value = 1;
      tickle.value = withTiming(0, { duration: 225 });
      rubbing.value = withTiming(0, { duration: 130 });
    }
    look.value = withTiming(active.value ? rest : watchSpoon, { duration: 325 });
    reach.value = withTiming(0, { duration: 135 });
    if (!active.value) invite(hint, still);
  }

  const gesture = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    onBegin: event => {
      'worklet';
      if (event.pointerType === PointerType.KEY) return;
      const p = { x: (event.x - left) / scale, y: (event.y - top) / scale };
      const local = bodyPoint(p, pose.value);
      begin(targetAt(p, crowned, position.value, local), p, local);
    },
    onUpdate: event => {
      'worklet';
      drag({ x: (event.x - left) / scale, y: (event.y - top) / scale });
    },
    // A stationary tap can fail native pan recognition before the first MOVE.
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
    if (hit === 'play' && active.value) {
      if (toy.value === 1) {
        const i = smears.findIndex((_, idx) => (stains.value & (1 << idx)) !== 0);
        if (i < 0) return feed();
        const spot = smears[i];
        begin(hit, mouth, { x: stage.toast.x + spot.x, y: stage.toast.y + spot.y });
      } else if (toy.value === 0) {
        // One new brush stroke per screen reader action or Space press.
        const y = stage.toast.y - 51 + paintRow.value * 26;
        begin(hit, mouth, { x: stage.toast.x - 60, y });
        if (target.value === 'play') {
          rub({ x: stage.toast.x + 60, y }, false);
          paintRow.value = (paintRow.value + 1) % 5;
        }
      } else begin(hit, mouth);
      return release(mouth, false);
    }
    if (hit === 'crown') {
      begin(hit, mouth);
      release(mouth, false);
    } else feed();
  }

  return {
    face, motion, gesture,
    spoon: { position, lift, loaded, hint, bite },
    activate: (hit: Target) => scheduleOnUI(activate, hit),
  };
}
