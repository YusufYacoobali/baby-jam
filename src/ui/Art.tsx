import { Canvas, ImageSVG, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { bowl, fruitSVG, ink, jarShell, plank, star, wrap } from '../../prototype/art.js';
import { fruits, type Recipe } from '../game/game';

export { ink };
export const paper = '#fff9de';
export const svg = (xml: string) => Skia.SVG.MakeFromString(xml);
export const fruitArt = fruits.map((_, id) => ({
  rest: svg(fruitSVG(id, 'rest')),
  happy: svg(fruitSVG(id, 'happy')),
  press: svg(fruitSVG(id, 'press')),
}));

const wood = svg(plank);
const shine = svg(star());
const bowlBack = svg(bowl());
const bowlFront = (filled: boolean) => {
  // In the browser the two expressions are toggled with CSS. Skia needs one at a time.
  const omit = filled ? 'normalLook' : 'tastyLook';
  return svg(bowl(true).replace(new RegExp('<g class="' + omit + '">.*?</g>'), ''));
};
const empty = bowlFront(false);
const smiling = bowlFront(true);

export function Fruit({ id, size, happy }: { id: number; size: number; happy: boolean }) {
  return (
    <Canvas pointerEvents="none" style={{ width: size, height: size }}>
      <ImageSVG svg={happy ? fruitArt[id].happy : fruitArt[id].rest} width={size} height={size} />
    </Canvas>
  );
}

export function Plank({ width }: { width: number }) {
  const height = width * 0.093;
  return (
    <Canvas pointerEvents="none" style={{ width, height }}>
      <ImageSVG svg={wood} width={width} height={height} />
    </Canvas>
  );
}

export function Bowl({ ids, width }: { ids: number[]; width: number }) {
  const size = width * 0.31;
  const box = { x: 0, y: width * 0.11, width, height: width * 0.59 };
  return (
    <Canvas pointerEvents="none" style={{ width, height: width * 0.7 }}>
      <ImageSVG svg={bowlBack} {...box} />
      {ids.map((id, i) => (
        <ImageSVG key={id} svg={fruitArt[id].happy}
          x={(width - size) / 2 + (i - (ids.length - 1) / 2) * width * 0.26}
          y={i === 1 && ids.length === 3 ? 0 : width * 0.045} width={size} height={size} />
      ))}
      <ImageSVG svg={ids.length ? smiling : empty} {...box} />
      <ImageSVG svg={shine} x={0} y={width * 0.1} width={width * 0.12} height={width * 0.12} />
      <ImageSVG svg={shine} x={width * 0.9} y={width * 0.03} width={width * 0.09} height={width * 0.09} />
    </Canvas>
  );
}

export function Jar({ recipe, size }: { recipe?: Recipe; size: number }) {
  const shell = useMemo(() => svg(jarShell(recipe?.color)), [recipe]);
  const ids = recipe?.ids ?? [0];
  const unit = size * (ids.length === 3 ? 0.2 : 0.245);
  return (
    <Canvas pointerEvents="none" style={{ width: size, height: size }}>
      <ImageSVG svg={shell} width={size} height={size} />
      {ids.map((id, i) => (
        <ImageSVG key={id} svg={fruitArt[id].rest} width={unit} height={unit}
          x={(size - unit * ids.length) / 2 + i * unit} y={size * 0.65 - unit / 2} />
      ))}
    </Canvas>
  );
}

export function Speaker({ on }: { on: boolean }) {
  const icon = useMemo(() => svg(wrap(
    '<path fill="' + ink + '" d="M2 12H8L17 5V27L8 20H2Z"/>' +
    '<path fill="none" stroke="' + ink + '" stroke-width="3" d="' +
    (on ? 'M21 11Q26 16 21 21M25 6Q33 16 25 26' : 'M22 12L30 20M30 12L22 20') + '"/>',
    '0 0 32 32'
  )), [on]);
  return (
    <Canvas pointerEvents="none" style={{ width: 26, height: 26 }}>
      <ImageSVG svg={icon} width={26} height={26} />
    </Canvas>
  );
}
