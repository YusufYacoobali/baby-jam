import { Group } from '@shopify/react-native-skia';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { Jar } from '../ui/Art';
import { GameCanvas } from '../ui/GameCanvas';
import { Bubble, Pop, Reaction } from './Effects';
import { Spoon } from './Spoon';
import { Character } from './Toast';
import { fitStage, stage } from './stage';
import { useTasting, type TastingProps } from './useTasting';

export type { ToastEffect, TastingProps } from './useTasting';

const traitLabels = [
  'Make the hearts beat', 'Roll the eyes', 'Curl the moustache',
  'Pull a grape curl', 'Blow a bubble', 'Flap a leaf ear',
];

export function Tasting(props: TastingProps) {
  return <Taste key={props.recipe.key + props.texture} {...props} />;
}

function Taste(props: TastingProps) {
  const { width, height, recipe, texture, crowned } = props;
  const { scale, x, y } = fitStage(width, height);
  const headroom = scale * 26;
  const { face, displayFace, motion, gesture, spoon, flight, poppedAt, pop, activate } = useTasting(props);
  const { jar, toast } = stage;
  const chunky = texture === 'chunky';
  const jarProps = { recipe, texture, size: jar.size * scale };
  const actions = [
    { name: 'activate', label: 'Feed Toast' },
    ...(face?.ids ?? []).map(id => ({ name: String(id), label: traitLabels[id] })),
    ...(face?.ids.includes(4) ? [{ name: 'bubble', label: 'Pop the bubble' }] : []),
    ...(crowned ? [{ name: 'crown', label: 'Shuffle faces' }] : []),
  ];
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ width, height }} accessible focusable accessibilityRole="button"
        accessibilityLabel={'Feed Toast ' + recipe.name}
        accessibilityHint="Drag the spoon or tap Toast to offer a bite."
        accessibilityActions={actions}
        onKeyDown={event => {
          const { key, repeat } = event.nativeEvent;
          if (key !== 'Enter' && key !== ' ') return;
          event.preventDefault();
          if (!repeat) activate('toast');
        }}
        onAccessibilityTap={() => activate('toast')}
        onAccessibilityAction={event => {
          const name = event.nativeEvent.actionName;
          if (name === 'activate') activate('toast');
          else if (name === 'bubble' || name === 'crown') activate(name);
          else if (face?.ids.includes(Number(name))) activate(Number(name));
        }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: y + jar.y * scale, left: x + jar.x * scale }}>
          <View style={{
            position: 'absolute', bottom: -scale, left: scale * 6, width: scale * 117,
            height: scale * 15, borderRadius: 90 * scale, backgroundColor: '#9b463537',
          }} />
          <Jar {...jarProps} />
        </View>
        <GameCanvas top={-headroom} width={width} height={height + headroom}>
          <Group transform={[{ translateX: x }, { translateY: y + headroom }, { scale }]}>
            <Group transform={[{ translateX: toast.x }, { translateY: toast.y }]}>
              <Character motion={motion} recipe={displayFace} crowned={crowned} />
            </Group>
            <Reaction bite={motion.bite} chunky={chunky} color={recipe.color} />
            <Spoon {...spoon} chunky={chunky} recipe={recipe} />
            <Bubble flight={flight} ids={(face ?? recipe).ids} clock={motion.clock} />
            <Pop at={poppedAt} progress={pop} ids={(face ?? recipe).ids} />
          </Group>
        </GameCanvas>
      </View>
    </GestureDetector>
  );
}
