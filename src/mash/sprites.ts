import { Skia, type SkPicture } from '@shopify/react-native-skia';
import { Platform } from 'react-native';
import { deep, fruitSVG, ink, skin } from '../../prototype/art.js';
import { arc, begin, brush, dot, finish, oval, trace, type Drawing } from './paint';
import { C, R, SIDE } from './physics';

const cream = '#fff9db';
const picture = (draw: (d: Drawing) => void) => {
  const d = begin();
  draw(d);
  return finish(d);
};

function mark(d: Drawing, data: string, fill: string, stroke = '', width = 0) {
  const path = Skia.Path.MakeFromSVGString(data)!;
  if (fill) d.canvas.drawPath(path, brush(d, fill));
  if (stroke) d.canvas.drawPath(path, brush(d, stroke, width));
  path.dispose();
}

function bowl() {
  const d = begin(SIDE, 0);
  oval(d, C, C + 37, 292, 277, '#852942', 0, 0.2);
  dot(d, C, C, 304, '#ff83b3');
  dot(d, C, C, 304, ink, 9);
  arc(d, C, C, 295, 13, 154, '#e8427a', 10);
  arc(d, C, C, 295, 212, 26, '#ffe9f5', 9);
  arc(d, C, C, 295, 243, 4, '#ffe9f5', 9);
  dot(d, C, C, 283, cream);
  dot(d, C, C, 283, ink, 6.5);
  arc(d, C, C, 272, 114, 45, '#ffbb8e', 5);
  arc(d, C, C, 272, 332, 25, '#ffbb8e', 5);
  dot(d, C, C, R, '#ffca9d');
  dot(d, C, C, R, ink, 5.2);
  dot(d, C, C + 13, 244, '#fff0cb');
  arc(d, C, C + 13, 229, 200, 26, '#ffffff', 13);
  arc(d, C, C + 13, 229, 233, 4, '#ffffff', 13);
  return finish(d);
}

function sparkle(d: Drawing) {
  mark(d, 'M4-98 Q13-19 91-6 Q15 13-4 94 Q-16 18-94 4 Q-19-13 4-98Z', '#ffed57', ink, 14);
  oval(d, -9, -13, 7, 15, cream);
}

function pip(d: Drawing) {
  mark(d, 'M0-94 C75-56 76 76 1 86 C-70 85-68-38 0-94Z', '#ffde51', '#a44a23', 13);
  oval(d, -15, 0, 10, 28, '#fff3b2');
}

function bubble(d: Drawing) {
  dot(d, 2, 10, 98, '#410536', 0, 0.23);
  dot(d, 0, 0, 96, '#fff2e8', 0, 0.28);
  dot(d, 0, 0, 96, '#ffffdf', 8, 0.68);
  arc(d, 0, 0, 69, 205, 51, '#fffdec', 17);
  dot(d, 19, -65, 10, '#fffdec');
  arc(d, 0, 0, 77, 42, 29, '#fffdec', 8, 0.72);
}

function juice(id: number) {
  return picture(d => {
    mark(d, 'M-91 0 Q-35-88 34-78 C109-64 109 56 38 75 Q-22 87-91 0Z', skin[id], ink, 16);
    oval(d, 7, -35, 27, 12, cream);
  });
}

function splat(id: number) {
  return picture(d => {
    mark(d, 'M-88-23 C-117-30-100-73-66-63 Q-43-92-24-76 C-19-104 23-112 40-80 ' +
      'Q56-94 70-80 Q83-71 76-48 C114-48 113-14 86-5 C111 13 101 49 78 45 ' +
      'Q75 83 44 76 Q18 110-6 81 C-28 108-56 98-54 73 Q-98 82-81 46 ' +
      'C-116 45-111-2-88-5 Q-96-14-88-23Z', skin[id], deep[id], 3);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 74 * Math.sqrt((i + 1) / 22);
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      oval(d, x, y, 3.3, 1.9, i % 3 === 0 ? '#ffe587' : deep[id]);
    }
    mark(d, 'M-75-46Q-61-66-39-59 M-29-60l5-2', '', '#fff5cd', 6);
  });
}

const daisy = 'M-34-47C-44-116 44-116 34-47C99-77 125 6 55 18C103 68 34 119 0 58' +
  'C-35 119-103 68-55 18C-125 6-99-77-34-47Z';
const star = 'M-13-86Q-1-112 14-86L36-44L83-38Q110-34 91-13L58 19L68 69Q72 96 47 83L0 60' +
  'L-44 83Q-73 99-68 68L-58 19L-91-13Q-112-36-81-38L-35-44Z';

