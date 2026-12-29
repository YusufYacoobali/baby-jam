import { Canvas, Group, Picture, type SkPicture } from '@shopify/react-native-skia';
import { memo } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { BLEED } from './draw';
import { SIDE } from './physics';

export const separatePlate = false;

// The shared picture updates on the UI thread. A burst changing React state
// doesn't change the Canvas structure or require another recording.
export const BowlSurface = memo(function BowlSurface({ frame, scale }: {
  frame: SharedValue<SkPicture>; scale: number; plate?: SkPicture;
}) {
  const offset = -BLEED * scale;
  const size = (SIDE + BLEED * 2) * scale;
  return (
    <Canvas pointerEvents="none" colorSpace="srgb" style={{
      position: 'absolute', top: offset, left: offset, width: size, height: size,
    }}>
      <Group transform={[{ scale }]}>
        <Picture picture={frame} />
      </Group>
    </Canvas>
  );
});
