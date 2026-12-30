import { Circle, Group, Oval } from '@shopify/react-native-skia';
import { useDerivedValue, type DerivedValue, type SharedValue } from 'react-native-reanimated';
import { GameCanvas } from '../ui/GameCanvas';
import { crownImpact, crownPose, heroPose, type CoronationLayout } from '../ui/coronationMotion';
import { Character } from './Toast';
import { GoldCrown } from './Traits';
import { cheeringArm, coronationAct } from './coronationAct';
import { cream, ink, Shape, Stroke } from './ink';
import type { Side } from './stage';

type Props = { path: CoronationLayout; clock: SharedValue<number>; color: string; reduced: boolean };
type Act = DerivedValue<ReturnType<typeof coronationAct>>;
const sides = [-1, 1] as const;
const twinkle = 'M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10Z';

function Cheer({ side, act }: { side: Side; act: Act }) {
  const hand = useDerivedValue(() => {
    const { x, y, angle, scale } = cheeringArm(side, act.value);
    return [
      { translateX: x }, { translateY: y }, { scaleX: side }, { rotate: angle }, { scale },
    ];
  });
  const foot = useDerivedValue(() => [
    { translateX: side * 34 }, { translateY: 97 + 4 * act.value.jump }, { scaleX: side },
    { rotate: -(0.46 + side * 0.21) * act.value.jump },
  ]);
  return (
    <>
      <Group transform={hand}>
        <Shape d="M-4 7Q41 14 54 -27C62 -57 38 -61 34 -43Q30 -13 -1 -15Z" fill="#ffad50" width={6.7} />
        <Stroke d="M41 -40L42 -43" color="#ffe18d" width={4.5} />
      </Group>
      <Group transform={foot}>
        <Shape d="M-2 0 Q-3 27 16 24 C42 20 12 10 11 2Z" fill="#ce733c" width={6} />
      </Group>
    </>
  );
}

function StarryEye({ side, act }: { side: Side; act: Act }) {
  const cheek = useDerivedValue(() => [
    { translateX: side * 52 }, { translateY: 10 }, { rotate: -side * 0.13 },
    { scale: 0.79 + 0.24 * act.value.grin + 0.12 * act.value.press },
  ]);
  const eye = useDerivedValue(() => {
    const { lookX, lookY, gasp, joy } = act.value;
    return [
      { translateX: side * 38 + lookX * 4 }, { translateY: -19 + lookY * 5 },
      { scale: 0.85 + 0.15 * gasp + 0.09 * joy },
    ];
  });
  const open = useDerivedValue(() => act.value.blink < 0.57 ? 1 : 0);
  const close = useDerivedValue(() => 1 - open.value);
  const whites = useDerivedValue(() => act.value.watch * 0.93);
  const pupil = useDerivedValue(() => [
    { translateX: act.value.lookX * 3.7 }, { translateY: act.value.lookY * 4.6 },
  ]);
  const sparkle = useDerivedValue(() => [
    { translateX: 3 + act.value.lookX * 2 }, { translateY: -4.6 + act.value.lookY * 1.5 },
    { rotate: 0.28 * act.value.wave }, { scale: 0.42 + 0.29 * act.value.grin },
  ]);
  const arch = useDerivedValue(() => [
    { translateX: side * 40 }, { translateY: -46 + act.value.lookY * 9 + act.value.press * 7 },
    { scaleX: side }, { rotate: 0.22 * act.value.gasp - 0.31 * act.value.joy },
  ]);
  return (
    <>
      <Group transform={cheek}>
        <Oval x={-17} y={-9.7} width={34} height={19.4} color="#ff9478" />
        <Oval x={-11} y={-5.6} width={8} height={4.1} color="#ffd3af" />
        <Stroke d="M-1 4L2 0M5 4L8 0" width={2.4} color="#e96863" />
      </Group>
      <Group transform={arch}><Stroke d="M-7 0 Q0 -6 7 -1" width={4.1} color="#8f4734" /></Group>
      <Group transform={eye}>
        <Group opacity={open}>
          <Group opacity={whites}>
            <Oval x={-16.5} y={-19.5} width={33} height={39} color={cream} />
          </Group>
          <Group transform={pupil}>
            <Oval x={-13} y={-17} width={26} height={34} color={ink} />
            <Shape d="M-10 6 Q-1 12 10 5 Q0 23 -10 6Z" fill="#965044" />
            <Circle cx={-5.1} cy={3.1} r={2.3} color={cream} />
            <Group transform={sparkle}><Shape d={twinkle} fill={cream} /></Group>
          </Group>
        </Group>
        <Group opacity={close}>
          <Stroke d="M-11 2 Q0 -13 11 2" width={6.4} />
        </Group>
      </Group>
    </>
  );
}

