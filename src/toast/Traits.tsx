import { Circle, Group, Oval } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { useDerivedValue } from 'react-native-reanimated';
import { art, cream, ink, Shape, Stroke } from './ink';
import type { ToastMotion } from './motion';
import type { Side } from './stage';

type PartProps = { motion: ToastMotion; side: Side };

// Coronation and the playable crown share one drawing. Coordinates are in
// hundredths of its width, measured from the seat on Toast's crust.
const band = 'M-39 -9Q0 -16 39 -9L37 -2Q0 3 -37 -2Z';
export function GoldCrown({ color = '#ff4f72', reflection }: { color?: string; reflection?: ReactNode }) {
  return (
    <>
      <Shape d="M-35 -6L-42 -38L-23 -26Q-20 -23 -17 -28L0 -53L17 -28Q20 -23 23 -26L42 -38L35 -6Z"
        fill="#ffcf22" width={5.4} />
      <Shape d="M-38 -32L-21 -21L-23 -9L-35 -13Z M19 -22L39 -32L34 -12L21 -11Z" fill="#ff9c19" />
      <Shape d="M-13 -27L0 -48L13 -27L0 -19Z" fill="#fff278" />
      <Shape d="M-19 -19L-3 -43L-8 -23L-14 -17Z M26 -20L36 -27L31 -16L25 -15Z" fill="#fffbd0" />
      <Stroke d="M-35 -21L-34 -17 M5 -37L10 -29" color="#fff9b6" width={3.4} />
      {[-42, 0, 42].map(x => (
        <Group key={x} transform={[{ translateX: x }, { translateY: x === 0 ? -53 : -38 }]}>
          <Circle r={6.1} cx={0} cy={0} color="#ff9a16" />
          <Circle r={5} cx={-0.7} cy={-1} color="#fff16a" />
          <Circle r={6.1} cx={0} cy={0} style="stroke" strokeWidth={4.3} color={ink} />
          <Circle r={1.9} cx={-1.5} cy={-2} color={cream} />
        </Group>
      ))}
      <Shape d="M-39 -12Q0 -19 39 -12Q43 -10 41 -4L40 1Q40 5 35 5Q0 10 -35 5Q-40 5 -40 1L-41 -4Q-43 -10 -39 -12Z"
        fill="#ff9826" width={5} />
      <Shape d={band} fill="#ffeb54" />
      {reflection && <Group clip={art(band)}>{reflection}</Group>}
      <Stroke d="M-35 -7L-29 -8 M18 -9L23 -8" color={cream} width={3.4} />
      {[-25, 25].map(x => (
        <Group key={x}>
          <Circle cx={x} cy={-4} r={4.6} color={ink} />
          <Circle cx={x} cy={-4} r={2.9} color={color} />
          <Circle cx={x - 0.85} cy={-5} r={1.15} color={cream} />
        </Group>
      ))}
      <Shape d="M-12 -17L-5 -24Q0 -28 5 -24L12 -17Q16 -11 12 -5L5 2Q0 6 -5 2L-12 -5Q-16 -11 -12 -17Z"
        fill="#ffd33a" width={4.3} />
      <Shape d="M-9 -14L-3 -20Q0 -23 3 -20L9 -14Q11 -11 9 -8L3 -2Q0 1 -3 -2L-9 -8Q-11 -11 -9 -14Z"
        fill="#d51950" width={2.2} color="#8d2630" />
      <Shape d="M-9 -12L0 -21L9 -12L2 -8L0 -2Z" fill="#ff5976" />
      <Shape d="M-9 -12L0 -21L-1 -12Z" fill="#ffb1b1" />
      <Stroke d="M-5 -13L-2 -16" width={3.3} color={cream} />
    </>
  );
}

export function Crown({ motion: { pose, wobble }, color }: { motion: ToastMotion; color?: string }) {
  const transform = useDerivedValue(() => {
    const { jump, sway } = pose.value;
    const rock = wobble.value * (1 - 0.83 * jump);
    return [
      { translateX: 42 }, { translateY: -101 - Math.abs(rock) * 7 },
      { rotate: 0.19 + sway * 0.06 + rock * 0.38 },
      { scale: 0.94 - jump * 0.08 },
    ];
  });
  return (
    <Group transform={transform}>
      <GoldCrown color={color} />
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
