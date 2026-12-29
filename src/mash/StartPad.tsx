import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector, PointerType, usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { fruits } from '../game/game';
import { bowlTarget } from '../stand/Bowl';
import { pressedFruit, type Layout } from '../stand/layout';
import type { StandDrag } from '../stand/motion';
import { canStartMash } from '../stand/tap';
import type { EntryStroke } from './physics';
import { loadSprites } from './sprites';

export type MashEntry = { token: number; stroke: SharedValue<EntryStroke> };

type Props = {
  bowl: Layout['bowl'];
  drag: StandDrag;
  top: number;
  selected: number[];
  covered: boolean;
  onStart: (id: number, entry?: MashEntry) => void;
};

// This single, stationary target survives the change from the side view
// to the overhead bowl. The mash screen covers it for all NEW touches.
export function StartPad({ bowl, top, drag, selected, covered, onStart }: Props) {
  const target = bowlTarget(bowl);
  const stroke = useSharedValue<EntryStroke>({
    token: 0, start: 0, end: 0, dx: 0, dy: 0, cancelled: false,
  });
  // Record each fruit while it lands, outside the critical first press.
  useEffect(() => { if (!covered) loadSprites(selected); }, [covered, selected]);
  const activate = () => {
    if (!covered && canStartMash(drag.value.id)) onStart(selected[0]);
  };
  const open = (token: number, x: number, y: number) => {
    const id = pressedFruit(bowl, selected, target.left + x, target.top + y);
    onStart(id ?? selected[0], { token, stroke });
  };
  function finish(cancelled: boolean) {
    'worklet';
    const current = stroke.value;
    if (current.end < 0) stroke.value = { ...current, end: performance.now(), cancelled };
  }
  const pan = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    onBegin: e => {
      'worklet';
      if (covered || !canStartMash(drag.value.id, e.numberOfPointers)) return;
      if (e.pointerType === PointerType.KEY) {
        scheduleOnRN(activate);
        return;
      }
      const token = stroke.value.token + 1;
      stroke.value = { token, start: performance.now(), end: -1, dx: 0, dy: 0, cancelled: false };
      scheduleOnRN(open, token, e.x, e.y);
    },
    onUpdate: e => {
      'worklet';
      const current = stroke.value;
      if (current.end < 0) stroke.value = { ...current, dx: e.translationX, dy: e.translationY };
    },
    onTouchesUp: () => { 'worklet'; finish(false); },
    onTouchesCancel: () => { 'worklet'; finish(true); },
    onFinalize: e => { 'worklet'; finish(e.canceled); },
  });
  return (
    <GestureDetector gesture={pan} touchAction="none" userSelect="none">
      <View collapsable={false} accessible={!covered} focusable={!covered}
        accessibilityRole="button" accessibilityLabel="Start mashing"
        accessibilityHint={'Mash ' + selected.map(id => fruits[id].name).join(', ')}
        aria-hidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'yes'}
        accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={activate} onAccessibilityTap={activate}
        style={{ ...target, top: top + target.top, position: 'absolute', zIndex: 2 }} />
    </GestureDetector>
  );
}
