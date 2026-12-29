import { Circle, Group, RoundedRect } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { skin } from '../../prototype/art.js';
import type { Recipe } from '../game/game';
import { cream, ink, Spark } from './ink';
import type { ToastMotion } from './motion';
import { mouth, stage } from './stage';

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

type SugarProps = { motion: ToastMotion; recipe: Recipe };

function Sprinkle({ i, motion: { confetti, side, streak }, recipe }: SugarProps & { i: number }) {
  const direction = i % 2 === 0 ? -1 : 1;
  const index = Math.floor(i / 2);
  const color = [recipe.color, cream, '#ffd836', skin[recipe.ids[0]], '#ff7390', '#80e4e4'][index % 6];
  const spin = useDerivedValue(() => {
    const t = Math.max(0, Math.min(1, confetti.value * 1.15 - 0.018 * index));
    const arc = Math.sin(Math.PI * t);
    const dx = 86 + index % 3 * 13 + (24 + index % 2 * 10) * (1 - (1 - t) ** 3) + 12 * arc;
    const dy = -83 + index * 21 - arc * (36 + (index + 1) % 3 * 9 + streak.value * 3) + t * t * 95;
    return [
      { translateX: stage.toast.x + direction * dx },
      { translateY: stage.toast.y + dy },
      { rotate: index * 2.32 + t * 6 * side.value },
      { scale: Math.min(1, arc * 1.55) * (i % 5 === 0 ? 0.77 : 1) },
    ];
  });
  return (
    <Group transform={spin}>
      {i % 5 === 0 ? <Spark color={color} /> : (
        <>
          <RoundedRect x={-7} y={-3.5} width={14} height={7} r={3.5} color={color} />
          <RoundedRect x={-7} y={-3.5} width={14} height={7} r={3.5}
            color={ink} style="stroke" strokeWidth={1.8} />
        </>
      )}
    </Group>
  );
}

export function Sprinkles(props: SugarProps) {
  const { confetti } = props.motion;
  const visible = useDerivedValue(() => confetti.value < 1 ? 1 : 0);
  return (
    <Group opacity={visible}>
      {Array.from({ length: 16 }, (_, i) => <Sprinkle {...props} key={i} i={i} />)}
    </Group>
  );
}
