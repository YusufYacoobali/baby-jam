import { Circle, Group, Line, Oval, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { cream, Heart, ink, Shape, Spark, Stroke } from './ink';
import type { ToastMotion } from './motion';
import { accents, curls, type Side } from './stage';

type PartProps = { motion: ToastMotion; side: Side };

export function TraitHint({ motion: { hint } }: { motion: ToastMotion }) {
  const focus = useDerivedValue(() => {
    const { id, amount } = hint.value;
    const { x, y } = accents[id] ?? accents[0];
    return [
      { translateX: x }, { translateY: y - 5 * amount },
      { scale: amount * 0.76 }, { rotate: amount * 0.28 - 0.2 },
    ];
  });
  return (
    <Group transform={focus}>
      <Spark />
      <Group transform={[{ translateX: 15 }, { translateY: 13 }, { scale: 0.55 }]}>
        <Spark color={cream} />
      </Group>
    </Group>
  );
}

export function Leaf({ motion: { bloom, pose, ear, pull, moustache, side: active, hint }, side }: PartProps) {
  const transform = useDerivedValue(() => [
    { translateX: 90 * side }, { translateY: -15 },
    { scaleX: side * bloom.value }, { scaleY: bloom.value },
    // A tug on an adjacent curl or whisker pulls this ear along too.
    { rotate: pose.value.breathe * 0.062 + (hint.value.id === 5 ? 0.25 * hint.value.amount : 0) + (active.value === side
      ? ear.value + pull.value.y / 76 - moustache.value * 0.28 : 0) },
  ]);
  return (
    <Group transform={transform}>
      <Shape d="M0 0 C-4 -40 11 -48 41 -56 Q57 -5 0 0Z" fill="#90db5c" width={5.4} />
      <Shape d="M5 -3 Q38 -24 39 -51 Q50 -11 5 -3" fill="#66c34a" />
      <Stroke d="M1 -2 L26 -31" width={4.1} />
      <Stroke d="M8 -27 Q11 -35 20 -40" width={4} color="#c3fb79" />
    </Group>
  );
}

export function Hair({ motion: { bloom, pull, pose, curl, hint } }: { motion: ToastMotion }) {
  const transform = useDerivedValue(() => [
    { translateX: -24 }, { translateY: -90 }, { scale: bloom.value * (hint.value.id === 3 ? 1 + hint.value.amount * 0.13 : 1) },
    { rotate: 0.045 * pose.value.sway - 0.21 * pose.value.jump },
    { translateX: 24 }, { translateY: 90 },
  ]);
  const base = useDerivedValue(() => curls[curl.value]);
  const tip = useDerivedValue(() => ({
    x: base.value.x + pull.value.x, y: base.value.y + pull.value.y,
  }));
  return (
    <Group transform={transform}>
      <Line p1={base} p2={tip} color={ink} strokeWidth={24} strokeCap="round" />
      <Line p1={base} p2={tip} color="#9f5cdf" strokeWidth={14} strokeCap="round" />
      {curls.map((_, index) => <Curl key={index} index={index} curl={curl} pull={pull} />)}
    </Group>
  );
}

function Curl({ index, curl, pull }: Pick<ToastMotion, 'curl' | 'pull'> & { index: number }) {
  const { x, y } = curls[index];
  const tug = useDerivedValue(() => Math.hypot(pull.value.x, pull.value.y));
  const order = useDerivedValue(() => curl.value === index && tug.value > 2 ? 4 : index);
  const transform = useDerivedValue(() => {
    const factor = curl.value === index ? 1 : 0.18;
    return [
      { translateX: x + pull.value.x * factor }, { translateY: y + pull.value.y * factor },
      { rotate: pull.value.x * factor / 50 },
      { scaleX: 1 - tug.value * factor * 0.002 }, { scaleY: 1 + tug.value * factor * 0.004 },
    ];
  });
  return (
    <Group zIndex={order} transform={transform}>
      <Circle cx={0} cy={0} r={24} color="#b371eb" />
      <Shape d="M-23 -2 Q-5 26 23 -3 Q22 22 0 24 Q-22 23 -23 -2" fill="#8c4dce" />
      <Circle cx={0} cy={0} r={24} color={ink} style="stroke" strokeWidth={5.5} />
      <Stroke d="M-11 1 C-12 -17 13 -18 11 0 C10 10 -2 9 -2 1" width={4.5} color="#593084" />
      <Stroke d="M-16 -10 Q-15 -13 -12 -14" width={4.5} color="#f1d4ff" />
      <Circle cx={-17} cy={-5} r={1.75} color={cream} />
    </Group>
  );
}

export function Crown({ motion: { pose, wobble } }: { motion: ToastMotion }) {
  const transform = useDerivedValue(() => [
    { translateX: 47 }, { translateY: -104 - Math.abs(wobble.value) * 9 },
    { rotate: 0.24 + pose.value.sway * 0.06 + wobble.value * 0.45 },
    { scale: 0.95 },
  ]);
  return (
    <Group transform={transform}>
      <Shape d="M-38 -5 L-45 -34 L-21 -23 L0 -45 L21 -23 L45 -34 L38 -5Z" fill="#ffdc33" width={5.6} />
      {[-42, 0, 42].map(x => (
        <Group key={x} transform={[{ translateX: x }, { translateY: x === 0 ? -42 : -32 }]}>
          <Circle r={6} cx={0} cy={0} color="#fff68d" />
          <Circle r={6} cx={0} cy={0} style="stroke" strokeWidth={4} color={ink} />
        </Group>
      ))}
      <RoundedRect x={-47} y={-14} width={94} height={27} r={9} color="#ff536f" />
      <Stroke d="M-35 -10 V9 M-22 -10 V9 M-9 -10 V9 M9 -10 V9 M22 -10 V9 M35 -10 V9 M-43 -1 H43"
        color="#ffb89b" width={6} />
      <RoundedRect x={-47} y={-14} width={94} height={27} r={9} style="stroke" strokeWidth={5.5} color={ink} />
      <Spark color="#fff29a" />
    </Group>
  );
}

export function Cheek({ motion: { bloom, heart, pose, hint }, side, berry }: PartProps & { berry: boolean }) {
  const transform = useDerivedValue(() => [
    { translateX: side * 56 }, { translateY: 14 }, { rotate: -side * 0.18 },
    { scale: berry ? bloom.value * (1 + heart.value * 0.45 + (hint.value.id === 0 ? hint.value.amount * 0.24 : 0)) : 1 + pose.value.chew * 0.27 },
  ]);
  return (
    <Group transform={transform}>
      {berry ? <Heart /> : <Oval x={-14} y={-6.7} width={28} height={13.4} color="#ff997c" />}
    </Group>
  );
}

export function Eye({ motion: { bloom, bite, gaze, pose, twirl, reach, hint }, side, blue }: PartProps & { blue: boolean }) {
  const transform = useDerivedValue(() => [
    { translateX: side * 41 }, { translateY: -19 - (blue ? 4 : 0) },
    { scale: blue ? bloom.value * (hint.value.id === 1 ? 1 + 0.14 * hint.value.amount : 1) : 1 + reach.value * 0.13 },
    { scaleY: blue ? 0.36 + 0.64 * pose.value.blink : pose.value.blink },
  ]);
  const pupil = useDerivedValue(() => {
    const spin = twirl.value * 2 * Math.PI;
    const roll = Math.sin(Math.PI * twirl.value);
    return [
      { translateX: 6 * (gaze.value.x * (1 - roll) + roll * Math.cos(spin)) - side },
      { translateY: 2 + 6 * (gaze.value.y * (1 - roll) + roll * Math.sin(spin)) },
    ];
  });
  const open = useDerivedValue(() =>
    bite.value < 0.52 || pose.value.blink < 0.42 || pose.value.lick > 0.8 ? 0 : 1);
  const shut = useDerivedValue(() => 1 - open.value);
  return (
    <>
      <Group opacity={open} transform={transform}>
        {blue ? (
          <>
            <Oval x={-22} y={-24} width={44} height={48} color={cream} />
            <Group transform={pupil}>
              <Circle cx={0} cy={0} r={13} color="#3759df" />
              <Circle cx={0} cy={0} r={13} color={ink} style="stroke" strokeWidth={3.5} />
              <Circle cx={0} cy={-1.5} r={8} color={ink} />
              <Circle cx={4.6} cy={-6} r={4} color={cream} />
              <Circle cx={-4} cy={4} r={1.6} color={cream} />
            </Group>
            <Oval x={-22} y={-24} width={44} height={48} style="stroke" color={ink} strokeWidth={5} />
          </>
        ) : (
          <>
            <Oval x={-9.2} y={-13.2} width={18.4} height={26.4} color={ink} />
            <Circle cx={2.5} cy={-4} r={2.8} color={cream} />
          </>
        )}
      </Group>
      <Group opacity={shut} transform={[{ translateX: side * 41 }, { translateY: -16 }]}>
        <Stroke d="M-10 1 Q0 -13 10 1" width={6} />
      </Group>
    </>
  );
}

export function Whisker({ motion: { bloom, moustache, side: active, pose, hint }, side, berry }: PartProps & { berry: boolean }) {
  const turn = useDerivedValue(() => moustache.value * (side === active.value ? 1 : 0.18) +
    (hint.value.id === 2 && side === 1 ? 0.63 * hint.value.amount : 0));
  const transform = useDerivedValue(() => [
    { translateY: 10 }, { scaleX: side * bloom.value * (berry ? 0.8 : 1) }, { scaleY: bloom.value },
    { rotate: -0.04 * pose.value.breathe - 0.08 * turn.value }, { scaleX: 1 + 0.06 * turn.value },
  ]);
  const twist = useDerivedValue(() => [
    { translateX: 39 }, { translateY: -1 },
    { scale: Math.min(1, Math.max(0, (turn.value - 0.22) * 1.43)) },
  ]);
  const loop = 'M-5 4 C7 7 14 0 17 -8 C22 -22 40 -13 34 -3 Q30 2 26 -5';
  return (
    <Group transform={transform}>
      <Shape d="M0 7 C-4 -10 8 -18 20 -11 Q33 0 44 -6 C47 9 24 20 0 7Z" fill="#ff9980" width={4.8} />
      <Shape d="M5 6 Q28 9 42 -2 Q36 13 5 6" fill="#fa7471" />
      <Stroke d="M8 -5 Q13 -10 19 -6" width={3.6} color="#ffd3a2" />
      <Group transform={twist}>
        <Stroke d={loop} width={13.5} />
        <Stroke d={loop} width={6.8} color="#ff9980" />
      </Group>
    </Group>
  );
}

export function Mouth({ motion: { bite, bloom, pucker, reach, pose, chunky, hint }, lemon, peach, jam = '#fa4867' }: {
  motion: ToastMotion; lemon: boolean; peach: boolean; jam?: string;
}) {
  const closed = useDerivedValue(() => bite.value < 0.50 ? 1 : 0);
  const lips = useDerivedValue(() => lemon && !closed.value && reach.value < 0.36 && pose.value.lick < 0.04 ? 1 : 0);
  const smile = useDerivedValue(() => 1 - closed.value - lips.value);
  const grin = useDerivedValue(() => [
    { translateY: 23 + (peach ? 6 : 0) },
    { scaleX: 1 + reach.value * 0.18 }, { scaleY: 1 + reach.value * 0.82 },
  ]);
  const kiss = useDerivedValue(() => [
    { translateY: 26 + (peach ? 7 : 0) },
    { scale: bloom.value * (1 + pucker.value * 0.39 + (hint.value.id === 4 ? hint.value.amount * 0.22 : 0)) },
  ]);
  const munch = useDerivedValue(() => [
    { translateY: 25 + (peach ? 4 : 0) }, { scaleX: 0.65 + pose.value.chew * 0.52 },
  ]);
  const stain = useDerivedValue(() => [
    { translateX: -37 }, { translateY: 37 + (peach ? 6 : 0) }, { scale: pose.value.smudge },
  ]);
  const tongue = useDerivedValue(() => [
    { translateY: 26 + (peach ? 6 : 0) }, { scale: pose.value.lick },
    { scaleX: 1.14 }, { rotate: pose.value.lick * 0.13 },
  ]);
  return (
    <>
      <Group opacity={smile} transform={grin}>
        <Shape d="M-20 -9 Q0 -3 20 -10 C19 20 -16 22 -20 -9Z" fill={ink} width={4.8} />
        <Shape d="M-11 6 Q0 0 11 5 Q2 15 -11 6" fill="#ff7387" />
      </Group>
      {lemon && (
        <Group opacity={lips} transform={kiss}>
          <Shape d="M-19 0 Q-7 -19 0 -12 Q9 -19 19 0 Q8 18 0 13 Q-9 18 -19 0Z" fill="#ff8279" width={4.4} />
          <Oval x={-5} y={-6.5} width={10} height={13} color={ink} />
        </Group>
      )}
      <Group opacity={closed} transform={munch}>
        {chunky ? <Stroke d="M-13 -3 Q0 11 13 -3" width={5.5} /> : (
          <>
            <Oval x={-12} y={-11} width={24} height={22} color="#ff8279" />
            <Oval x={-12} y={-11} width={24} height={22} style="stroke" color={ink} strokeWidth={4} />
            <Oval x={-5} y={-5} width={10} height={11} color={ink} />
          </>
        )}
      </Group>
      <Group transform={stain}>
        <Shape d="M-9 4 Q-15 -6 -7 -9 Q-2 -10 2 -5 Q9 -8 10 -1 Q10 5 3 5 Q-4 13 -9 4Z"
          fill={jam} width={2.3} />
        <Stroke d="M-7 -4 Q-6 -6 -4 -5" width={2.7} color={cream} />
        <Circle cx={-13} cy={8} r={2.5} color={jam} />
      </Group>
      <Group opacity={smile} transform={tongue}>
        <Shape d="M-10 0 Q-3 2 7 0 C6 21 -25 33 -34 19 Q-40 10 -31 5 Q-20 9 -10 0Z"
          fill="#ff7887" width={4} />
        <Stroke d="M-4 5 Q-7 12 -17 13" width={3.2} color="#d34267" />
      </Group>
    </>
  );
}
