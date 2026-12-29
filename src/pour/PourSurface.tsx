import { Canvas, Picture, type SkPicture } from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';

export function PourSurface({ frame, width, height }: {
  frame: SharedValue<SkPicture>; width: number; height: number;
}) {
  return (
    <Canvas pointerEvents="none" colorSpace="srgb" style={{ width, height }}>
      <Picture picture={frame} />
    </Canvas>
  );
}
