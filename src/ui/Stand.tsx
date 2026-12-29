import { useMemo } from 'react';
import { View } from 'react-native';
import { Counter } from '../stand/Bowl';
import { Produce } from '../stand/Produce';
import { standLayout } from '../stand/layout';
import { useStandMotion, type StandDrag, type StandEffect } from '../stand/motion';

export { standLayout };

type StandProps = {
  drag: StandDrag;
  width: number;
  height: number;
  selected: number[];
  hint?: readonly number[];
  onFruit: (id: number) => void;
  onEffect?: StandEffect;
};

export function Stand({ width, height, drag, selected, hint, onFruit, onEffect }: StandProps) {
  const layout = useMemo(() => standLayout(width, height), [width, height]);
  const motion = useStandMotion(drag);
  const followingClue = hint?.some(id => !selected.includes(id));
  return (
    <View style={{ width, height }}>
      {layout.slots.map((_, id) => (
        <Produce key={id} layout={layout} motion={motion} selected={selected} id={id}
          guide={!selected.length && !followingClue && id === 0} hinted={!!hint?.includes(id)}
          onFruit={onFruit} onEffect={onEffect} />
      ))}
      <Counter layout={layout} motion={motion} selected={selected} guide={!followingClue}
        onEffect={onEffect} />
    </View>
  );
}
