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

// Gravity in screen axes, m/s². A new sequence number is required even if a
// phone has been held perfectly still. Never persist raw motion samples.
export type Gravity = { x: number; y: number; z: number; sequence: number };

export function newPour() {
  'worklet';
  return {
    time: 0, elapsed: 0, active: true, running: false, closed: false, saved: false,
    down: false, started: 0, wasRunning: false, jarTap: false,
    x: 100, y: 0, aim: 0, sway: 0, velocity: 0,
    flow: 0, change: 0, strength: 1,
    previousStart: -1000, flowStarted: -1000, flowStopped: -1000,
    // Pausing by hand keeps the jar shut until a tap or a fresh lift.
    tilting: false, blocked: false,
    sequence: 0, lastReading: -1, liftedAt: -1, flatAt: -1,
    lean: 0, incline: 0,
  };
}

export type PourState = ReturnType<typeof newPour>;

// The fraction of gravity in the screen plane is sin(angle above a table).
// Start around 19°, stop around 11°. Two thresholds avoid a stuttering
// ribbon near horizontal. The strength reaches its maximum at about 70°.
const liftThreshold = 0.32;
const flatThreshold = 0.2;

export function setFlow(state: PourState, running: boolean) {
  'worklet';
  if (state.running === running || state.elapsed >= pourDuration || !state.active) return false;
  state.running = running;
  if (running) {
    state.previousStart = state.flowStarted;
    state.flowStarted = state.time;
  } else {
    state.flowStopped = state.time;
  }
  state.change = state.time;
  state.tilting = running && state.lastReading >= 0 && state.incline > flatThreshold;
  state.strength = 1;
  state.blocked = !running;
  state.liftedAt = state.flatAt = -1;
  return true;
}

export function focusPour(state: PourState, active: boolean) {
  'worklet';
  const paused = !active && setFlow(state, false);
  state.active = active;
  if (!active) {
    state.down = false;
    state.aim = 0;
    state.lastReading = -1;
    state.blocked = true;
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
  state.x = x;
  state.y = y;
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

// A quick tap on the stream steers it. A tap on the jar toggles motion.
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

// Filter inclination separately from steering. A fast left-to-right sweep
// can cancel out the signed X values without the screen ever lying flat.
function steer(state: PourState, sample: Gravity) {
  'worklet';
  const { x, y, z, sequence } = sample;
  if (state.lastReading >= 0 && state.time - state.lastReading > 650) {
    if (state.tilting && !state.down) setFlow(state, false);
    state.tilting = false;
    state.strength = 1;
    if (!state.down) state.aim = 0;
    state.lastReading = state.liftedAt = state.flatAt = -1;
  }
  if (sequence === state.sequence) return;
  state.sequence = sequence;
  const length = Math.hypot(x, y, z);
  if (!(length > 7.2 && length < 12.4)) return;
  // Discard invalid samples and let a fresh sensor start at its actual
  // angle. There is no calibration pose or dependence on the first frame.
  const alpha = state.lastReading < 0 ? 1 : 1 - Math.exp(-(state.time - state.lastReading) / 52);
  state.lean += (x / length - state.lean) * alpha;
  state.incline += (Math.hypot(x, y) / length - state.incline) * alpha;
  state.lastReading = state.time;

  if (state.down) {
    state.strength = 1;
    return;
  }
  if (state.incline <= flatThreshold) {
    state.liftedAt = -1;
    if (state.flatAt < 0) state.flatAt = state.time;
    if (state.time - state.flatAt >= 70) {
      // Leave an intentional tap on a flat table alone. Once the phone
      // is lifted, lowering it again stops even a tap-started pour.
      if (state.tilting) setFlow(state, false);
      state.blocked = false;
    }
  } else {
    state.flatAt = -1;
    if (state.incline >= liftThreshold && !state.blocked) {
      if (state.liftedAt < 0) state.liftedAt = state.time;
      if (state.time - state.liftedAt >= 55) {
        if (!state.running) setFlow(state, true);
        state.tilting = true;
      }
    } else {
      state.liftedAt = -1;
    }
  }
  const lean = state.lean;
  state.aim = state.running ? Math.sign(lean) * Math.min(1, Math.max(0, (Math.abs(lean) - 0.035) / 0.29)) : 0;
  if (state.tilting) state.strength = Math.min(1, Math.max(0.2, (state.incline - 0.04) / 0.9));
}

// Progress, falling cloth and celebration are one clock. Crossing a threshold
// emits its cue once, even if rendering stalls for several frames.
export function advancePour(state: PourState, delta: number, sample?: Gravity) {
  'worklet';
  if (!state.active || state.saved || delta <= 0) return;
  state.time += delta;
  if (sample && state.elapsed < pourDuration) steer(state, sample);
  if (state.running) {
    state.elapsed += delta * (0.48 + 0.52 * state.strength);
    if (state.elapsed >= pourDuration) {
      state.running = state.down = false;
      state.aim = 0;
      state.change = state.time - (state.elapsed - pourDuration);
      state.flowStopped = state.change;
    }
  } else if (state.elapsed >= pourDuration) {
    state.elapsed += delta;
  }
  // The stream narrows and slips away while the free surface settles.
  const step = Math.min(0.04, delta * 0.001);
  state.velocity += (state.aim - state.sway) * step * 129;
  state.velocity *= Math.exp(-step * 12);
  state.sway += state.velocity * step;
  const target = state.running ? state.strength : 0;
  state.flow += Math.min(delta / 285, Math.max(-delta / 250, target - state.flow));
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
