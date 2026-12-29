import { Group } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Jar } from '../ui/Art';
import { GameCanvas } from '../ui/GameCanvas';
import { Arrival } from '../ui/Motion';
import { Reaction, Sprinkles } from './Effects';
import { Spoon } from './Spoon';
import { Character } from './Toast';
import { fitStage, stage } from './stage';
import { useTasting, type TastingProps } from './useTasting';

export type { ToastEffect, TastingProps } from './useTasting';

const playLabels = ['Paint with jam', 'Wipe away a jam spot', 'Bounce with Toast'];
const instructions = [
  'Move a finger across Toast to spread jam.',
  'Wipe the three jam spots with your finger.',
  'Tap Toast to bounce or swipe sideways to dance.',
];

export function Tasting(props: TastingProps) {
  return <Taste key={props.recipe.key + props.texture} {...props} />;
}

function ServedJar({ width, height, recipe, texture, jarStart, label }: Pick<TastingProps,
  'width' | 'height' | 'recipe' | 'texture' | 'jarStart' | 'label'>) {
  const { scale, x, y } = fitStage(width, height);
  const size = stage.jar.size * scale;
  const top = y + stage.jar.y * scale;
  const left = x + stage.jar.x * scale;
  const dx = jarStart ? jarStart.x - left - size / 2 : 0;
  const dy = jarStart ? jarStart.y - top - size / 2 : 0;
  const ratio = jarStart ? jarStart.size / size : 1;
  const animated = !useReducedMotion() && !!jarStart;
  const flight = useSharedValue(animated ? 0 : 1);
  useEffect(() => {
    if (animated) flight.value = withTiming(1, { duration: 535, easing: Easing.linear });
  }, [flight, animated]);
  const hop = useAnimatedStyle(() => {
    // Squash under the lid, jump to the spoon, then land on the same baseline.
    const t = flight.value;
    const step = Math.min(1, Math.max(0, (t - 0.16) / 0.68));
    const back = 1 - step;
    const arc = Math.sin(step * Math.PI);
    const squash = Math.sin(Math.min(1, Math.min(t, 1 - t) / 0.16) * Math.PI);
    const zoom = 1 + (ratio - 1) * back;
    return {
      transform: [
        { translateX: dx * back * back },
        { translateY: dy * back * back + size * (0.062 * squash - 0.53 * arc) },
        { rotate: (-13 * arc + squash * 2) + 'deg' },
        { scaleX: zoom * (1 + squash * 0.09 - arc * 0.045) },
        { scaleY: zoom * (1 - squash * 0.115 + arc * 0.06) },
      ],
    };
  });
  const shade = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (flight.value - 0.44) * 2.5)),
    transform: [{ scaleX: 0.68 + flight.value * 0.32 }],
  }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top, left }}>
      <Animated.View style={[{
        position: 'absolute', bottom: -scale, left: scale * 6, width: scale * 117,
        height: scale * 15, borderRadius: 90 * scale, backgroundColor: '#9b463537',
      }, shade]} />
      <Animated.View style={hop}><Jar recipe={recipe} texture={texture} size={size} label={label} /></Animated.View>
    </View>
  );
}

function Taste(props: TastingProps) {
  const { width, height, recipe, texture, crowned, mode = 0 } = props;
  const { scale, x, y } = fitStage(width, height);
  const headroom = scale * 37;
  const { face, motion, gesture, spoon, activate } = useTasting(props);
  const { toast } = stage;
  const chunky = texture === 'chunky';
  const actions = [
    { name: 'activate', label: 'Feed Toast' },
    ...(face ? [{ name: 'play', label: playLabels[mode] }] : []),
    ...(crowned ? [{ name: 'crown', label: 'Shuffle jam colours' }] : []),
  ];
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible focusable accessibilityRole="button"
        accessibilityLabel={'Feed Toast ' + recipe.name}
        accessibilityHint={face ? instructions[mode] + ' Tap the spoon for another bite.'
          : 'Drag the spoon or tap Toast to offer a bite.'}
        accessibilityActions={actions}
        onKeyDown={event => {
          const { key, repeat } = event.nativeEvent;
          if (key !== 'Enter' && key !== ' ' && !(crowned && key === 'c')) return;
          event.preventDefault();
          if (!repeat) activate(key === 'c' ? 'crown' : key === ' ' && face ? 'play' : 'toast');
        }}
        onAccessibilityTap={() => activate('toast')}
        onAccessibilityAction={event => {
          const name = event.nativeEvent.actionName;
          if (name === 'activate') activate('toast');
          else if (name === 'play' || name === 'crown') activate(name);
        }}>
        <ServedJar width={width} height={height} recipe={recipe} texture={texture} jarStart={props.jarStart} label={props.label} />
        <Arrival from={44} scale={0.84} style={{ width, height }}>
          <GameCanvas top={-headroom} width={width} height={height + headroom}>
            <Group transform={[{ translateX: x }, { translateY: y + headroom }, { scale }]}>
              {face && <Sprinkles motion={motion} recipe={face} />}
              <Group transform={[{ translateX: toast.x }, { translateY: toast.y }]}>
                <Character motion={motion} recipe={face} crowned={crowned} mode={mode} interactive />
              </Group>
              <Reaction bite={motion.bite} chunky={chunky} color={recipe.color} />
              <Spoon {...spoon} chunky={chunky} recipe={recipe} />
            </Group>
          </GameCanvas>
        </Arrival>
      </View>
    </GestureDetector>
  );
}
