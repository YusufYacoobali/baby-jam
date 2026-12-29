import { Circle, Group, Oval, Path, RoundedRect, usePathValue } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useDerivedValue, withTiming } from 'react-native-reanimated';
import { cream, ink, Shape, Stroke } from './ink';
import type { ToastMotion } from './motion';
import { smears, type ToastMode } from './stage';

type Props = { motion: ToastMotion; color: string };

// Bright highlights and the darker lower edge give the jam a little thickness.
const spread = 'M-79 -55 C-84 -76 -60 -90 -38 -82 Q-16 -76 -1 -84 Q18 -92 40 -84 C64 -83 84 -76 82 -60 Q82 -45 66 -46 C52 -49 60 -31 48 -32 C37 -32 47 -48 32 -50 Q12 -56 -8 -49 C-21 -42 -34 -55 -45 -49 Q-53 -45 -54 -37 C-58 -28 -68 -34 -66 -42 Q-66 -50 -72 -49 Q-78 -49 -79 -55Z';

export function Glaze({ motion: { bloom }, color }: Props) {
  const scale = useDerivedValue(() => [
    { translateY: -68 }, { scaleX: bloom.value }, { scaleY: bloom.value * 0.87 }, { translateY: 65 },
  ]);
  return (
    <Group transform={scale}>
      <Shape d={spread} fill={color} width={3.8} color="#7c2c2580" />
      <Shape d="M-73 -59 C-70 -76 -49 -79 -20 -74 Q6 -79 32 -79 Q65 -78 73 -61 C53 -67 22 -56 0 -60 Q-22 -64 -47 -60 Q-66 -55 -73 -59Z" fill="#ffffff35" />
      <Stroke d="M-66 -66 Q-60 -75 -46 -74 M-37 -72 L-34 -71 M11 -77 Q21 -79 30 -76"
        color="#fff5dd" width={4.8} />
      <Circle cx={59} cy={-62} r={3.2} color="#ffffff9b" />
      <Circle cx={-60} cy={-40} r={2.4} color="#ffffff9b" />
      <Circle cx={4} cy={-61} r={2.2} color="#790b463e" />
    </Group>
  );
}

export function PaintedJam({ motion: { dabs }, color }: Props) {
  // A single winding path keeps overlapping brush strokes the same colour.
  // Rebuild only on new touches, never on the breathing animation clock.
  const path = usePathValue(builder => {
    'worklet';
    for (const dot of dabs.value) builder.addCircle(dot.x, dot.y, 23);
  });
  useEffect(() => {
    // CanvasKit leaves paths passed in via props to the caller. Free each
    // superseded brush path as soon as its replacement reaches the web canvas.
    if (Platform.OS !== 'web') return;
    let previous = path.value;
    const listener = -1;
    path.addListener(listener, next => {
      if (previous !== next) previous.dispose();
      previous = next;
    });
    return () => path.removeListener(listener);
  }, [path]);
  return (
    <>
      <Path path={path} color={color + '97'} />
      <Group clip={path}>
        <Stroke d="M-57 -19 Q-60 -4 -58 1 M-54 39 Q-51 56 -34 57 M27 -34 Q45 -38 55 -31 M28 54 L44 49"
          color="#fff8dc84" width={4} />
        <Circle cx={-46} cy={-29} r={2.1} color={cream} />
        <Circle cx={51} cy={40} r={3.4} color="#fff8dcb7" />
        <Circle cx={-26} cy={49} r={2.4} color={cream} />
        <Circle cx={11} cy={-50} r={2} color="#fff8dc92" />
      </Group>
    </>
  );
}

