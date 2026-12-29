import { Circle, Group } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { cream, Heart, ink, Spark, Stroke } from './ink';
import { bubblePoint, mouth, stage, type Point } from './stage';

export function Bubble({ flight, heart, clock }: {
  flight: SharedValue<number>; heart: boolean; clock: SharedValue<number>;
}) {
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
  return (
    <Group transform={transform} opacity={visible}>
      <Circle cx={8} cy={52} r={6} color={heart ? '#ff96b0' : '#fff793'} />
      <Circle cx={8} cy={52} r={6} color={ink} style="stroke" strokeWidth={3} />
      {heart ? (
        <Group transform={[{ scale: 2.8 }]}><Heart /></Group>
      ) : (
        <Group>
          <Circle cx={0} cy={0} r={39} color="#fff38ad9" />
          <Circle cx={0} cy={0} r={39} color={ink} style="stroke" strokeWidth={4.9} />
          <Stroke d="M-28 -6 Q-24 -23 -8 -28" width={7} color={cream} />
          <Circle cx={-29} cy={4} r={3.7} color={cream} />
          <Stroke d="M13 29 Q25 24 29 14" width={5} color="#ffbd48" />
        </Group>
      )}
    </Group>
  );
}

export function Pop({ at, progress, color }: {
  at: SharedValue<Point>; progress: SharedValue<number>; color: string;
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
          {i % 3 === 0 ? <Spark color={i ? '#ffe461' : color} />
            : <Circle cx={0} cy={0} r={i % 2 ? 4 : 6} color={i % 2 ? color : cream} />}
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