function Delight({ act }: { act: Act }) {
  const seated = useDerivedValue(() => act.value.shade);
  const face = useDerivedValue(() => [
    { translateX: 5 * act.value.lookX }, { translateY: 7 * act.value.lookY - 3 * act.value.jump },
  ]);
  const smile = useDerivedValue(() => {
    const { grin, gasp, press, joy } = act.value;
    return [
      { translateY: 22 - press * 3 },
      { scaleX: 0.32 + 0.07 * gasp + 0.49 * grin + 0.16 * joy },
      { scaleY: 0.53 + 0.22 * gasp - 0.42 * press + 0.3 * grin },
    ];
  });
  return (
    <>
      <Group opacity={seated}>
        <Stroke d="M-45 -98 Q3 -85 58 -93" color="#9f4c28a6" width={7.5} />
      </Group>
      <Group transform={face}>
        {sides.map(side => <StarryEye key={side} side={side} act={act} />)}
        <Group transform={smile}>
          <Shape d="M-26 -10Q-28 -15 -20 -14Q0 -10 20 -14Q28 -15 26 -10C24 29 -21 32 -26 -10Z"
            fill={ink} width={4.5} />
          <Shape d="M-17 8Q-2 -2 17 7Q2 26 -17 8Z" fill="#ff7888" />
          <Stroke d="M-9 8Q-5 6 0 7" color="#ffb6ad" width={3.3} />
        </Group>
      </Group>
    </>
  );
}

// Render a single crown all the way from the shelf. Its seat follows the
// animated crust, independently of the bread's squash and stretch.
export function CoronationToast({ path, clock, color, reduced }: Props) {
  const { cx, cy, scale, width, height } = path;
  const time = useDerivedValue(() => reduced ? 3100 : clock.value);
  const pose = useDerivedValue(() => heroPose(time.value));
  const crown = useDerivedValue(() => crownPose(time.value, path));
  const act = useDerivedValue(() => {
    const direction = (crown.value.x - cx) / (scale * 36) - pose.value.tilt * 1.8;
    return coronationAct(time.value - crownImpact, direction, pose.value.jump);
  });
  const shadow = useDerivedValue(() => act.value.ground);
  const seat = useDerivedValue(() => {
    const { x, y, angle, size } = crown.value;
    return [{ translateX: x }, { translateY: y }, { rotate: angle }, { scale: size / 100 }];
  });
  const pearl = useDerivedValue(() => [
    { translateX: -44 }, { translateY: -40 }, { rotate: act.value.leftGlint * 0.32 },
    { scale: 1.33 * act.value.leftGlint },
  ]);
  const gem = useDerivedValue(() => [
    { translateX: -4 }, { translateY: -14 }, { rotate: -act.value.gemGlint * 0.33 },
    { scale: 0.99 * act.value.gemGlint },
  ]);
  const glimmer = useDerivedValue(() => [{ translateX: act.value.sweep * 116 - 58 }]);
  return (
    <GameCanvas width={width} height={height}>
      <Group transform={[{ translateX: cx }, { translateY: cy }, { scale }]}>
        <Character acting={{
          pose, shadow,
          face: <Delight act={act} />,
          limbs: sides.map(side => <Cheer side={side} key={side} act={act} />),
        }} />
      </Group>
      <Group transform={seat}>
        <GoldCrown color={color} reflection={
          <Group transform={glimmer}>
            <Shape d="M-13 5Q-1 -10 -1 -17H7Q7 -8 -5 5Z M0 5Q9 -8 10 -17H13Q12 -5 4 5Z" fill={cream} />
          </Group>
        } />
        <Group transform={pearl}><Shape d={twinkle} fill={cream} /></Group>
        <Group transform={gem}><Shape d={twinkle} fill={cream} /></Group>
      </Group>
    </GameCanvas>
  );
}
