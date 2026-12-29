import type { SkPicture } from '@shopify/react-native-skia';
import type { SkPicture as CanvasKitPicture } from 'canvaskit-wasm';
import { useLayoutEffect, useRef } from 'react';
import type { SharedValue } from 'react-native-reanimated';

// Match the mash bowl's software preview on browsers without WebGL. The
// picture is already in layout coordinates and can be replayed at any DPR.
export function PourSurface({ frame, width, height }: {
  frame: SharedValue<SkPicture>; width: number; height: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const element = ref.current!;
    const density = Math.min(window.devicePixelRatio || 1, 1560 / height);
    element.width = Math.max(1, Math.round(width * density));
    element.height = Math.max(1, Math.round(height * density));
    const surface = CanvasKit.MakeSWCanvasSurface(element)!;
    const canvas = surface.getCanvas();
    canvas.scale(element.width / width, element.height / height);
    const present = (picture: SkPicture) => {
      canvas.clear(CanvasKit.TRANSPARENT);
      canvas.drawPicture((picture as SkPicture & { ref: CanvasKitPicture }).ref);
      surface.flush();
    };
    present(frame.value);
    frame.addListener(1, present);
    return () => {
      frame.removeListener(1);
      surface.dispose();
    };
  }, [frame, width, height]);
  return <canvas ref={ref} aria-hidden style={{ display: 'block', width, height, pointerEvents: 'none' }} />;
}