function piece(id: number, kind: number) {
  return picture(d => {
    if (kind < 3) dot(d, 3, 9, 94, '#4b0828', 0, 0.23);
    if (kind === 3 || kind === 4) {
      const shape = kind === 3 ? daisy : star;
      d.canvas.translate(3, 10);
      mark(d, shape, '#780f38');
      d.canvas.translate(-3, -10);
      mark(d, shape, kind === 3 ? skin[id] : '#ffda42', ink, 11);
      if (kind === 3) {
        mark(d, 'M-17-67Q-12-84 4-80 M-74-23Q-71-35-62-36', '', cream, 12);
        mark(d, 'M-56 56Q-48 78-26 63 M26 63Q48 78 56 56', '', deep[id], 12);
        dot(d, 0, 2, 46, '#ffeb79');
        dot(d, 0, 2, 46, '#f39934', 6);
      } else {
        mark(d, 'M-14-44L-3-67 M-69-20L-49-23', '', cream, 12);
        mark(d, 'M-43 55L-3 34Q2 32 8 35L44 54', '', '#ff961f', 12);
      }
    } else if (kind === 0) {
      dot(d, 0, 0, 94, skin[id]);
      dot(d, 0, 0, 94, ink, 11);
      arc(d, 0, -8, 82, 34, 113, deep[id], 14);
      arc(d, 0, 0, 70, 204, 26, cream, 13);
      dot(d, -22, -67, 7, cream);
    } else {
      mark(d, kind === 1
        ? 'M-90-24Q-98-92-39-91L48-83 Q103-76 84-14 Q61 72-9 88Q-76 99-90-24Z'
        : 'M-91-27Q-93-86-42-88L47-89Q96-89 90-30L87 42Q80 92 29 88L-45 86Q-93 82-90 26Z',
      skin[id], ink, 11);
      mark(d, kind === 1 ? 'M-63 29Q-31 91 33 44' : 'M-68 46Q-57 73-21 67L40 68Q65 67 68 42',
        '', deep[id], 16);
      mark(d, 'M-66-36Q-66-67-37-65 M-17-65l3 0', '', cream, 15);
    }
    if (kind === 1) {
      oval(d, -28, 0, 9, 17, '#fff0a6');
      oval(d, 18, -21, 8, 14, '#fff0a6');
      oval(d, 6, 17, 7, 13, '#fff0a6');
    } else {
      const dx = kind < 3 ? 34 : kind === 3 ? 21 : 27;
      oval(d, -dx, -2, 8.5, 11, ink);
      if (kind === 4) mark(d, 'M18 0Q26-13 36-2', '', ink, 8);
      else oval(d, dx, -2, 8.5, 11, ink);
      oval(d, -dx - 13, 13, 10, 5.8, '#ff697f');
      oval(d, dx + 13, 13, 10, 5.8, '#ff697f');
      mark(d, 'M-14 5Q-1 28 14 5', '', ink, 8.5);
    }
  });
}

function flecks(gold: boolean) {
  const d = begin(SIDE, 0);
  for (let i = 0; i < 31; i++) {
    const a = i * 137.5 + (gold ? 0 : 59);
    const radius = 244 * Math.sqrt((i + 1) / 31);
    d.canvas.save();
    d.canvas.rotate(a, C, C);
    oval(d, C + radius, C, 2.2 + i % 3, 4 + i % 4,
      gold ? '#fff5a3' : '#520a34', 0, gold ? 0.78 : 0.22);
    d.canvas.restore();
  }
  return finish(d);
}

// CanvasKit's SVG adapter rasterizes its input. The supplied fruit art uses
// just paths, ellipses and translated/scaled groups. Keep these as vectors
// like native SkSVG, even when a berry stretches and rotates at once.
function recordFruit(d: Drawing, root: Element) {
  for (const node of Array.from(root.children)) {
    if (node.localName === 'g') {
      const matrix = (node as SVGGElement).transform.baseVal.consolidate()?.matrix;
      d.canvas.save();
      if (matrix) {
        d.canvas.translate(matrix.e, matrix.f);
        d.canvas.scale(matrix.a, matrix.d);
      }
      recordFruit(d, node);
      d.canvas.restore();
      continue;
    }
    const attr = (key: string) => node.getAttribute(key) ?? '';
    const width = Number(attr('stroke-width') || '1');
    const stroke = width && attr('stroke') !== 'none' ? attr('stroke') : '';
    const fill = attr('fill') === 'none' ? '' : attr('fill');
    if (node.localName === 'path') {
      mark(d, attr('d'), fill, stroke, width);
    } else if (node.localName === 'ellipse') {
      const x = +attr('cx'), y = +attr('cy'), rx = +attr('rx'), ry = +attr('ry');
      if (fill) oval(d, x, y, rx, ry, fill);
      if (stroke) oval(d, x, y, rx, ry, stroke, width);
    }
  }
}

function character(id: number, mood: string) {
  const xml = fruitSVG(id, mood);
  return picture(d => {
    d.canvas.translate(-100, -100);
    if (Platform.OS === 'web') {
      const root = new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement;
      recordFruit(d, root);
    } else {
      const svg = Skia.SVG.MakeFromString(xml)!;
      d.canvas.drawSvg(svg, 200, 200);
      svg.dispose();
    }
  });
}

function fruit(id: number) {
  const [rest, press, happy, wow] = ['rest', 'press', 'happy', 'wow'].map(mood => character(id, mood));
  return {
    rest, press, happy, wow, juice: juice(id), splat: splat(id),
    pieces: [piece(id, 0), piece(id, 1), piece(id, 2), piece(id, 3), piece(id, 4), happy],
  };
}

function shared() {
  const builder = Skia.PathBuilder.Make();
  const interior = builder.addCircle(C, C, R - 3).detach();
  builder.dispose();
  return {
    bowl: bowl(), interior,
    sparkle: picture(sparkle), pip: picture(pip), bubble: picture(bubble),
    gold: flecks(true), dark: flecks(false),
  };
}

type Fruit = ReturnType<typeof fruit>;
export type MashSprites = ReturnType<typeof shared> & { fruit: Record<number, Fruit> };

// Capped at six fruits and one set of bowl decorations, irrespective of how
// many recipes the player makes. Never allocate Skia objects before it loads.
const cache: Fruit[] = [];
let common: ReturnType<typeof shared> | undefined;

export function loadSprites(ids: number[]): MashSprites {
  common ??= shared();
  const art: Record<number, Fruit> = {};
  for (const id of ids) art[id] = cache[id] ??= fruit(id);
  return { ...common, fruit: art };
}
