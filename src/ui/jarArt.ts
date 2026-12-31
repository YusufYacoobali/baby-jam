import { fruitSVG, ink, wrap } from '../../prototype/art.js';
import type { Recipe, Texture } from '../game/game';

// The same 200-unit shapes are used by all the jars, including the separate
// glass, liquid and cloth layers that move during a pour.
const outline = (d: string, fill: string, weight = 6) =>
  `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${weight}"/>`;
const fill = (d: string, color: string, opacity = 1) =>
  `<path d="${d}" fill="${color}" fill-opacity="${opacity}"/>`;
const line = (d: string, color: string, w: number, opacity = 1) =>
  `<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-opacity="${opacity}" fill="none"/>`;

export function stamp(xml: string, x: number, y: number, size: number, rotation = 0, sourceSize = 200) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${size / sourceSize}) translate(${-sourceSize / 2} ${-sourceSize / 2})">${xml.slice(xml.indexOf('>') + 1, -6)}</g>`;
}

const glass =
  outline('M38 45V60Q16 68 16 95V163Q16 191 45 192H156Q184 191 184 163V95Q184 70 162 60V45Z', '#fff8e5', 7) +
  fill('M21 148Q19 178 47 179H155Q178 179 179 150V164Q179 187 154 187H46Q21 186 21 164Z', '#ffd7a4') +
  line('M34 82Q42 72 56 72M70 71H73M143 78L149 79', '#ffda96', 6) +
  outline('M30 42Q32 34 42 34H157Q169 34 170 43Q170 56 158 56H43Q29 56 30 42Z', '#fff7d8') +
  line('M46 43H69M81 43H84', '#ffffff', 5);
const shine =
  line('M30 99V92Q31 83 39 80M47 77L52 76M31 163Q33 175 48 177', '#fffde8', 6, 0.95) +
  line('M168 89V96M169 162L167 165', '#fffbe1', 5, 0.72);

function jam(recipe: Recipe, texture: Texture) {
  const base = fill('M24 94Q24 70 43 67Q68 62 103 69Q135 74 157 66Q177 71 176 95V163Q176 183 153 184H47Q24 184 24 162Z', recipe.color);
  const depth =
    fill('M24 150Q29 171 54 171H147Q171 171 176 149V164Q176 184 151 184H48Q24 184 24 161Z', '#580b36', 0.25) +
    line('M32 82Q47 64 94 76Q127 84 163 75', '#fff9cc', 6, 0.32);
  if (texture === 'silky') {
    return base + depth +
      line('M45 90Q82 81 96 90Q124 102 158 85M40 158Q98 186 156 159', '#ffe2bd', 6, 0.46) +
      line('M95 176Q122 178 144 171M83 175L79 175', '#fff9d5', 4, 0.84);
  }
  return base + depth + [
    [41, 87, -16], [74, 82, 11], [138, 87, -30], [58, 168, 15], [122, 169, -9], [155, 166, 28],
  ].map(([x, y, a], i) => {
    const color = i % 2 === 0 ? '#fff8b1' : '#62072c';
    return `<g transform="translate(${x} ${y}) rotate(${a})">` +
      fill('M-11 -3Q-5 -10 5 -7Q15 -3 10 4Q7 10 -6 6Q-12 5 -11 -3Z', color, i % 2 ? 0.2 : 0.46) +
      line('M-6 -2L-2 -3', '#ffffc8', 4) + '</g>';
  }).join('') + line('M101 92L106 91M89 171L94 173M151 79L153 80', '#ffdf78', 5);
}

function lid(color: string) {
  const scallop = 'M24 32Q24 13 43 13H157Q176 13 176 32L187 57Q179 75 158 62Q146 77 129 63Q116 79 100 65Q82 79 71 63Q55 77 42 62Q22 75 13 57Z';
  return fill('M32 55H168L170 71Q156 85 131 73Q105 85 83 75Q52 83 32 71Z', ink, 0.18) +
    outline(scallop, color, 7) +
    line('M37 20L32 56M59 19L55 60M80 19L78 60M100 19V61M121 19L123 60M142 19L146 60M164 20L169 55', '#fff6eb', 10, 0.52) +
    line('M32 26H166M24 50Q98 56 176 50', '#fff5e1', 9, 0.44) +
    line(scallop, ink, 6) +
    outline('M25 34Q102 38 175 34L179 41Q102 47 21 41Z', color, 4) +
    line('M41 20H61M71 20H72', '#fffdf1', 5, 0.88);
}

function label(recipe?: Recipe, named = false) {
  // The close-up leaves room below the fruit for a live line of text.
  // Small shelf jars keep their larger, picture-only label.
  if (named && recipe) {
    return outline('M32 95Q100 103 168 95V156Q100 168 32 156Z', '#fffae1', 4) +
      recipe.ids.map((id, i) => {
        const offset = i - (recipe.ids.length - 1) / 2;
        return stamp(fruitSVG(id, 'rest'), 100 + offset * 35, 115, 36, offset * 9);
      }).join('');
  }
  const paper = outline('M35 102Q99 111 165 102V152Q99 166 35 152Z', '#fffae1', 4);
  if (!recipe) return paper;
  const n = recipe.ids.length;
  return paper + recipe.ids.map((id, i) => {
    const offset = i - (n - 1) / 2;
    return stamp(fruitSVG(id, 'rest'), 100 + offset * (n === 3 ? 39 : 48), 132 - (n === 3 && !offset ? 3 : 0),
      n === 3 ? 44 : 50, offset * 10);
  }).join('');
}

export const openGlass = wrap(glass);
export const gleam = wrap(shine);
export const lidArt = (color: string) => wrap(lid(color));
export const jamArt = (recipe: Recipe, texture: Texture) => wrap(jam(recipe, texture));
export const labelArt = (recipe?: Recipe) => wrap(label(recipe));
export const jarArt = (recipe?: Recipe, texture: Texture = 'chunky', style: 'fruit' | 'flavor' | 'custom' = 'fruit') =>
  wrap(glass + (recipe ? jam(recipe, texture) : '') + shine +
    label(style === 'custom' ? undefined : recipe, style === 'flavor') + lid(recipe?.color ?? '#e6b282'));
