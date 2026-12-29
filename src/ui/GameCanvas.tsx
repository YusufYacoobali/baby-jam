import { Canvas } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';

export type GameCanvasProps = {
  width: number;
  height: number;
  top?: number;
  left?: number;
  children: ReactNode;
};

// The enclosing view owns all input. Native Skia handles drawing and animation.
export function GameCanvas({ width, height, top = 0, left = 0, children }: GameCanvasProps) {
  return (
    <Canvas pointerEvents="none" colorSpace="srgb" style={{ position: 'absolute', width, height, top, left }}>
      {children}
    </Canvas>
  );
}
