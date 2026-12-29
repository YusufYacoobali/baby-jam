import type { SkPicture } from '@shopify/react-native-skia';
import type { SkPicture as CanvasKitPicture } from 'canvaskit-wasm';
import { useLayoutEffect, useRef } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { BLEED } from './draw';
import { SIDE } from './physics';

export const separatePlate = true;

function raw(picture: SkPicture) {
  return (picture as SkPicture & { ref: CanvasKitPicture }).ref;
}

// Play the same Skia pictures on a CPU surface in the web preview. This also
// works when WebGL is disabled or emulated in a remote browser. The plate
// needs to be drawn only once per size, behind the liquid and fruit.
export function BowlSurface({ frame, scale, plate }: { frame: SharedValue<SkPicture>; scale: number; plate?: SkPicture }) {
  const back = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const units = SIDE + BLEED * 2;
  // Avoid a fractional CSS rescale after the vector picture is rasterized.
  const density = window.devicePixelRatio || 1;
  const displayPixels = Math.max(1, Math.round(units * scale * density));
  const size = displayPixels / density;
  const offset = (SIDE * scale - size) / 2;
  const pixels = Math.min(1080, displayPixels);
  useLayoutEffect(() => {
    if (!plate) return;
    const element = back.current!;
    element.width = element.height = pixels;
    const surface = CanvasKit.MakeSWCanvasSurface(element)!;
    const canvas = surface.getCanvas();
    canvas.scale(pixels / units, pixels / units);
    canvas.translate(BLEED, BLEED);
    canvas.drawPicture(raw(plate));
    surface.flush();
    surface.dispose();
  }, [pixels, plate, units]);
  useLayoutEffect(() => {
    const element = ref.current!;
    element.width = element.height = pixels;
    const surface = CanvasKit.MakeSWCanvasSurface(element)!;
    const canvas = surface.getCanvas();
    canvas.scale(pixels / units, pixels / units);
    const present = (picture: SkPicture) => {
      canvas.clear(CanvasKit.TRANSPARENT);
      canvas.drawPicture(raw(picture));
      surface.flush();
    };
    present(frame.value);
    frame.addListener(1, present);
    return () => {
      frame.removeListener(1);
      surface.dispose();
    };
  }, [frame, pixels, units]);
  const style = {
    position: 'absolute', top: offset, left: offset, width: size, height: size, pointerEvents: 'none',
  } as const;
  return <><canvas ref={back} aria-hidden style={style} /><canvas ref={ref} aria-hidden style={style} /></>;
}
