import { wrap } from '../../prototype/art.js';

// Softer outlines and a quieter palette keep the wall behind the toys.
const ink = '#61403e';
const cream = '#fff5d3';
const red = '#ff897c';
const honey = '#ffc351';
const shade = '#26726b';
const panel = '0 0 360 548';

function mug(x: number, y: number, fill: string, decoration = '') {
  return `<g transform="translate(${x} ${y})" stroke="${ink}" stroke-width="5.5">
    <path d="M54 12H66C89 12 86 47 63 47H54V35H62C74 35 74 24 63 24H54Z" fill="${fill}"/>
    <path d="M2 5Q2 2 6 2H58Q62 2 62 6V35Q62 53 44 56H20Q2 53 2 36Z" fill="${fill}"/>
    <path d="M6 38Q13 48 34 48Q51 48 58 39Q56 51 43 53H21Q9 51 6 38" fill="${ink}" opacity=".12" stroke="none"/>
    ${decoration}
    <path d="M11 13V23" fill="none" stroke="white" stroke-width="4.5" opacity=".73"/>
  </g>`;
}

function leaf(x: number, y: number, angle: number, scale: number, fill: string) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <path d="M0 1C-20 -23 -43 -3 -28 23Q-20 35 -4 45Q0 49 4 45Q20 35 28 23C43 -3 20 -23 0 1Z"
      fill="${fill}" stroke="${ink}" stroke-width="${6 / scale}"/>
    <path d="M0 11V29" fill="none" stroke="#42955c" stroke-width="5"/>
  </g>`;
}

const valance = 'M34 38Q26 12 50 12H310Q334 12 326 38Q339 79 337 114Q315 149 286 117Q259 150 233 117Q206 150 180 117Q154 150 127 117Q100 150 74 117Q45 149 23 114Q21 79 34 38Z';
const checks = Array.from({ length: 8 }, (_, i) =>
  `<path d="M${46 + 36 * i} 14h18v${i % 3 ? 102 : 112}h-18Z" fill="${red}" opacity=".68"/>`
).join('');

const curtain = `<g stroke="${ink}" stroke-width="6">
  <rect x="13" y="22" width="334" height="15" rx="7" fill="${honey}"/>
  <circle cx="19" cy="29" r="14" fill="${honey}"/><circle cx="341" cy="29" r="14" fill="${honey}"/>
  <path d="${valance}" fill="${cream}" stroke="none"/>
  <g stroke="none">${checks}
    <path d="M33 36H327L332 54H28ZM24 78H336L337 96H23Z" fill="#fb766b" opacity=".58"/>
  </g>
  <path d="M34 38Q180 35 326 38" fill="none" stroke="#e87a68" stroke-width="4"/>
  <path d="M45 22H105M118 22H128" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>
  <path d="${valance}" fill="none"/>
</g>`;

const town = `<path d="M52 316Q92 296 138 315Q187 326 225 314Q255 298 308 312V417H52Z" fill="#cfefc1"/>
  <g stroke-width="4.5" stroke="#91818b">
    <path d="M52 409V333H71V313H99V332H122V409Z" fill="#ffc2ce"/>
    <path d="M111 409V352H164V409Z" fill="#ffda94"/>
    <path d="M195 409V325H216V308H232V325H252V409Z" fill="#ffd199"/>
    <path d="M245 408V351H308V409Z" fill="#ffaec0"/>
  </g>
  <path d="M68 351V361M90 351V361M125 366V374M147 366V374M211 340V350M231 340V350M261 368V378M285 368V378"
    fill="none" stroke="#fffbe5" stroke-width="9"/>
  <path d="M259 349Q250 316 274 283Q297 316 289 349Z" fill="#62ceb0" stroke="#519882" stroke-width="4"/>`;

const flower = `<path d="M33 18C32 7 47 11 44 20C56 19 57 33 45 33C52 45 38 49 33 39C26 50 13 42 20 33C9 31 11 18 23 20C19 10 33 8 33 18"
  stroke="none" fill="#ff8277"/><circle cx="33" cy="28" r="5" stroke="none" fill="${cream}"/>`;
const stripes = `<path d="M19 5V51M40 5V53" stroke-width="9" stroke-linecap="butt" stroke="${cream}" fill="none"/>`;

const plant = `<g stroke="${ink}" stroke-width="6">
  <path d="M52 383H125L116 430Q115 441 105 442H76Q64 441 63 432Z" fill="#ff98ad"/>
  <rect x="48" y="375" width="82" height="18" rx="8" fill="#ffbfbb"/>
  <path d="M73 406L76 422" stroke="#ffded3" fill="none"/>
  <path d="M89 376Q55 389 42 417M92 380Q121 368 144 384M82 367L92 376L99 355" fill="none"/>