function Spot({ motion: { bloom, stains, clock }, i, color }: Props & { i: number }) {
  const visible = useDerivedValue(() =>
    withTiming((stains.value & (1 << i)) !== 0 ? 1 : 0, { duration: 162 }));
  const move = useDerivedValue(() => {
    const spot = smears[i];
    return [
      { translateX: spot.x }, { translateY: spot.y },
      { scale: visible.value * bloom.value * (i === 2 ? 0.72 : 1) },
      { rotate: i === 0 ? -0.23 : i === 1 ? 0.28 : -0.14 },
    ];
  });
  const drip = useDerivedValue(() => [
    { translateX: i === 1 ? 5 : -6 }, { translateY: 3 },
    { scaleY: i === 2 ? 0.35 : 0.69 + Math.sin(4 * clock.value * Math.PI + i * 2) * 0.27 },
  ]);
  return (
    <Group transform={move}>
      <Group transform={drip}>
        <Shape d="M-9 0 C-3 6 -10 24 -1 24 C9 24 2 7 10 0Z" fill={color} width={2.1} color="#72254275" />
        <Circle cx={-2.2} cy={17} r={1.8} color={cream} />
      </Group>
      <Shape d={i === 0
        ? 'M-19 -2 Q-18 -11 -7 -10 Q4 -12 17 -5 Q24 0 12 5 Q5 7 -4 9 C-13 12 -22 5 -19 -2Z'
        : 'M-18 -4 Q-14 -10 -6 -7 C4 -5 9 -13 17 -5 Q23 2 13 6 C5 12 -24 9 -18 -4Z'}
        fill={color} width={2.2} color="#72254275" />
      <Stroke d="M-11 3 Q-4 6 6 3" color={color} width={10} />
      <Stroke d={i === 0 ? 'M-12 -3 Q-10 -6 -4 -6 M3 -5 L4 -5' : 'M4 -3 Q8 -6 12 -4 M-7 -2 L-6 -2'}
        color={cream} width={3.1} />
      <Circle cx={i % 2 ? 22 : -20} cy={-12} r={3.6} color={color} />
    </Group>
  );
}

export function Smudges(props: Props) {
  return smears.map((_, i) => <Spot key={i} {...props} i={i} />);
}

export function Tool({ motion: { rubbing, touch, side }, mode, color }: Props & { mode: ToastMode }) {
  const at = useDerivedValue(() => [
    { translateX: touch.value.x }, { translateY: touch.value.y },
    { scale: rubbing.value }, { rotate: mode === 0 ? 0.68 : 0.21 * side.value },
  ]);
  return (
    <Group transform={at}>
      {mode === 0 ? (
        <>
          <Shape d="M-7 -23 L-9 -58 C-9 -75 9 -75 9 -58 L7 -23Z" fill="#ffb74b" width={3.6} />
          <Stroke d="M-4 -59 V-43" width={3.3} color="#ffdf91" />
          <Circle cx={0} cy={-61} r={2.6} color={ink} />
          <Shape d="M-13 -23 L-17 3 Q0 11 17 3 L13 -23Z" fill="#ffeaab" width={3.6} />
          <Stroke d="M-8 -19 L-9 -3 M5 -19 L5 -2" color="#e39332" width={3} />
          <Shape d="M-17 -4 Q-11 -10 -3 -6 Q9 -2 16 -7 L17 3 Q0 11 -17 3Z" fill={color} width={2.4} />
          <RoundedRect x={-15} y={-29} width={30} height={11} r={4} color="#a0ddeb" />
          <RoundedRect x={-15} y={-29} width={30} height={11} r={4} style="stroke" strokeWidth={3.6} color={ink} />
        </>
      ) : (
        <>
          <RoundedRect x={-28} y={-30} width={59} height={55} r={9} color="#78c0d7" />
          <RoundedRect x={-28} y={-30} width={59} height={55} r={9} style="stroke" strokeWidth={3.6} color={ink} />
          <RoundedRect x={-30} y={-34} width={58} height={52} r={8} color={cream} />
          <Stroke d="M-17 -32 V17 M-28 6 H26 M-11 -32 V17 M-28 0 H26" width={3.1} color="#74d8e6" />
          <RoundedRect x={-30} y={-34} width={58} height={52} r={8} style="stroke" strokeWidth={3.6} color={ink} />
          <Oval x={4} y={-22} width={13} height={9} color={color} />
          <Circle cx={19} cy={-11} r={2} color={color} />
        </>
      )}
    </Group>
  );
}
