function ease(t: number, a: number, b: number) {
  'worklet';
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

function pulse(t: number, from: number, peak: number, end: number) {
  'worklet';
  return ease(t, from, peak) * (1 - ease(t, peak, end));
}

// t is relative to crown contact in milliseconds. The reactions are sampled
// directly from the scene clock, including when the OS drops a frame.
export function coronationAct(t: number, direction: number, jump: number) {
  'worklet';
  const watch = 1 - ease(t, -37, 150);
  const gasp = ease(t, -485, -120);
  const press = pulse(t, -26, 68, 158);
  const joy = ease(t, 76, 219);
  const arms = ease(t, 72, 274);
  const wave = arms * (1 - ease(t, 1090, 1640)) * Math.sin((t - 274) * 0.018);
  const blink = Math.max(pulse(t, -60, 40, 178), pulse(t, 746, 802, 907));
  const grin = joy * (1 + 0.14 * jump + 0.055 * Math.sin((t - 200) / 73));
  return {
    // Look straight at the viewer as the crown settles.
    lookX: Math.min(1, Math.max(-1, direction)) * watch,
    lookY: -watch * (0.83 + 0.17 * gasp) - 0.25 * jump,
    watch, gasp, press, joy, grin, blink, arms, wave,
    shade: ease(t, -152, 20) * (0.68 + 0.32 * press),
    ground: ease(t, -1035, -750) * (1 - 0.47 * jump),
    leftGlint: Math.max(pulse(t, -1000, -800, -628), pulse(t, 232, 408, 634), pulse(t, 1322, 1513, 1781)),
    gemGlint: Math.max(pulse(t, -602, -460, -309), pulse(t, 470, 648, 860), pulse(t, 1094, 1240, 1430)),
    sweep: t < 0 ? ease(t, -734, -330) : ease(t, 275, 708),
    jump,
  };
}

// Shoulder, angle and scale in the same coordinate system as the bread.
// Opposite phases on the two sides keep the cheer slightly asymmetric.
export function cheeringArm(side: -1 | 1, act: ReturnType<typeof coronationAct>) {
  'worklet';
  const { arms, wave, jump, press, gasp } = act;
  return {
    x: side * (80 + 9 * arms),
    y: 36 - 24 * arms,
    angle: 1.05 - 0.26 * gasp + 0.44 * press - 0.86 * arms + side * 0.15 * wave - 0.12 * jump,
    scale: 0.68 + 0.375 * arms,
  };
}
