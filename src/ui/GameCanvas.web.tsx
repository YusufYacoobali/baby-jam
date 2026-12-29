import { Skia } from '@shopify/react-native-skia/lib/module';
import { JsiSkSurface } from '@shopify/react-native-skia/lib/module/skia/web/JsiSkSurface';
import { SkiaSGRoot } from '@shopify/react-native-skia/lib/module/sksg/Reconciler';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { isSharedValue, startMapper, stopMapper, type SharedValue } from 'react-native-reanimated';
import type { GameCanvasProps } from './GameCanvas';

// WithSkiaWeb installs this before loading the kitchen.
declare const CanvasKit: import('canvaskit-wasm').CanvasKit;

// CanvasKit's CPU surface keeps the web preview playable even without hardware
// WebGL. SkiaSGRoot and JsiSkSurface are internal to the pinned Skia 2.14.0.
// Check both imports and scene traversal below when upgrading Skia.
function animationInputs(tree: SkiaSGRoot['sg']) {
  const inputs = new Set<SharedValue<unknown>>();
  function visit(nodes: typeof tree.children) {
    for (const { props, children } of nodes) {
      for (const value of Object.values(props ?? {})) {
        if (isSharedValue(value)) inputs.add(value);
      }
      visit(children);
    }
  }
  visit(tree.children);
  return Array.from(inputs);
}

export function GameCanvas({ width, height, top = 0, left = 0, children }: GameCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const render = useRef<(scene: ReactNode) => void>(() => {});
  const density = Math.min(window.devicePixelRatio || 1, 1080 / Math.max(width, height));

  useLayoutEffect(() => {
    const element = ref.current!;
    element.width = Math.max(1, Math.round(width * density));
    element.height = Math.max(1, Math.round(height * density));
    const surface = new JsiSkSurface(CanvasKit, CanvasKit.MakeSWCanvasSurface(element)!);
    const canvas = surface.getCanvas();
    canvas.scale(density, density);
    const root = new SkiaSGRoot(Skia);
    let mapper: number | undefined;
    let revision = 0;

    render.current = scene => {
      const current = ++revision;
      if (mapper !== undefined) stopMapper(mapper);
      mapper = undefined;
      void root.render(scene).then(() => {
        if (current !== revision) return;
        // Draw only when a shared value changes, including in reduced motion.
        mapper = startMapper(() => {
          if (current !== revision) return;
          canvas.clear(CanvasKit.TRANSPARENT);
          root.drawOnCanvas(canvas);
          surface.flush();
        }, animationInputs(root.sg));
      });
    };
    return () => {
      revision++;
      if (mapper !== undefined) stopMapper(mapper);
      void root.unmount();
      surface.dispose();
    };
  }, [density, height, width]);

  useLayoutEffect(() => {
    render.current(children);
  }, [children, density, height, width]);

  return <canvas ref={ref} aria-hidden style={{ position: 'absolute', width, height, top, left, pointerEvents: 'none' }} />;
}
