import { bowl, face, fruitSVG, ink, plank, skin, star, wrap } from '../../prototype/art.js';

// Keep the character shapes exactly the same in the stand, jar and mash bowl.
// The eyes travel independently, so a fruit can watch a neighbour fly past.
function faceLayer(xml: string) {
  return wrap(xml.slice(xml.indexOf('<g transform='), -6));
}

export const characters = skin.map((_, id) => {
  const whole = fruitSVG(id, 'rest');
  const body = whole.replace(face(id, 'rest'), '');
  const smile = faceLayer(whole);
  const eyes = /<g class="eyes">.+?<\/g>/;
  const silhouette = body
    .replace(/fill="(?!none)[^"]+"/g, 'fill="#c5f4dc"')
    .replace(/stroke="(?!none)[^"]+"/g, 'stroke="#50afa1"');
  const arrow = 'M67 123Q78 89 114 96Q149 104 135 135Q125 153 104 150M64 98L64 125L91 124';
  const ghost = silhouette.replace('</svg>',
    '<path d="' + arrow + '" fill="none" stroke="#308e83" stroke-width="20"/>' +
    '<path d="' + arrow + '" fill="none" stroke="#fffadd" stroke-width="10"/></svg>');
  return {
    body,
    ghost,
    smile: smile.replace(eyes, ''),
    eyes: smile.replace(face(id, 'rest'), smile.match(eyes)?.[0] ?? ''),
    eyeY: [0.055, 0.043, 0.08, 0.06, 0.06, 0.12][id],
    wow: faceLayer(fruitSVG(id, 'wow')),
    happy: faceLayer(fruitSVG(id, 'happy')),
  };
});

export const shelf = plank;
export const glint = star();
export const smallGlint = star('#fff8cb');
export const back = bowl();
const front = bowl(true);
export const empty = front.replace(/<g class="tastyLook">.+?<\/g>/, '');
export const smiling = front.replace(/<g class="normalLook">.+?<\/g>/, '');
export const waiting = empty.replace(/<g class="normalLook">.+?<\/g>/,
  '<ellipse cx="-30" cy="-2" rx="7" ry="10" fill="' + ink + '"/>' +
  '<ellipse cx="30" cy="-2" rx="7" ry="10" fill="' + ink + '"/>' +
  '<ellipse cx="0" cy="10" rx="15" ry="17" fill="' + ink + '"/>' +
  '<ellipse cx="0" cy="18" rx="10" ry="6" fill="#ff7884"/>');

// A warm outline traces the bowl's actual profile. Keeping this behind the
// bowl lets the fruit pass over the halo and disappear behind the front lip.
const catchLight = 'M16 76C19 21 381 21 384 76Q388 103 366 113Q339 229 195 224Q60 227 34 113Q12 101 16 76Z';
export const halo = wrap(
  '<g fill="none" stroke="#ffe64a">' +
  '<path d="' + catchLight + '" stroke-width="52" stroke-opacity=".21"/>' +
  '<path d="' + catchLight + '" stroke-width="35" stroke-opacity=".57"/>' +
  '<path d="' + catchLight + '" stroke-width="22" stroke="#fffaca"/>' +
  '</g>', '-38 -32 476 300');

// A gingham cloth drawn in perspective. The seam and the hem follow the
// rounded corners without relying on browser-only SVG filters or masks.
const cloth = 'M53 12Q55 8 66 8H454Q465 8 467 12L510 101Q516 115 496 115H24Q4 115 10 101Z';
const gingham = Array.from({ length: 8 }, (_, i) => {
  const x = 71 + i * 50;
  const near = 35 + i * 60;
  return 'M' + x + ' 9h25L' + (near + 30) + ' 114h-30Z';
}).join('');
export const napkin = wrap(
  '<path d="' + cloth + '" fill="#a84c33" fill-opacity=".32" transform="translate(2 10)"/>' +
  '<path d="' + cloth + '" fill="#d77058" stroke="' + ink + '" stroke-width="5" transform="translate(0 4)"/>' +
  '<path d="' + cloth + '" fill="#fff4d9"/>' +
  '<path d="' + gingham + '" fill="#ff9289" fill-opacity=".56"/>' +
  '<path d="M49 20H471L481 41H39ZM28 64H492L503 87H17Z" fill="#ff706d" fill-opacity=".46"/>' +
  '<path d="M65 19H455L491 103H29Z" stroke="#c36256" stroke-width="2.4" fill="none" stroke-dasharray="11 8"/>' +
  '<path d="' + cloth + '" fill="none" stroke="' + ink + '" stroke-width="5"/>',
  '0 0 520 136');

export const contact = wrap(
  '<ellipse cx="185" cy="25" rx="179" ry="21" fill="#9b3b42" fill-opacity=".26"/>' +
  '<ellipse cx="185" cy="26" rx="125" ry="16" fill="#9b3b42" fill-opacity=".31"/>',
  '0 0 370 50');

export const fruitShadow = wrap(
  '<ellipse cx="80" cy="11" rx="80" ry="10" fill="#8b3b2d" fill-opacity=".22"/>' +
  '<ellipse cx="80" cy="10" rx="54" ry="7" fill="#8b3b2d" fill-opacity=".21"/>',
  '0 0 160 22');

export const sparks = wrap(
  '<path d="M23 51l16 13M69 23l5 14M149 41l16 -15M162 132l13 15M42 149l-9 11" ' +
    'fill="none" stroke="#fff7cf" stroke-width="10"/>' +
  '<path d="M18 79Q17 99 31 97Q18 99 16 114Q16 101 3 98Q15 96 18 79Z' +
    'M167 53Q167 73 184 74Q168 76 166 91Q165 76 151 75Q164 70 167 53Z" ' +
    'fill="#ffea40" stroke="' + ink + '" stroke-width="4"/>' +
  '<circle cx="107" cy="12" r="7" fill="#ffe743" stroke="' + ink + '" stroke-width="4"/>');
