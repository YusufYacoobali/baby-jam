import { ink, wrap } from '../../prototype/art.js';

export const repeatArt = wrap(`
  <path d="M28 26A31 31 0 1 1 26 70" stroke="${ink}" stroke-width="24" fill="none"/>
  <path d="M28 26A31 31 0 1 1 26 70" stroke="#ff7197" stroke-width="10" fill="none"/>
  <path d="M18 12L10 43Q9 50 17 49L49 46Z" fill="#ff7197" stroke="${ink}" stroke-width="7"/>
  <path d="M61 18Q71 21 74 27" fill="none" stroke="#fffbd0" stroke-width="4"/>
`, '0 0 100 100');

export const tinyShelf = wrap(`
  <path d="M26 22V35Q26 40 31 40H52Q58 40 58 34V24M143 21V35Q143 40 149 40H169Q174 40 174 35V23" fill="#c47148" stroke="${ink}" stroke-width="5"/>
  <path d="M12 5H188Q196 5 196 13V19Q196 27 188 27H12Q4 27 4 19V13Q4 5 12 5Z" fill="#ffbf6d" stroke="${ink}" stroke-width="7"/>
  <path d="M18 13H86M98 13H103" stroke="#fff3ad" stroke-width="6"/>
`, '0 0 200 44');

// A little spoon to play with before the first jar is made.
export const spoonArt = wrap(`
  <path d="M31 31Q65 6 115 49L272 45Q304 45 298 76Q295 91 277 90L115 82Q30 119 12 69Q7 43 31 31Z" fill="#aa4f34" opacity=".3" transform="translate(1 9)"/>
  <path d="M104 46L165 46L165 68L104 65Q65 98 27 75C1 61 6 33 33 20Q77 2 104 46Z" fill="#d1f1ed" stroke="${ink}" stroke-width="7"/>
  <path d="M25 50Q76 79 104 54Q87 81 47 77Q20 71 18 53Z" fill="#98cfd1"/>
  <path d="M29 45C37 23 76 27 88 47Q83 56 62 60Q35 59 29 45Z" fill="#82b4bb"/>
  <path d="M25 39Q38 19 64 26M74 29L78 31" fill="none" stroke="white" stroke-width="6"/>
  <path d="M140 41L263 29Q293 28 294 54Q296 81 266 82L140 70Z" fill="#ffce36" stroke="${ink}" stroke-width="7"/>
  <path d="M149 61Q275 78 290 51Q290 79 264 78L147 67Z" fill="#ffa52d"/>
  <path d="M155 48L208 43M220 42L226 41" stroke="#fff9d4" stroke-width="7"/>
  <circle cx="265" cy="54" r="12" fill="#ff6884" stroke="${ink}" stroke-width="5"/>
  <circle cx="262" cy="51" r="4" fill="#fffbe1"/>
`, '0 0 306 110');

export const littleCrown = wrap(`
  <path d="M31 153L14 57L64 86L100 26L136 86L186 57L169 153Q100 183 31 153Z" fill="#ffdc31" stroke="${ink}" stroke-width="11"/>
  <path d="M30 130Q100 153 170 130L168 150Q100 173 32 150Z" fill="#ff9f33"/>
  <circle cx="100" cy="104" r="15" fill="#ff567a" stroke="${ink}" stroke-width="8"/>
  <g fill="#fff7a5" stroke="${ink}" stroke-width="8">
    <circle cx="17" cy="55" r="12"/><circle cx="100" cy="26" r="13"/><circle cx="183" cy="55" r="12"/>
  </g>`);
