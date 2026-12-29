import { ink, wrap } from '../../prototype/art.js';

// Paint a little gingham sunshade along the cabinet, with a sewn edge and
// scallops that fit inside the wooden surround.
export const valance = wrap(
  '<path d="M0 12H600V38H0Z" fill="#89492a" opacity=".22"/>' +
  '<path d="M0 0H600V33H0Z" fill="#fff6db"/>' +
  Array.from({ length: 12 }, (_, i) => {
    const n = i * 50;
    return `<g transform="translate(${n} 0)">
      <path d="M0 0H50V24Q25 56 0 24Z" fill="#fff3d3"/>
      <path d="M13 0H37V35Q25 41 13 35Z" fill="#ff766f" opacity=".59"/>
      <path d="M0 8H50V22H0Z" fill="#ff5f70" opacity=".42"/>
      <path d="M0 24Q25 56 50 24" fill="none" stroke="${ink}" stroke-width="5"/>
    </g>`;
  }).join(''), '0 0 600 48');

export const shelfBack = wrap(`
  <path d="M91 5V56C87 118 94 205 91 279M303 0V165Q300 212 306 290M509 0V145Q506 213 507 290"
        stroke="#dd9155" stroke-width="5" opacity=".38" fill="none"/>
  <path d="M98 0V102M310 0V123M516 0V203M52 64Q51 37 52 27M531 62V99"
        stroke="#fff4c2" stroke-width="6" opacity=".58" fill="none"/>
  <path d="M47 174Q31 143 39 109M73 61V81M276 132Q269 162 279 203M482 10V49M552 124Q565 150 554 177"
        stroke="#eaab68" stroke-width="5" opacity=".6" fill="none"/>
  <path d="M30 240H97M416 238H523" stroke="#fff4c2" stroke-width="6" opacity=".7"/>
`, '0 0 600 280', 'preserveAspectRatio="none"');

export const trail = wrap(`
  <path d="M97 71Q80 34 63 51C48 66 77 86 81 56Q86 20 17 31" stroke="#944823" stroke-width="7" stroke-dasharray="6 13" fill="none"/>
  <path d="M30 16L10 32L32 45" stroke="${ink}" stroke-width="8" fill="none"/>
`, '0 0 100 100');
export const littlePlus = wrap(`
  <path d="M50 19V81M19 50H81" stroke="${ink}" stroke-width="24"/>
`, '0 0 100 100');

export const check = wrap(`
  <circle cx="50" cy="50" r="43" fill="#9dde5b" stroke="${ink}" stroke-width="9"/>
  <path d="M28 51L44 68L74 32" stroke="${ink}" stroke-width="13" fill="none"/>
`, '0 0 100 100');
