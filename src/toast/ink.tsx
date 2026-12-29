import { Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';

export { ink };
export const cream = '#fffbe6';

// All paths here are fixed pieces of artwork. Reuse them between faces and
// frames, especially on CanvasKit where parsing strings allocates WASM objects.
const paths = new Map<string, SkPath>();
export function art(d: string) {
  let path = paths.get(d);
  if (!path) {
    const parsed = Skia.Path.MakeFromSVGString(d);
    if (!parsed) throw new Error('Invalid Toast drawing: ' + d);
    paths.set(d, parsed);
    path = parsed;
  }
  return path;
}

export function Stroke({ d, width, color = ink }: { d: string; width: number; color?: string }) {
  return <Path path={art(d)} style="stroke" strokeWidth={width} color={color} strokeCap="round" strokeJoin="round" />;
}

export function Shape({ d, fill, width = 0, color }: {
  d: string; fill: string; width?: number; color?: string;
}) {
  return (
    <>
      <Path path={art(d)} color={fill} />
      {width > 0 && <Stroke d={d} color={color} width={width} />}
    </>
  );
}

export function Spark({ color = '#ffe548' }: { color?: string }) {
  return <Shape d="M0 -16 Q2 -3 13 0 Q2 2 0 16 Q-2 3 -13 0 Q-3 -2 0 -16Z" fill={color} width={2.4} />;
}
