import { wrap } from '../../prototype/art.js';

// A single rotating layer behind the character. Light falls off to the
// same pink as the full-screen backing, including on wide tablet screens.
const spokes = Array.from({ length: 24 }, (_, i) => {
  const length = i % 2 === 0 ? 470 : 299;
  return `<g transform="rotate(${i * 15})">
    <path d="M0 0 L-34 -${length} Q-8 -${length + 7} 29 -${length - 1} Z"
      fill="url(#flare)" opacity="${i % 2 === 0 ? 0.46 : 0.28}"/>
    <circle cx="0" cy="-${length * 0.84}" r="5" fill="#fff9bd" opacity=".28"/>
    <circle cx="0" cy="-${length * 0.89}" r="3" fill="#fff9bd" opacity=".3"/>
  </g>`;
}).join('');

export const sun = wrap(`
  <defs>
    <radialGradient id="glow">
      <stop offset="0" stop-color="#fffbdc"/><stop offset=".27" stop-color="#ffef92"/>
      <stop offset=".5" stop-color="#ffbe4e"/><stop offset=".8" stop-color="#ff7b57"/>
      <stop offset="1" stop-color="#fc698a"/>
    </radialGradient>
    <linearGradient id="flare" x1="0%" x2="0%" y1="100%" y2="0%">
      <stop offset="0" stop-color="#fffbdc"/><stop offset=".48" stop-color="#fff9aa"/>
      <stop offset="1" stop-color="#fffcd0" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="-500" y="-500" width="1000" height="1000" fill="url(#glow)"/>
  ${spokes}`, '-500 -500 1000 1000');
