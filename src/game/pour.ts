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
    // A manual pause only re-arms motion after returning to the resting pose.
    tilting: false, blocked: false, neutralFor: 0, tippedFor: 0,
    uprightFor: 0, stopOnLift: false,
    sequence: 0, lastReading: -1, baseX: 0, baseY: 0, baseZ: 0,
    gx: 0, gy: 0, gz: 0,
  };
}

export type PourState = ReturnType<typeof newPour>;

const uprightHold = 175;
const sideExit = 0.24;

// Portrait gravity points down the screen (-Y) on iOS and Android. Let
// players rest at a 16° viewing angle with up to 9° of sideways lean. The
// wider exit thresholds (18° and 14°) keep a small wobble near the edge
// of the rest zone from restarting a stopped pour.
function upright(state: PourState, resting: boolean) {
  'worklet';
  return state.gy < -0.85 && Math.abs(state.gx) < (resting ? sideExit : 0.16)
    && Math.abs(state.gz) < (resting ? 0.31 : 0.275);
}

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
  state.tilting = false;
  state.stopOnLift = running && state.lastReading >= 0 && !upright(state, state.uprightFor >= uprightHold);
  state.strength = 1;
  state.blocked = !running;
  state.tippedFor = 0;
  state.neutralFor = 0;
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
    state.blocked = false;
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

// Compare unit gravity vectors instead of Euler angles. The same small tip
// works flat on a table, held upright or at any comfortable angle between.
function steer(state: PourState, dt: number, sample: Gravity) {
  'worklet';
  const { x, y, z, sequence } = sample;
  if (sequence !== state.sequence) {
    state.sequence = sequence;
    const length = Math.hypot(x, y, z);
    if (length > 7.2 && length < 12.4) {
      if (state.lastReading < 0) {
        state.baseX = state.gx = x / length;
        state.baseY = state.gy = y / length;
        state.baseZ = state.gz = z / length;
        state.blocked = false;
        state.neutralFor = state.tippedFor = state.uprightFor = 0;
        // A tap can arrive before the motion sensor finishes starting.
        state.stopOnLift = state.running && !upright(state, false);
      } else {
        const a = 1 - Math.exp(-(state.time - state.lastReading) / 62);
        state.gx += (x / length - state.gx) * a;
        state.gy += (y / length - state.gy) * a;
        state.gz += (z / length - state.gz) * a;
      }
      state.lastReading = state.time;
    }
  }
  if (state.lastReading < 0) return;
  if (state.time - state.lastReading > 650) {
    if (state.tilting && !state.down) setFlow(state, false);
    state.tilting = false;
    state.strength = 1;
    if (!state.down) state.aim = 0;
    state.lastReading = -1;
    state.tippedFor = 0;
    return;
  }
  if (state.down) {
    state.strength = 1;
    return;
  }
  if (state.running && !upright(state, true)) state.stopOnLift = true;
  if (upright(state, state.uprightFor >= uprightHold)) {
    state.uprightFor += dt;
    state.tippedFor = state.neutralFor = 0;
    // A quick rock through centre should steer continuously. A tap made
    // while already upright must still work as a hands-free control.
    if (state.uprightFor >= uprightHold) {
      if (state.tilting || state.stopOnLift) setFlow(state, false);
      state.blocked = false;
      // Follow the lift toward vertical only. This prevents re-starts from
      // a little wobble near the boundary, while making the original slant
      // a fresh forward tip once the phone has been raised.
      if (state.uprightFor - dt < uprightHold || Math.abs(state.gz) < Math.abs(state.baseZ)) {
        state.baseX = 0;
        state.baseY = state.gy;
        state.baseZ = state.gz;
      }
    }
    state.aim = 0;
    return;
  }
  state.uprightFor = 0;
  const dx = state.gx - state.baseX;
  // Near portrait, do not add a small hand lean to a small pitch change.
  const sideways = state.baseY < -0.9 && Math.abs(state.gx) < sideExit ? 0 : dx;
  const tip = Math.hypot(sideways, state.gy - state.baseY, state.gz - state.baseZ);
  // Raising a centred phone toward vertical is a brake, even if the
  // initial resting angle was flat. Keep steering available on either side.
  const lifting = Math.abs(state.gx) < 0.16 && state.gy < state.baseY - 0.03;
  const resting = tip < 0.085 || lifting;
  state.neutralFor = resting ? state.neutralFor + dt : 0;
  if (state.neutralFor > 185) {
    if (state.tilting) setFlow(state, false);
    state.blocked = false;
  }
  state.tippedFor = tip > 0.15 && !resting && !state.blocked ? state.tippedFor + dt : 0;
  if (!state.running && state.tippedFor >= 45) {
    state.tilting = setFlow(state, true);
  }
  // A tapped jar can still be steered before the player raises the phone.
  state.aim = state.running ? Math.sign(dx) * Math.min(1, Math.max(0, (Math.abs(dx) - 0.035) / 0.29)) : 0;
  if (state.tilting) state.strength = Math.min(1, 0.38 + 2.25 * tip);
}

// Progress, falling cloth and celebration are one clock. Crossing a threshold
// emits its cue once, even if rendering stalls for several frames.
export function advancePour(state: PourState, delta: number, sample?: Gravity) {
  'worklet';
  if (!state.active || state.saved || delta <= 0) return;
  state.time += delta;
  if (sample && state.elapsed < pourDuration) steer(state, Math.min(50, delta), sample);
  if (state.running) {
    state.elapsed += delta * (0.62 + 0.38 * state.strength);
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
