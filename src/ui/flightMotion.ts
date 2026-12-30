export const flightImpact = 950;
export const flightRest = 2040;
export const flightEnd = flightRest + 380;

export type FlightPath = {
  width: number;
  jar: number;
  centerY: number;
  targetX: number;
  targetY: number;
  jarSize: number;
};

export function progress(t: number, from: number, to: number) {
  'worklet';
  return Math.max(0, Math.min(1, (t - from) / (to - from)));
}

function smooth(t: number) {
  'worklet';
  return t * t * (3 - 2 * t);
}

// Keep the two sets of lettering separate as the cabinet changes places
// with the label controls. The loose jar stays visible above both layers.
export function discoveryLayers(t: number) {
  'worklet';
  const hide = smooth(progress(t, flightRest + 32, flightRest + 206));
  const show = smooth(progress(t, flightRest + 182, flightEnd));
  return {
    entrance: smooth(progress(t, 89, 280)),
    controls: 1 - smooth(progress(t, 0, 99)) + show,
    returnJar: smooth(progress(t, flightRest + 144, flightEnd - 26)),
    hide,
  };
}

// The jar tucks right to expose its destination. At the top of the arc the
// horizontal motion turns first, then gravity takes over for the dive.
export function flightPose(t: number, path: FlightPath) {
  'worklet';
  const { width: w, jar, centerY, targetX, targetY, jarSize } = path;
  const load = smooth(progress(t, 0, 148)) * (1 - smooth(progress(t, 148, 256)));
  const up = smooth(progress(t, 148, 522));
  const dive = progress(t, 522, flightImpact);
  const easeIn = Math.min(1, dive / 0.15);
  const dip = dive * easeIn * (2 - easeIn);
  const turn = smooth(dip);
  const shrink = smooth(progress(t, 148, 515));
  const fall = smooth(progress(t, 542, flightImpact));
  const catchUp = smooth(progress(t, 820, flightImpact));
  const size = jar + (w * 0.424 - jar) * shrink + (jarSize - w * 0.424) * fall - jarSize * catchUp * 0.86;
  const stretch = Math.sin(Math.PI * up) * 0.113 + Math.sin(Math.PI * dip) * 0.077;
  const apex = w * 0.293;
  return {
    x: w * (0.5 + up * 0.202) + (targetX - w * 0.702) * turn,
    y: centerY * (1 - up) + up * apex + (targetY - apex) * dip * dip
      - w * 0.087 * Math.sin(Math.PI * dip) + load * jar * 0.071,
    angle: -6 * load + 14 * up - 14 * turn - 25 * Math.sin(Math.PI * dip),
    scaleX: size / jar * (1 + load * 0.09 - stretch),
    scaleY: size / jar * (1 - load * 0.15 + stretch),
    opacity: 1 - progress(t, 918, flightImpact),
  };
}

// A short pause after the impact lets the squash read before the new colour
// rises up the silhouette. This stays independent of the shelf's text timing.
export function revealFill(t: number) {
  'worklet';
  return smooth(progress(t, flightImpact + 23, flightImpact + 290));
}
