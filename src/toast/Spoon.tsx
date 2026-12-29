import { Circle, Group, Oval } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { Recipe } from '../game/game';
import { skin } from '../../prototype/art.js';
import { cream, ink, Shape, Spark, Stroke } from './ink';
import { mouth, type Point } from './stage';

type SpoonProps = {
  position: SharedValue<Point>;
  lift: SharedValue<number>;
  loaded: SharedValue<number>;
  hint: SharedValue<number>;
  bite: SharedValue<number>;
  recipe: Recipe;
  chunky: boolean;
};

function Jam({ recipe, chunky }: Pick<SpoonProps, 'recipe' | 'chunky'>) {
  return (
    <>
      <Shape d="M-35 0 C-35 -14 -27 -18 -17 -18 Q-12 -31 1 -28 Q17 -27 19 -15 Q30 -14 30 -2 Q2 13 -35 0Z"
        fill={recipe.color} width={3.8} />
      <Stroke d="M-26 -10 L-22 -12 M-11 -17 Q-9 -22 -3 -22" width={4.4} color="#fff4e8" />
      {chunky ? (
        <>
          {[-14, 3, 15].map((x, i) => (
            <Group key={i} transform={[
              { translateX: x }, { translateY: i === 1 ? -14 : -7 }, { rotate: i * 1.5 },
            ]}>
              <Circle cx={0} cy={0} r={6} color={skin[recipe.ids[i % recipe.ids.length]]} />
              <Circle cx={0} cy={0} r={6} style="stroke" strokeWidth={1.8} color={ink} />
              <Circle cx={-1.8} cy={-2.5} r={1.5} color={cream} />
            </Group>
          ))}
        </>
      ) : (
        <Stroke d="M-18 -5 Q-10 -13 0 -9 Q13 -6 19 -10" width={3} color="#fffbee9e" />
      )}
    </>
  );
}

export function Spoon({ position, lift, loaded, hint, bite, recipe, chunky }: SpoonProps) {
  const handle = useDerivedValue(() => [
    { translateX: position.value.x + hint.value * 3 },
    { translateY: position.value.y - hint.value * 21 },
    { rotate: 0.3 + lift.value * 0.27 + hint.value * 0.08 },
    { scale: 1 - lift.value * 0.15 + hint.value * 0.055 },
  ]);
  const shadow = useDerivedValue(() => [
    { translateX: position.value.x + 45 }, { translateY: 410 },
    { scale: 1 - lift.value * 0.32 - hint.value * 0.11 },
  ]);
  const scoop = useDerivedValue(() => [
    { scaleX: Math.min(1, loaded.value * 1.6) }, { scaleY: loaded.value },
  ]);
  const flash = useDerivedValue(() => [
    { translateX: 245 }, { translateY: 312 }, { rotate: hint.value }, { scale: hint.value },
  ]);
  const stretch = useDerivedValue(() => {
    const dx = position.value.x - mouth.x;
    const dy = position.value.y - mouth.y;
    return [
      { translateX: mouth.x }, { translateY: mouth.y },
      { rotate: -Math.atan2(dx, dy) }, { scaleY: Math.hypot(dx, dy) * 0.01 },
    ];
  });
  const sticky = useDerivedValue(() => bite.value < 0.4 ? 1 : 0);

  return (
    <>
      <Group transform={shadow}>
        <Oval x={-85} y={-8} width={170} height={18} color="#9b463537" />
      </Group>
      {!chunky && (
        <Group transform={stretch} opacity={sticky}>
          <Shape d="M-8 0 Q1 48 -5 100 H5 Q-1 51 8 0Z" fill={recipe.color} />
          <Stroke d="M-3 8 L-1 37" width={1.9} color={cream} />
        </Group>
      )}
      <Group transform={handle}>
        <Shape d="M26 -8 Q67 -8 120 -17 C160 -23 162 22 121 18 Q70 10 26 9Z" fill="#cae4e7" width={5} />
        <Stroke d="M32 -3 H58" color={cream} width={5} />
        <Shape d="M65 -13 Q99 -16 126 -21 C158 -25 163 24 127 22 Q93 18 65 14Z" fill="#ffd536" width={5} />
        <Shape d="M68 5 Q128 17 143 1 Q141 22 120 19 L68 11Z" fill="#ffab22" />
        <Stroke d="M76 -7 L104 -10 M112 -11 L115 -12" width={4.8} color="#fff4a1" />
        <Circle cx={129} cy={0} r={8} color="#ff7896" />
        <Circle cx={129} cy={0} r={8} style="stroke" strokeWidth={3} color={ink} />
        <Circle cx={127} cy={-2} r={2.5} color={cream} />
        <Shape d="M-45 -5 C-43 -26 24 -26 34 -6 Q36 22 -4 21 Q-40 21 -45 -5Z" fill="#fbfff2" width={5} />
        <Group transform={scoop}>
          <Jam recipe={recipe} chunky={chunky} />
        </Group>
        <Shape d="M-44 -4 Q-12 9 34 -6 Q35 22 -3 22 Q-38 22 -44 -4Z" fill="#c1e7ee" width={5} />
        <Stroke d="M-30 5 Q-21 12 -9 11" color={cream} width={5.5} />
        <Circle cx={0} cy={11} r={2.8} color={cream} />
      </Group>
      <Group transform={flash}><Spark /></Group>
    </>
  );
}
