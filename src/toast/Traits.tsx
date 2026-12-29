import { Circle, Group, Oval, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { cream, ink, Shape, Spark, Stroke } from './ink';
import type { ToastMotion } from './motion';
import type { Side } from './stage';

type PartProps = { motion: ToastMotion; side: Side };

export function Crown({ motion: { pose, wobble }, color }: { motion: ToastMotion; color?: string }) {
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
      <RoundedRect x={-47} y={-14} width={94} height={27} r={9} color={color ?? '#ff536f'} />
      <Stroke d="M-35 -10 V9 M-22 -10 V9 M-9 -10 V9 M9 -10 V9 M22 -10 V9 M35 -10 V9 M-43 -1 H43"
        color="#ffecd280" width={6} />
      <RoundedRect x={-47} y={-14} width={94} height={27} r={9} style="stroke" strokeWidth={5.5} color={ink} />
      <Spark color="#fff29a" />
    </Group>
  );
}

export function Cheek({ motion: { pose, tickle }, side }: PartProps) {
  const transform = useDerivedValue(() => [
    { translateX: side * 56 }, { translateY: 14 }, { rotate: -side * 0.17 },
    { scale: 1 + pose.value.chew * 0.23 + tickle.value * 0.17 },
  ]);
  return (
    <Group transform={transform}>
      <Oval x={-14} y={-6.7} width={28} height={13.4} color="#ff927b" />
      <Oval x={-10} y={-4} width={7} height={3.2} color="#ffc6a5" />
    </Group>
  );
}

export function Eye({ motion: { bite, pose, reach, tickle, side: touched }, side }: PartProps) {
  const transform = useDerivedValue(() => [
    { translateX: side * 41 }, { translateY: -19 },
    { scale: 1 + 0.12 * reach.value },
  ]);
  const open = useDerivedValue(() =>
    bite.value < 0.52 || pose.value.blink < 0.42 || pose.value.lick > 0.58 ||
    pose.value.jump > 0.7 || (touched.value === side && tickle.value > 0.46) ? 0 : 1);
  const shut = useDerivedValue(() => 1 - open.value);
  return (
    <Group transform={transform}>
      <Group opacity={open}>
        <Oval x={-9.4} y={-12.8} width={18.8} height={25.6} color={ink} />
        <Circle cx={3} cy={-4} r={2.9} color={cream} />
      </Group>
      <Group opacity={shut}>
        <Stroke d="M-10 2 Q0 -12 10 2" width={5.4} />
      </Group>
    </Group>
  );
}

export function Mouth({ motion: { pose, bite, reach, tickle } }: { motion: ToastMotion }) {
  const closed = useDerivedValue(() => bite.value < 0.48 ? 1 : 0);
  const smile = useDerivedValue(() => 1 - closed.value);
  const grin = useDerivedValue(() => [
    { translateY: 23 }, { scaleX: 1 + reach.value * 0.18 + 0.11 * tickle.value },
    { scaleY: 1 + reach.value * 0.73 + 0.13 * pose.value.jump },
  ]);
  const munch = useDerivedValue(() => [
    { translateY: 25 }, { scaleX: 0.65 + pose.value.chew * 0.52 },
  ]);
  const tongue = useDerivedValue(() => [
    { translateY: 26 }, { scale: pose.value.lick }, { rotate: pose.value.lick * 0.09 },
  ]);
  return (
    <>
      <Group opacity={smile} transform={grin}>
        <Shape d="M-20 -9 Q0 -3 20 -10 C19 20 -16 22 -20 -9Z" fill={ink} width={4.8} />
        <Shape d="M-11 6 Q0 0 11 5 Q2 15 -11 6" fill="#ff7387" />
      </Group>
      <Group opacity={closed} transform={munch}>
        <Stroke d="M-13 -3 Q0 11 13 -3" width={5.5} />
      </Group>
      <Group opacity={smile} transform={tongue}>
        <Shape d="M-10 0 Q-3 2 7 0 C6 18 -18 27 -26 16 Q-30 10 -23 6 Q-16 8 -10 0Z"
          fill="#ff7887" width={3.8} />
        <Stroke d="M-4 5 Q-7 11 -14 12" width={2.7} color="#d34267" />
      </Group>
    </>
  );
}
