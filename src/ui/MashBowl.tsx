import { Canvas, Circle, Group, ImageSVG, Oval, vec } from '@shopify/react-native-skia';
import { useRef } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { hitsPerBatch, type Recipe } from '../game/game';
import { fruitArt, ink, paper } from './Art';

type Props = { size: number; recipe: Recipe; hits: number; onHit: () => void };
const positions = [
  [[0.5, 0.5]],
  [[0.33, 0.44], [0.67, 0.56]],
  [[0.34, 0.39], [0.66, 0.39], [0.5, 0.66]],
];
const droplets = Array.from({ length: 12 }, (_, i) => ({
  x: Math.cos(i * Math.PI / 6) * (i % 2 ? 0.19 : 0.26),
  y: Math.sin(i * Math.PI / 6) * (i % 2 ? 0.19 : 0.26),
}));

export function MashBowl({ size, recipe, hits, onHit }: Props) {
  const last = useRef({ x: 0, y: 0, time: 0 });
  const motion = !useReducedMotion();
  const impact = useSharedValue(0);
  const travel = useSharedValue(1);
  const point = useSharedValue({ x: 0, y: 0 });
  const center = size / 2;
  const progress = hits / hitsPerBatch;
  const squash = useDerivedValue(() => [
    { scaleX: 1 + impact.value * 0.12 },
    { scaleY: 1 - impact.value * 0.22 },
  ]);
  const spray = useDerivedValue(() => [
    { translateX: point.value.x },
    { translateY: point.value.y + travel.value ** 2 * size * 0.09 },
    { scale: 0.15 + travel.value },
  ]);
  const opacity = useDerivedValue(() => 1 - travel.value ** 2);

  function squish(x: number, y: number, drag = false) {
    if (Math.hypot(x - center, y - center) > size * 0.49) return;
    const now = Date.now();
    const prev = last.current;
    if (drag && (now - prev.time < 75 || Math.hypot(x - prev.x, y - prev.y) < size / 10)) return;
    last.current = { x, y, time: now };
    if (motion) {
      point.value = { x, y };
      travel.value = 0;
      travel.value = withTiming(1, { duration: 340 });
      impact.value = 1;
      impact.value = withSpring(0, { stiffness: 380, damping: 12 });
    }
    onHit();
  }

  const mash = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    onBegin: e => squish(e.x, e.y),
    onUpdate: e => squish(e.x, e.y, true),
  });
  const fruitSize = size * (recipe.ids.length === 1 ? 0.51 : 0.36) * (1 - progress * 0.65);
  const pool = size * (0.13 + progress * 0.253);

  return (
    <GestureDetector gesture={mash}>
      <View accessible accessibilityRole="button" accessibilityLabel="Squish the fruit"
        accessibilityValue={{ now: hits, min: 0, max: hitsPerBatch }}
        onAccessibilityTap={() => squish(center, center)}
        style={{ width: size, height: size }}>
        <Canvas pointerEvents="none" style={{ flex: 1 }}>
          {[ink, '#ef4788', '#ff93bd', ink, paper, ink, '#ffca94'].map((color, i) => (
            <Circle key={i} cx={center} cy={center} color={color}
              r={size * [0.49, 0.478, 0.453, 0.43, 0.418, 0.389, 0.38][i]} />
          ))}
          <Group transform={squash} origin={vec(center, center)}>
            {hits > 0 && (
              <Group>
                <Circle cx={center} cy={center} r={pool} color={recipe.color} />
                {droplets.map(({ x, y }, i) => (
                  <Oval key={i} x={center + x * pool * 2.8} y={center + y * pool * 2.8}
                    width={size * 0.026} height={size * 0.016} color={i % 3 ? '#ffd088' : paper} />
                ))}
                <Oval x={center - pool * 0.4} y={center - pool * 0.83}
                  width={pool * 0.73} height={pool * 0.14} color="#ffffff" opacity={0.52} />
              </Group>
            )}
            {progress < 1 && recipe.ids.map((id, i) => {
              const [x, y] = positions[recipe.ids.length - 1][i];
              const art = fruitArt[id];
              return (
                <ImageSVG key={id} svg={!hits ? art.rest : hits % 2 ? art.press : art.happy}
                  x={x * size - fruitSize / 2} y={y * size - fruitSize / 2}
                  width={fruitSize} height={fruitSize} />
              );
            })}
          </Group>
          <Group transform={spray} opacity={opacity}>
            {droplets.map(({ x, y }, i) => (
              <Circle key={i} cx={x * size} cy={y * size} r={size * (i % 2 ? 0.02 : 0.032)}
                color={i % 3 === 0 ? '#ffed65' : i % 3 === 1 ? paper : recipe.color} />
            ))}
          </Group>
        </Canvas>
      </View>
    </GestureDetector>
  );
}
