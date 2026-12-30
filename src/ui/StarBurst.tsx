import { Picture } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useAnimatedReaction, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { GameCanvas } from './GameCanvas';
import type { JamAward } from './jamAward';
import { rewardImpact } from './rewardMotion';
import { drawStarBurst, starBurstArt } from './starBurstArt';

type Props = {
  clock: SharedValue<number>; width: number; height: number; centerY: number; tier: JamAward['tier'];
};
const web = Platform.OS === 'web';

// Label only mounts this layer while the award is visible and motion is
// enabled. Stop updating as soon as the last pieces have fluttered away.
export function StarBurst({ clock, width, height, centerY, tier }: Props) {
  const art = starBurstArt();
  const frame = useSharedValue(() => drawStarBurst(art, 0, width, height, centerY, tier));
  useAnimatedReaction(
    () => Math.max(-110, Math.min(2020, clock.value - rewardImpact)),
    (age, last) => {
      if (age === last) return;
      const old = web ? frame.value : undefined;
      frame.value = drawStarBurst(art, age + rewardImpact, width, height, centerY, tier);
      old?.dispose();
    },
    [clock, frame, art, width, height, centerY, tier],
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
    <GameCanvas width={width} height={height}>
      <Picture picture={frame} />
    </GameCanvas>
  );
}
