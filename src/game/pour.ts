// The jar and the cloth lid share the 200-unit coordinates of ui/jarArt.
// Every public position is relative to the space below the kitchen header.
export function pourLayout(w: number, height: number) {
  const jar = Math.min(w * 0.855, height * 0.525);
  const jarTop = height * 0.936 - jar;
  return {
    w, height, jar, jarTop, centerX: w / 2, centerY: jarTop + jar / 2,
    counter: jarTop + jar * 0.62,
    lip: height * 0.184, mouth: jarTop + jar * 0.203,
  };
}

export type PourLayout = ReturnType<typeof pourLayout>;
export const pourDuration = 20_000;
export const lidDelay = 760;
export const celebrateDuration = 600;
export const tapLimit = 250;

export function newPour() {
  'worklet';
  return {
    time: 0, elapsed: 0, active: true, running: true, closed: false, saved: false,
    down: false, started: 0, wasRunning: false, jarTap: false,
    x: 100, y: 0, aim: 0, sway: 0, velocity: 0,
    plop: -2000, rippleX: 100, rippleY: 0, flow: 0, change: 0,
  };
}

export type PourState = ReturnType<typeof newPour>;

export function setFlow(state: PourState, running: boolean) {
  'worklet';
  if (state.running === running || state.elapsed >= pourDuration || !state.active) return false;
  state.running = running;
  state.change = state.time;
  return true;
}

export function focusPour(state: PourState, active: boolean) {
  'worklet';
  const paused = !active && setFlow(state, false);
  state.active = active;
  if (!active) {
    state.down = false;
    state.aim = 0;
  }
  return paused;
}

// Gesture points are expressed relative to the glass, not to device pixels.
export function touchPour(state: PourState, x: number, y: number) {
  'worklet';
  if (state.down || !state.active || state.elapsed >= pourDuration) return false;
  state.down = true;
  state.started = state.time;
  state.wasRunning = state.running;
  state.jarTap = y >= 22 && y <= 199 && Math.abs(x - 100) <= 89;
  state.x = state.rippleX = x;
  state.y = state.rippleY = y;
  state.plop = state.time;
  state.aim = Math.min(1, Math.max(-1, (x - 100) / 68));
  // A very short tap may begin and end between two animation frames.
  // Keep its push even after the finger lifts.
  state.velocity += (state.aim - state.sway) * 5;
  return setFlow(state, true);
}

export function movePour(state: PourState, x: number, y: number) {
  'worklet';
  if (!state.down) return;
  if (Math.hypot(x - state.x, y - state.y) > 6) state.jarTap = false;
  state.aim = Math.min(1, Math.max(-1, (x - 100) / 68));
}

// A quick tap on the stream makes a splash. A tap on the jar toggles motion.
// Holding works from either state, with a lift always leaving the level intact.
export function liftPour(state: PourState, cancelled: boolean) {
  'worklet';
  if (!state.down) return false;
  state.down = false;
  state.aim = 0;
  if (cancelled || state.time - state.started >= tapLimit || (state.jarTap && state.wasRunning)) {
    return setFlow(state, false);
  }
  return false;
}

// Progress, falling cloth and celebration are one clock. Crossing a threshold
// emits its cue once, even if rendering stalls for several frames.
export function advancePour(state: PourState, delta: number) {
  'worklet';
  if (!state.active || state.saved || delta <= 0) return;
  state.time += delta;
  if (state.running) {
    state.elapsed += delta;
    if (state.elapsed >= pourDuration) {
      state.running = state.down = false;
      state.aim = 0;
      state.change = state.time - (state.elapsed - pourDuration);
    }
  } else if (state.elapsed >= pourDuration) {
    state.elapsed += delta;
  }
  // The stream narrows and slips away while the free surface settles.
  const step = Math.min(0.04, delta * 0.001);
  state.velocity += (state.aim - state.sway) * step * 129;
  state.velocity *= Math.exp(-step * 12);
  state.sway += state.velocity * step;
  state.flow = Math.min(1, Math.max(0, state.flow + (state.running ? delta / 310 : -delta / 285)));
  if (!state.closed && state.elapsed >= pourDuration + lidDelay) {
    state.closed = true;
    return 'lid';
  }
  if (state.closed && state.elapsed >= pourDuration + lidDelay + celebrateDuration) {
    state.saved = true;
    return 'collect';
  }
}

// The cloth drops from above the jar and squashes on the rim before settling.
export function lidPose(elapsed: number, reduced: boolean) {
  'worklet';
  const age = elapsed - pourDuration - lidDelay;
  const drop = Math.min(1, Math.max(0, 1 + age / 440));
  const bounce = reduced || age < 0 ? 0 : Math.exp(-age * 0.009) * Math.sin(age * 0.029);
  return {
    opacity: reduced ? Number(age >= 0) : Math.min(1, drop * 4),
    x: reduced ? 0 : (1 - drop) * 0.045,
    y: reduced ? 0 : -0.54 * (1 - drop * drop) - Math.abs(bounce) * 0.058,
    degrees: reduced ? 0 : 10 * (1 - drop) + bounce * 5,
    squash: bounce * 0.1,
  };
}
