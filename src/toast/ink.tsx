import { Circle, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';

export { ink };
export const cream = '#fffbe6';

// All paths here are fixed pieces of artwork. Reuse them between faces and
// frames, especially on CanvasKit where parsing strings allocates WASM objects.
const paths = new Map<string, SkPath>();
function art(d: string) {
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

export function Heart() {
  return (
    <Group>
      <Shape d="M0 13 C-5 9 -18 1 -15 -8 Q-12 -19 0 -9 Q11 -19 15 -9 C19 0 6 10 0 13Z"
        fill="#ff587e" width={2.5} />
      <Shape d="M-13 -4 Q-8 6 9 2 Q5 7 0 11 Q-14 1 -13 -4" fill="#ed3467" />
      <Stroke d="M-10 -6 Q-9 -10 -6 -9" width={2.4} color={cream} />
      <Circle cx={-10.6} cy={-3} r={1} color={cream} />
    </Group>
  );
}
