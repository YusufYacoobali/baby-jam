export const flightImpact = 1250;
export const flightRest = flightImpact + 1090;
export const flightEnd = flightRest + 380;
const diveStart = flightImpact - 454;

export type FlightPath = {
  width: number;
  height: number;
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

// The jar leans away from its destination as the cabinet scrolls. The
// silhouette has time to pulse before the jar banks toward it. Longer
// dives straighten earlier so the landing is visible even on a low shelf.
export function flightPose(t: number, path: FlightPath) {
  'worklet';
  const { width: w, jar, centerY, targetX, targetY, jarSize } = path;
  const side = targetX > w * 0.6 ? -1 : 1;
  const middle = Math.abs(targetX - w / 2) < w * 0.1;
  const depth = progress(targetY / w, 0.52, 1.38);
  const load = smooth(progress(t, 0, 148)) * (1 - smooth(progress(t, 148, 256)));
  const up = smooth(progress(t, 148, 540));
  const hover = smooth(progress(t, 540, 715));
  const dive = progress(t, diveStart, flightImpact);
  const turn = smooth(dive);
  // A centre jar has less distance to travel. Delay its horizontal turn
  // so the top-centre mystery remains legible under the flight path.
  const drift = middle ? turn * (1 - 0.59 * (1 - turn)) : turn;
  const bow = Math.sin(Math.PI * turn);
  const shrink = smooth(progress(t, 148, 512));
  const catchUp = smooth(progress(t, flightImpact - 130, flightImpact));
  const heldSize = w * (0.373 - hover * (middle ? 0.13 : 0.065));
  const size = jar * (1 - shrink) + heldSize * (shrink - turn) + jarSize * (turn - catchUp * 0.86);
  const lift = Math.sin(Math.PI * up);
  const stretch = lift * 0.108 + bow * 0.094;
  const apexX = w * (0.5 + side * (up * 0.225 + hover * (middle ? 0.094 : 0.038)));
  const apexY = centerY * (1 - up) + w * (up * 0.444 - lift * 0.052 - hover * (middle ? 0.068 : 0.044));
  const fall = dive * dive * (1 - depth * 0.82) + turn * depth * 0.82;
  return {
    x: apexX * (1 - drift) + targetX * drift + side * depth * w * 0.049 * Math.sin(drift * Math.PI * 2),
    y: apexY * (1 - fall) + targetY * fall - w * 0.058 * bow + load * jar * 0.071,
    angle: side * (-6 * load + 14 * up - 18 * hover + 4 * turn - (21 + depth * 10) * bow),
    scaleX: size / jar * (1 + load * 0.09 - stretch),
    scaleY: size / jar * (1 - load * 0.15 + stretch),
    opacity: 1 - progress(t, flightImpact - 32, flightImpact),
  };
}

// On the final row, sparks can fall almost to the bottom of the stage.
// Avoid allocating those unused pixels when the jar only visits the top.
export function flightCanvasHeight(path: FlightPath) {
  'worklet';
  return Math.min(path.height, Math.max(path.centerY + path.jar * 0.6, path.targetY + path.jarSize * 1.8));
}

// A short pause after the impact lets the squash read before the new colour
// rises up the silhouette. This stays independent of the shelf's text timing.
export function revealFill(t: number) {
  'worklet';
  return smooth(progress(t, flightImpact + 23, flightImpact + 290));
}
