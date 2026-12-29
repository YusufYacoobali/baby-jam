import { Circle, Group, Oval } from '@shopify/react-native-skia';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Easing, useDerivedValue, withSpring, withTiming } from 'react-native-reanimated';
import { recipes, type Recipe } from '../game/game';
import { GameCanvas } from '../ui/GameCanvas';
import { Cheek, Crown, Eye, Hair, Leaf, Mouth, TraitHint, Whisker } from './Traits';
import { Shape, Stroke } from './ink';
import { useToastMotion, type ToastMotion } from './motion';
import { shuffleIndex, stage, type Side } from './stage';

const crust = 'M-92 -23 C-137 -68 -79 -129 -16 -101 Q15 -119 57 -103 C98 -100 133 -57 91 -22 L91 68 Q91 95 64 95 H-65 Q-92 95 -92 68Z';
const crumb = 'M-75 -28 C-113 -64 -78 -98 -34 -87 Q-17 -82 -6 -89 Q10 -98 40 -91 Q52 -87 65 -86 C98 -83 102 -48 74 -29 L74 57 Q74 78 55 78 H-54 Q-75 78 -75 57Z';
const sides = [-1, 1] as const;

function Bread() {
  return (
    <>
      <Group transform={[{ translateY: 11 }]}>
        <Shape d={crust} fill="#c96b38" width={7} />
      </Group>
      <Shape d={crust} fill="#f7ab4e" width={7.5} />
      <Stroke d="M-99 -62 Q-95 -83 -73 -91 M-64 -94 L-60 -94" width={5} color="#ffcf72" />
      <Shape d={crumb} fill="#ffe8ab" width={4} color="#db863b" />
      {[
        [-59, -65, 4.3], [-51, -74, 2.9], [-46, -57, 2.7], [24, -69, 2.6],
        [63, -54, 3.4], [-60, 53, 3.1], [48, 58, 3.6], [59, 53, 2.2],
      ].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} color="#efc173" />)}
    </>
  );
}

function Limb({ side, motion: { pose, reach } }: { side: Side; motion: ToastMotion }) {
  const wave = useDerivedValue(() => [
    { translateX: 83 * side }, { translateY: 40 }, { scaleX: side },
    { rotate: pose.value.breathe * 0.075 + side * 0.15 * pose.value.sway - 0.37 * pose.value.jump + 0.34 * reach.value },
  ]);
  const kick = useDerivedValue(() => [
    { translateX: 33 * side }, { translateY: 97 }, { scaleX: side },
    { rotate: -0.48 * pose.value.jump - side * 0.15 * pose.value.chew },
  ]);
  return (
    <>
      <Group transform={wave}>
        <Shape d="M-4 5 Q22 18 39 -10 C51 -32 29 -41 26 -29 Q21 -9 -2 -14Z" fill="#ffaf55" width={6.5} />
      </Group>
      <Group transform={kick}>
        <Shape d="M-2 0 Q-3 27 16 24 C42 20 12 10 11 2Z" fill="#ce733c" width={6} />
      </Group>
    </>
  );
}

type ToonProps = {
  recipe?: Recipe;
  crowned?: boolean;
};

export function Character({ recipe, crowned, motion }: ToonProps & { motion: ToastMotion }) {
  const { pose, gaze } = motion;
  const ids = recipe?.ids ?? [];
  const tilt = useDerivedValue(() => {
    const { lift, stretch, tilt } = pose.value;
    return [
      { translateY: stage.toast.pivot - lift }, { rotate: tilt }, { scaleY: stretch },
      { scaleX: 1.84 - stretch * 0.84 }, { translateY: -stage.toast.pivot },
    ];
  });
  const ground = useDerivedValue(() => [
    { translateY: 125 }, { scaleX: 1 - pose.value.jump * 0.18 },
    { scaleY: 1 - pose.value.jump * 0.27 },
  ]);
  const glance = useDerivedValue(() => [
    { translateX: gaze.value.x * 8 }, { translateY: gaze.value.y * 6 },
  ]);
  return (
    <>
      <Group transform={ground}>
        <Oval x={-96} y={-11} width={192} height={24} color="#a23d3442" />
      </Group>
      <Group transform={tilt}>
        {sides.map(side => <Limb key={side} side={side} motion={motion} />)}
        <Bread />
        {ids.includes(5) && sides.map(side => <Leaf key={side} side={side} motion={motion} />)}
        {ids.includes(3) && <Hair motion={motion} />}
        {crowned && <Crown motion={motion} />}
        <Group transform={glance}>
          {sides.map(side => (
            <Group key={side}>
              <Cheek side={side} motion={motion} berry={ids.includes(0)} />
              <Eye side={side} motion={motion} blue={ids.includes(1)} />
            </Group>
          ))}
          <Mouth motion={motion} lemon={ids.includes(4)} peach={ids.includes(2)} jam={recipe?.color} />
          {ids.includes(2) && sides.map(side => (
            <Whisker key={side} side={side} motion={motion} berry={ids.includes(0)} />
          ))}
          {!!recipe && <TraitHint motion={motion} />}
        </Group>
      </Group>
    </>
  );
}

// A small onlooker for the counter, sharing all the artwork and idle animation.
export function Toast({ size, recipe, crowned, watchBowl, onPress, onShuffle }: ToonProps & {
  size: number; watchBowl?: boolean; onPress?: () => void; onShuffle?: (face: Recipe) => void;
}) {
  const motion = useToastMotion(true, watchBowl);
  const [shuffled, setShuffled] = useState<Recipe>();
  const face = crowned ? shuffled ?? recipe : recipe;
  const scale = size / (crowned ? 319 : 296);
  const pad = size * 0.15; // headroom for the crown as Toast jumps
  const art = (
    <GameCanvas top={-pad} left={-pad} width={size + 2 * pad} height={size + 2 * pad}>
      <Group transform={[
        { translateX: pad + size * 0.5 }, { translateY: pad + size * (crowned ? 0.537 : 0.5) }, { scale },
      ]}>
        <Character recipe={face} crowned={crowned} motion={motion} />
      </Group>
    </GameCanvas>
  );
  const box = { width: size, height: size };
  if (!onPress && !(crowned && onShuffle)) return <View pointerEvents="none" style={box}>{art}</View>;

  function play() {
    if (crowned) {
      const next = recipes[shuffleIndex(face?.index ?? -1, recipes.length, Math.random())];
      setShuffled(next);
      onShuffle?.(next);
      if (!motion.still) {
        motion.wobble.value = 1;
        motion.wobble.value = withSpring(0, { damping: 7, stiffness: 245, mass: 0.72 });
      }
    }
    if (!motion.still) {
      motion.bite.value = 0.27;
      motion.bite.value = withTiming(1, { duration: 550, easing: Easing.linear });
      motion.lick.value = 0.12;
      motion.lick.value = withTiming(1, { duration: 800, easing: Easing.linear });
    }
    onPress?.();
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={crowned ? 'Shuffle Toast’s face' : 'Play with Toast'} style={box} hitSlop={5}
      onPress={play}
      onPressIn={() => { if (motion.still) motion.lick.value = 0.68; }}
      onPressOut={() => { if (motion.still) motion.lick.value = 0; }}>
      {art}
    </Pressable>
  );
}