</g>
${leaf(84, 352, 166, 0.83, '#81d957')}
${leaf(99, 353, -120, 0.77, '#9edd56')}
${leaf(72, 365, 78, 0.82, '#5fca5c')}
${leaf(109, 370, -65, 0.82, '#66c954')}
${leaf(89, 373, 30, 0.82, '#96e15c')}`;

export const windowFrame = wrap(`
  <g fill="${shade}" opacity=".21">
    <rect x="29" y="59" width="302" height="391" rx="17"/>
    <rect x="16" y="447" width="328" height="35" rx="16"/>
  </g>
  <rect x="30" y="64" width="300" height="393" rx="14" fill="${cream}" stroke="${ink}" stroke-width="6.5"/>
  <rect x="51" y="77" width="258" height="341" fill="#8de3fb"/>
  <path d="M52 264H308V412H52Z" fill="#b9eff7"/>
  ${town}
  <path d="M52 114Q76 146 90 138Q109 154 130 133Q155 157 180 132Q201 153 233 132Q254 153 286 134Q300 149 308 146V90H52Z"
    fill="#268da1" opacity=".15"/>
  <g stroke="${ink}" stroke-width="5.5" fill="${cream}">
    <rect x="51" y="87" width="258" height="331" fill="none"/>
    <rect x="171" y="84" width="18" height="334"/>
    <rect x="51" y="251" width="258" height="18"/>
    <rect x="13" y="442" width="334" height="31" rx="14"/>
  </g>
  <path d="M61 465H335" stroke="#f4c28a" stroke-width="6" opacity=".7"/>
  <path d="M265 164L278 151M279 171L295 155" stroke="#fff" stroke-width="6" opacity=".76"/>
  ${curtain}
  ${mug(148, 385, '#fffbe5', flower)}
  ${mug(228, 385, '#56c9eb', stripes)}
  ${plant}`, panel);

export const ivy = wrap(`
  <path d="M45 0Q50 25 33 49Q17 74 40 116" fill="none" stroke="${ink}" stroke-width="6"/>
  ${leaf(43, 26, 78, 0.69, '#7ddd56')}
  ${leaf(34, 50, -56, 0.65, '#8adb56')}
  ${leaf(32, 78, 53, 0.63, '#67ca57')}
  ${leaf(40, 112, -14, 0.56, '#8ddd55')}`, '0 0 90 150');

export const sunshine = wrap(`
  <path d="M53 4V10M53 96V102M4 53H11M95 53H102M19 18L24 23M82 82L87 87M18 87L23 82M82 23L87 18"
    stroke="#ffb923" stroke-width="7" fill="none"/>
  <circle cx="53" cy="53" r="35" fill="#ffda3e"/>
  <path d="M32 49Q39 37 45 49M61 49Q67 37 74 49" stroke-width="4.5" stroke="${ink}" fill="none"/>
  <path d="M44 58Q53 61 62 58C62 76 44 76 44 58Z" stroke="${ink}" fill="${ink}" stroke-width="3"/>
  <path d="M47 66Q53 62 59 66Q53 74 47 66Z" fill="#ff8791"/>
  <path d="M29 57H34M72 57H77" stroke="#ff9d4a" stroke-width="6"/>`, '0 0 106 106');

export const cloud = wrap(`
  <path d="M21 47C-5 47 -4 17 19 18C31 -9 63 0 65 23C89 14 96 48 73 47Z" fill="#fffef5"/>`,
  '0 0 90 50');

function plates(x: number, colors: string[], start: number, pitch: number, petals = false) {
  return colors.map((fill, i) => `<g transform="translate(${x} ${start + i * pitch})">
    <path d="${petals
      ? 'M0 11Q3 -4 25 8Q44 -5 63 8Q87 -3 88 12Q84 36 66 39H22Q3 35 0 11Z'
      : 'M0 9Q-1 3 8 3H80Q89 3 88 10Q83 25 65 26H22Q4 25 0 9Z'}"
      fill="${fill}" stroke="${ink}" stroke-width="5"/>
    <path d="M12 14L17 18" stroke="white" stroke-width="4" opacity=".62"/>
  </g>`).join('');
}

function handle(x: number, y: number, color: string) {
  return `<g transform="translate(${x} ${y})">
    <path d="M0 17V0" fill="none" stroke="${ink}" stroke-width="6"/>
    <rect x="-12" y="14" width="24" height="56" rx="11" fill="${color}" stroke="${ink}" stroke-width="6"/>
    <circle cy="27" r="3.8" fill="${ink}"/>
    <path d="M-4 38V54" stroke="white" stroke-width="4" opacity=".53"/>
  </g>`;
}

export const cabinet = wrap(`
  <g fill="${shade}" opacity=".2">
    <rect x="26" y="40" width="308" height="315" rx="24"/>
    <rect x="15" y="320" width="331" height="37" rx="16"/>
    <rect x="48" y="384" width="264" height="26" rx="13"/>
  </g>
  <g stroke="${ink}" stroke-width="6.5">
    <rect x="25" y="13" width="310" height="314" rx="31" fill="${honey}"/>
    <rect x="25" y="46" width="310" height="278" rx="24" fill="#ffdf72"/>
    <path d="M180 47V319" stroke-width="6"/>
    <rect x="48" y="70" width="106" height="215" rx="27" fill="#ba7251"/>
    <rect x="206" y="70" width="106" height="215" rx="27" fill="#ba7251"/>
  </g>
  <path d="M56 103Q57 84 72 84H130Q146 85 146 103V259Q145 276 124 276H75Q56 273 56 258Z
    M214 103Q214 84 232 84H286Q304 84 304 103V259Q304 276 285 276H232Q214 276 214 258Z" fill="#e89b68"/>
  ${mug(61, 81, '#ff9298')}
  ${mug(61, 137, '#67cfec')}
  ${plates(215, ['#ffa0a8', '#fff4d9', '#95db6a'], 84, 35, true)}
  ${plates(57, ['#ff8e96', '#ffe596', '#65d9e6'], 211, 21)}
  ${plates(215, ['#87ccf6', '#a6dc66', '#ff989e'], 211, 21)}
  <g stroke="${ink}" stroke-width="5.5" fill="#ffd487">
    <path d="M48 193H154V211H48ZM206 193H312V211H206Z"/>
    <circle cx="160" cy="190" r="13" fill="${honey}"/>
    <circle cx="200" cy="190" r="13" fill="${honey}"/>
    <rect x="13" y="312" width="334" height="33" rx="15" fill="${cream}"/>
  </g>
  <path d="M30 277Q36 299 61 299H300Q321 299 330 277V309H30Z" fill="#f8ac53" opacity=".58"/>
  <path d="M51 29H112M125 29H137M157 186L155 189M197 186L195 189M37 94V71Q37 59 50 59H84"
    stroke="#fff7c2" stroke-width="6" fill="none"/>
  <path d="M126 103L103 126M138 110L118 130M280 101L260 121M292 108L272 128"
    stroke="#f7fffa" stroke-width="8" opacity=".53"/>
  <g fill="${honey}" stroke="${ink}" stroke-width="6">
    <rect x="55" y="373" width="250" height="19" rx="9"/>
    <rect x="42" y="364" width="26" height="37" rx="13"/>
    <rect x="292" y="364" width="26" height="37" rx="13"/>
  </g>
  <g fill="${cream}" stroke="${ink}" stroke-width="6">
    <path d="M89 448H101V483H89ZM259 448H271V491H259Z"/>
    <rect x="66" y="478" width="58" height="55" rx="13"/>
    <path d="M229 501C229 477 301 477 301 501C300 545 229 545 229 501Z"/>
    <path d="M81 492V518M95 492V518M109 492V518M240 501Q265 510 290 501" fill="none"/>
  </g>
  ${handle(95, 384, red)}
  ${handle(265, 384, '#ce9aef')}`, panel);

export const whisk = wrap(`
  <g stroke="${ink}" stroke-width="6" fill="${cream}">
    <path d="M30 70H42C56 90 83 146 36 153C-11 146 16 90 30 70Z"/>
    <path d="M36 76Q11 133 36 153Q61 133 36 76Z" fill="#9ce7d5" stroke-width="5"/>
  </g>
  ${handle(36, 3, '#56c8ed')}`, '0 0 72 160');
