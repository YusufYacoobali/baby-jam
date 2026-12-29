import { Circle, Group } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { skin } from '../../prototype/art.js';
import { cream, Heart, ink, Spark, Stroke } from './ink';
import { bubblePoint, mouth, stage, type Point } from './stage';

function Pearl({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <>
      <Circle cx={x} cy={y} r={r} color={color} />
      <Circle cx={x} cy={y} r={r} color={ink} style="stroke" strokeWidth={3} />
      <Circle cx={x - r * 0.31} cy={y - r * 0.3} r={r * 0.24} color={cream} />
    </>
  );
}

export function Bubble({ flight, ids, clock }: {
  flight: SharedValue<number>; ids: number[]; clock: SharedValue<number>;
}) {
  const heart = ids.includes(0);
  const grape = ids.includes(3);
  const tints = ['#ff96b0', '#74adff', '#ffac88', '#c085ff', '#fff38a', '#a5ef79'];
  const tint = tints[ids.find(id => id !== 0 && id !== 4) ?? (heart ? 0 : 4)];
  const transform = useDerivedValue(() => {
    const t = flight.value;
    const p = bubblePoint(t);
    const bob = Math.sin(clock.value * 8 * Math.PI);
    return [
      { translateX: p.x }, { translateY: p.y + bob * 5 },
      { rotate: -0.16 + bob * 0.12 },
      { scale: Math.min(1, t * 2.3) * (0.9 + 0.15 * Math.sin(t * Math.PI)) },
    ];
  });
  const visible = useDerivedValue(() => flight.value > 0 ? 1 : 0);
  const tail = useDerivedValue(() => [
    { translateX: -23 }, { translateY: 47 },
    { rotate: Math.sin(clock.value * 12 * Math.PI) * 0.21 },
    { scale: Math.min(1, flight.value * 1.9) },
  ]);
  return (
    <Group transform={transform} opacity={visible}>
      {grape ? (
        <Group transform={tail}>
          <Pearl x={-5} y={0} r={11} color="#bd77ff" />
          <Pearl x={16} y={8} r={8} color="#d697ff" />
          <Pearl x={0} y={23} r={6} color="#ac64eb" />
        </Group>
      ) : <Pearl x={8} y={52} r={6} color={tint} />}
      {heart ? (
        <Group transform={[{ scale: 2.8 }]}><Heart /></Group>
      ) : (
        <Group>
          <Circle cx={0} cy={0} r={39} color={tint + 'e6'} />
          <Circle cx={0} cy={0} r={39} color={ink} style="stroke" strokeWidth={4.9} />
          <Stroke d="M-28 -6 Q-24 -23 -8 -28" width={7} color={cream} />
          <Circle cx={-29} cy={4} r={3.7} color={cream} />
          <Stroke d="M13 29 Q25 24 29 14" width={5} color="#fff393" />
        </Group>
      )}
    </Group>
  );
}

export function Pop({ at, progress, ids }: {
  at: SharedValue<Point>; progress: SharedValue<number>; ids: number[];
}) {
  const wave = useDerivedValue(() => [
    { translateX: at.value.x }, { translateY: at.value.y + progress.value ** 2 * 28 },
    { scale: 0.46 + progress.value * 0.75 },
  ]);
  const opacity = useDerivedValue(() => 1 - progress.value ** 2);
  return (
    <Group transform={wave} opacity={opacity}>
      {Array.from({ length: 9 }, (_, i) => (
        <Group key={i} transform={[{ rotate: i * Math.PI * 2 / 9 }, { translateY: i % 2 ? 40 : 52 }]}>
          {i % 3 === 0 ? <Spark color={skin[ids[(i / 3) % ids.length]]} />
            : <Circle cx={0} cy={0} r={i % 2 ? 4 : 6} color={i % 2 ? skin[ids[i % ids.length]] : cream} />}
        </Group>
      ))}
    </Group>
  );
}

export function Reaction({ bite, color, chunky }: { bite: SharedValue<number>; color: string; chunky: boolean }) {
  const scatter = useDerivedValue(() => [
    { translateX: mouth.x }, { translateY: mouth.y + 170 * bite.value ** 2 },
    { scale: Math.min(1, bite.value * 4) },
  ]);
  const fade = useDerivedValue(() => Math.max(0, 1 - bite.value ** 2 * 4));
  const delight = useDerivedValue(() => {
    const t = Math.max(0, (bite.value - 0.43) / 0.57);
    return [
      { translateX: stage.toast.x }, { translateY: stage.toast.y },
      { scale: 0.82 + t * 0.26 }, { rotate: t * 0.2 - 0.1 },
    ];
  });
  const shine = useDerivedValue(() => Math.max(0, Math.sin(Math.max(0, (bite.value - 0.43) / 0.57) * Math.PI)));
  return (
    <>
      {chunky && (
        <Group transform={scatter} opacity={fade}>
          {[-1, 1].map(side => (
            <Group key={side} transform={[{ scaleX: side }]}>
              <Circle cx={50} cy={13} r={5} color={color} />
              <Circle cx={72} cy={-7} r={3.8} color={cream} />
              <Circle cx={67} cy={33} r={3.7} color={color} />
            </Group>
          ))}
        </Group>
      )}
      <Group transform={delight} opacity={shine}>
        <Group transform={[{ translateX: -130 }, { translateY: -78 }]}><Spark /></Group>
        <Group transform={[{ translateX: 130 }, { translateY: -94 }, { scale: 1.25 }]}><Spark color={cream} /></Group>
        <Group transform={[{ translateX: 148 }, { translateY: -67 }, { scale: 0.57 }]}><Spark /></Group>
        <Group transform={[{ translateX: -122 }, { translateY: 82 }, { scale: 0.77 }]}><Spark color={cream} /></Group>
        <Group transform={[{ translateX: 119 }, { translateY: 72 }]}><Spark /></Group>
      </Group>
    </>
  );
}
