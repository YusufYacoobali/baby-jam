import { Picture } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAnimatedReaction, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { GameCanvas } from './GameCanvas';
import { coronationArt, drawCoronation } from './coronationArt';
import { crownEnd, type CoronationLayout } from './coronationMotion';

type Props = { path: CoronationLayout; clock: SharedValue<number>; color: string };
const web = Platform.OS === 'web';

// The crown and Toast share a single layer underneath. Keep every paper
// curl, spark and fleck on one transparent surface above them.
export function CoronationFX({ path, clock, color }: Props) {
  const art = coronationArt();
  const frame = useSharedValue(() => drawCoronation(art, path, 0, color));
  useAnimatedReaction(
    () => Math.min(crownEnd, clock.value),
    (time, previous) => {
      if (time === previous) return;
      const old = web ? frame.value : undefined;
      frame.value = drawCoronation(art, path, time, color);
      old?.dispose();
    },
    [clock, frame, art, path, color],
  );
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (web) queueMicrotask(() => {
        if (!mounted.current) frame.value.dispose();
      });
    };
  }, [frame]);
  return (
    <GameCanvas width={path.width} height={path.height}>
      <Picture picture={frame} />
    </GameCanvas>
  );
}
