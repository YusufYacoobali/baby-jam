// A portrait stage designed around the usable height, independent of physical
// pixels. Keep controls clear of both the camera and the home indicator.
export function kitchenLayout(width: number, height: number) {
  const w = Math.max(1, Math.min(width * 0.968, height * 0.565, 670));
  const top = Math.min(height * 0.038, w * 0.057);
  const header = Math.min(w * 0.22, height * 0.123);
  const icon = Math.max(42, Math.min(84, w * 0.149));
  const rest = height - header - top;
  const foot = Math.min(rest * 0.227, w * 0.435);
  const stand = Math.min(rest - foot, w * 1.57);
  const slack = rest - foot - stand;
  const y = top + header + slack * 0.48;
  const toast = Math.min(foot * 1.02, w * 0.416);
  const jar = toast * 0.86;
  const benchY = y + stand;
  return { w, top, header, icon, rest, foot, stand, slack, y, toast, jar, benchY };
}

export type KitchenLayout = ReturnType<typeof kitchenLayout>;

// Native Text can automatically shrink a label. Web needs a starting size
// that accounts for the wide capitals and narrow letters in Fredoka.
export function fittedName(text: string, width: number, max: number) {
  let units = 0;
  for (const char of text) {
    units += /[ iljI.,!']/.test(char) ? 0.32 : /[MWmw]/.test(char) ? 0.89
      : /[A-Z]/.test(char) ? 0.69 : /[a-z0-9]/.test(char) ? 0.56 : 1;
  }
  return Math.min(max, width / Math.max(units, 1));
}

export function labelLayout(w: number, height: number) {
  const jar = Math.min(w * 0.84, height * 0.46);
  const centerY = height * 0.258;
  return { jar, centerY, counter: centerY + jar * 0.19 };
}

export function mashLayout(w: number, height: number) {
  const size = Math.min(w, height * 0.642);
  const jar = Math.min(w * 0.41, height * 0.255);
  const extra = height - size - jar;
  const top = extra * 0.31;
  const jarTop = height - jar - extra * 0.24;
  const mouth = jarTop + jar * 0.215;
  const lip = top + size * 0.878;
  return { size, jar, top, jarTop, mouth, lip };
}
