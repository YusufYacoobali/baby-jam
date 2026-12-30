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

// One shared silhouette for every undiscovered recipe. Draw the question mark
// as a chunky curved stroke so it also reads in the tiny stand icon.
const question = 'M70 104C71 74 127 73 129 100C131 124 100 119 100 137';
export const mysteryJar = wrap(`
  <path d="M24 32Q24 13 43 13H157Q176 13 176 32L187 57Q184 66 171 67Q184 77 184 96V163Q184 191 156 192H45Q16 191 16 163V96Q16 77 29 67Q16 66 13 57Z"
    fill="#74566a" stroke="${ink}" stroke-width="7"/>
  <path d="M20 146Q21 175 47 175H152Q178 175 180 146V163Q180 188 155 188H45Q20 188 20 163Z" fill="#57394d"/>
  <path d="M28 62Q41 54 51 60Q64 67 76 60Q88 53 100 60Q112 67 124 60Q136 53 149 60Q161 67 172 62"
    stroke="#57394d" stroke-width="9" fill="none"/>
  <path d="M35 31Q36 23 49 23H94M109 23H113M30 112V100Q30 85 40 81" stroke="#9f8294" stroke-width="7" fill="none"/>
  <g transform="rotate(-8 100 126)">
    <path d="${question}" stroke="${ink}" stroke-width="25" fill="none" transform="translate(0 4)"/>
    <circle cx="100" cy="166" r="13.5" fill="${ink}"/>
    <path d="${question}" stroke="#fff3c8" stroke-width="21" fill="none"/>
    <circle cx="100" cy="162" r="11.5" fill="#fff3c8"/>
  </g>
`);

export const check = wrap(`
  <circle cx="50" cy="50" r="43" fill="#9dde5b" stroke="${ink}" stroke-width="9"/>
  <path d="M28 51L44 68L74 32" stroke="${ink}" stroke-width="13" fill="none"/>
`, '0 0 100 100');
