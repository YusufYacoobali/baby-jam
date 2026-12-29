import { fruitSVG, ink, wrap } from '../../prototype/art.js';

const icon = (body: string) => wrap(body, '0 0 100 100');
const path = (d: string, fill: string, w = 5, stroke = ink) =>
  '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
const line = (d: string, color = ink, w = 5) => path(d, 'none', w, color);
const dot = (x: number, y: number, r: number, color: string, w = 0) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + color + '" stroke="' + ink + '" stroke-width="' + w + '"/>';
const smile = line('M38 47V50M62 47V50', ink, 6) + line('M45 54Q50 60 55 54', ink, 3.8)
  + line('M31 56H35M65 56H69', '#ff7978', 5);

const sun = icon(
  path('M50 4L61 19L81 11L80 32L96 41L83 56L91 74L69 76L63 94L47 84L29 94L25 74L6 68L16 51L5 34L25 30L28 10L44 19Z', '#ff9e20') +
  dot(50, 50, 31, '#ffe348', 4) + line('M30 36Q34 30 40 29', '#fff6bb', 5) + smile);
const flower = icon(
  path('M50 19C62 -5 86 6 78 31C104 28 99 61 80 61C96 81 69 97 60 80C54 104 28 94 31 75C9 81 0 58 19 48C-3 39 15 12 31 26C24 4 49 -2 50 19Z', '#ff90ba') +
  line('M15 34Q17 29 22 30M42 15L44 19M74 40L82 38M47 78V84', '#ffe2e0', 6) +
  dot(50, 50, 23, '#ffe255', 4) + '<g transform="translate(10 10) scale(.8)">' + smile + '</g>');
const rainbow = icon(
  [ink, '#ff627e', '#ffda49', '#7de596', '#85bcff', ink].map((fill, i) => {
    const r = [44, 40, 33, 26, 19, 12][i];
    return path('M' + (50 - r) + ' 64a' + r + ' ' + r + ' 0 0 1 ' + 2 * r + ' 0Z', fill, 0);
  }).join('') + path('M41 64a9 9 0 0 1 18 0Z', '#fff9de', 0) +
  path('M15 82C1 82 1 66 9 63C7 52 24 50 27 60C41 58 48 80 31 82ZM68 82C52 82 52 60 68 60C74 50 91 53 90 64C102 70 95 82 86 82Z', 'white', 4) +
  line('M12 70H13M25 70H26M72 70H73M85 70H86', ink, 4));
const bunny = icon(
  path('M29 42C3 3 36 -11 45 36L56 36C66 -11 95 4 72 43C106 60 86 93 51 92C10 93 -3 60 29 42Z', '#fffdf2') +
  line('M27 19Q27 24 34 33M73 19Q72 25 66 33', '#ff99ad', 7) +
  line('M33 57V61M68 57V61', ink, 7) + line('M23 70H29M71 70H77', '#ff90a4', 7) +
  line('M44 70Q46 74 50 69Q54 74 57 70M50 66V69', ink, 3.5) + dot(50, 65, 3.5, '#f66675'));
const star = icon(
  path('M44 12Q50 0 56 12L67 32L88 36Q99 38 90 48L74 64L78 85Q79 96 67 90L50 80L29 90Q17 96 21 81L25 63L9 48Q0 38 12 35L34 32Z', '#ffd83c') +
  line('M40 38L47 26M20 42L26 41', '#fff6c0', 6) + '<g transform="translate(0 5)">' + smile + '</g>');
const pictures = ['', sun, flower, rainbow, bunny, star];
export const stickerArt = (sticker: number, fruit: number) => pictures[sticker] || fruitSVG(fruit, 'happy');

export const pencilArt = icon(
  path('M11 89L18 62L70 10Q77 3 85 11L91 17Q97 23 88 32L38 82Z', '#ffce3d', 6) +
  path('M61 19L71 9Q78 3 85 11L91 17Q97 23 88 32L82 38Z', '#ff7197') +
  path('M18 62L39 82L11 89Z', '#ffe6b9') + path('M12 88L15 79L22 86Z', ink) +
  line('M61 21L79 39', '#ecfff5', 6) + line('M28 58L53 33', '#fff0a4', 5));

const brush = icon(
  path('M34 59Q72 3 86 9Q104 18 48 68Z', '#ffb730', 6) +
  line('M60 36L76 21', '#fff0ad', 5) + path('M34 51L45 42L60 57L50 68Z', '#b9f2ef', 5) +
  path('M8 83C24 79 13 59 32 55C52 50 62 77 43 86Q27 96 8 83Z', '#f73c68', 6) +
  line('M26 73Q27 66 33 65', '#ffdfdb', 5));
const cloth = icon(
  path('M9 38L52 20Q61 18 67 26L91 69Q95 76 86 79L39 92Q32 94 27 87L8 48Q6 42 9 38Z', '#9ae6fa', 6) +
  path('M11 36L49 22L71 65L31 82Z', '#fffdec') +
  line('M18 47L31 73M39 61L56 55', '#77d5ee', 5) +
  path('M75 6Q51 35 72 42Q100 44 75 6Z', '#57c7ff', 5) + dot(72, 31, 4, '#f3ffff'));
const bounce = icon(
  '<g transform="translate(5 6) rotate(-12 30 30) scale(.61)">' + star.slice(star.indexOf('>') + 1, -6) + '</g>' +
  path('M76 8Q78 23 92 26Q79 28 76 44Q72 29 60 26Q73 22 76 8Z', '#ff8aa4') +
  line('M20 76Q28 82 40 78L68 68Q77 65 84 70M30 91Q43 93 72 82', ink, 6));
export const activities = [
  { id: 0, name: 'Jam paint', xml: brush, hint: 'Feed Toast, then draw with jam' },
  { id: 1, name: 'Tidy up', xml: cloth, hint: 'Feed Toast, then wipe the jam off' },
  { id: 2, name: 'Bounce', xml: bounce, hint: 'Feed Toast and tap a beat' },
] as const;

export const nextArt = icon(
  path('M17 37H47V20Q48 11 56 18L89 46Q94 51 88 56L55 84Q47 90 47 80V64H17Q10 64 10 57V44Q10 37 17 37Z', '#70db6e', 7) +
  line('M21 46H51M58 32L70 42', '#e8ffbc', 5));
