import { Skia, type SkPath } from '@shopify/react-native-skia';
import { ink } from '../../prototype/art.js';
import { begin, brush, dot, finish, oval, trace } from '../mash/paint';

// The jar is built in three layers. Its inner profile masks the liquid while
// the front thread and highlights stay in front of every splash and bubble.
function buildGlass() {
  const d = begin(220, -10);
  const path = (svg: string) => Skia.Path.MakeFromSVGString(svg)!;
  const stroke = (svg: string, color: string, width: number, alpha = 1) => {
    const p = path(svg);
    d.canvas.drawPath(p, brush(d, color, width, alpha));
    p.dispose();
  };
  const body = path('M38 42V60Q16 68 16 95V163Q16 191 45 192H155Q184 191 184 163V95Q184 70 162 60V42Z');
  const inside = path('M43 48V64Q23 72 23 95V162Q23 184 47 184H153Q177 184 177 162V95Q177 72 157 64V48Z');
  d.canvas.drawPath(body, brush(d, '#edffff', 0, 0.76));
  d.canvas.drawPath(body, brush(d, ink, 5.2));
  body.dispose();
  d.path.moveTo(20, 154).quadTo(22, 174, 45, 174).lineTo(153, 174)
    .quadTo(174, 174, 180, 154).quadTo(184, 189, 154, 189).lineTo(45, 189).quadTo(18, 190, 20, 154);
  trace(d, '#68b9bb', 0, 0.53);
  stroke('M23 111V158Q22 183 48 183H148Q176 183 176 162V95Q176 76 156 66', '#67b6b6', 5, 0.48);
  stroke('M33 146V152M37 167Q44 176 69 175M129 175H149Q163 175 167 159', '#fffdf2', 4);
  stroke('M39 92Q41 79 54 76M64 75H73M125 75Q157 72 163 95', '#fffefa', 4, 0.93);
  stroke('M42 52Q105 65 158 52', '#78a6ab', 6, 0.51);
  oval(d, 100, 42, 71, 15, '#fffdf0');
  oval(d, 100, 42, 71, 15, ink, 4.4);
  oval(d, 100, 42, 60, 8.8, '#70bdbd');
  oval(d, 100, 44, 58, 6.8, '#c4eeeb');
  stroke('M42 43Q47 35 94 34M110 34Q152 34 158 42', '#568091', 2.4, 0.8);
  const back = finish(d);

  const front = begin(220, -10);
  const accent = (svg: string, color: string, width: number, alpha = 1) => {
    const mark: SkPath = path(svg);
    front.canvas.drawPath(mark, brush(front, color, width, alpha));
    mark.dispose();
  };
  front.path.moveTo(29, 41).cubicTo(34, 56, 164, 56, 171, 41)
    .quadTo(172, 54, 162, 57).cubicTo(138, 65, 59, 65, 38, 57).quadTo(28, 54, 29, 41);
  trace(front, '#f1ffef', 0, 0.84);
  accent('M29 42Q28 55 39 58C65 65 137 65 162 58Q173 54 171 42', ink, 4.4);
  accent('M39 46C55 53 143 53 162 46', '#fffdf4', 3.6);
  accent('M48 55L57 56M69 57H71M132 56L142 55', '#ffffff', 4);
  accent('M38 63Q50 57 69 60', '#8ac4c0', 2.3, 0.68);
  accent('M31 106V94Q31 79 44 76M30 119V129M34 165Q36 174 46 175', '#fffcf1', 5.7, 0.92);
  dot(front, 54, 72, 3, '#fffefa');
  accent('M167 85Q172 91 171 103M171 120V154M169 162L167 165', '#fffcf1', 4, 0.72);
  accent('M40 184Q47 187 73 187M82 187H86M141 186H151', '#fffefa', 3, 0.86);
  return { back, front: finish(front), inside };
}

let cached: ReturnType<typeof buildGlass> | undefined;
export function glassSprites() {
  return cached ??= buildGlass();
}
export type GlassSprites = ReturnType<typeof buildGlass>;
