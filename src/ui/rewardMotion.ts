export const rewardImpact = 360;
export const rewardRebound = 565;
export const rewardDuration = 3100;

function ease(t: number) {
  'worklet';
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

// The sealed jar rises out of the pour, lands on the main haptic beat,
// then touches back down on the lighter beat. Keep the base on the counter
// as the glass squashes. The flight takes over from the exact resting pose.
export function jarLanding(timeMs: number) {
  'worklet';
  const t = timeMs - rewardImpact;
  const second = rewardRebound - rewardImpact;
  if (t <= -190 || t >= second + 260) return { y: 0, angle: 0, scaleX: 1, scaleY: 1 };
  const rise = ease((t + 190) / 109) * (1 - ease((t + 81) / 81));
  const hit = ease((t + 52) / 52) * (1 - ease(t / 89));
  const hop = ease(t / 104) * (1 - ease((t - 104) / (second - 104)));
  const after = ease((t - second + 52) / 52) * Math.exp(-Math.max(0, t - second) / 77)
    * Math.cos(Math.max(0, t - second) * 0.036) * (1 - ease((t - second - 180) / 80));
  const squash = 0.125 * hit - 0.041 * hop + 0.054 * after;
  return {
    y: 0.47 * squash - 0.063 * rise - 0.025 * hop,
    angle: -2.8 * rise + 1.2 * hit - 1.8 * hop + 0.95 * after,
    scaleX: 1 + 0.82 * squash + 0.055 * hop - 0.028 * rise,
    scaleY: 1 - squash + 0.026 * rise,
  };
}

// Apply translations in screen points, then rotation in degrees and uniform
// scale about the centre of the kitchen. Sample the reveal clock directly so
// skipped frames, refresh rate and dismissing a reward leave no residual shake.
export function rewardMotion(timeMs: number, tier: 0 | 1 | 2, unit: number) {
  'worklet';
  const age = timeMs - rewardImpact;
  if (!(age > -260 && age < 560 && unit > 0)) return { x: 0, y: 0, rotation: 0, scale: 1 };

  // A gentle rising rattle, then a single down-right hit with a heavier,
  // slower vertical rebound. The last oscillation eases all the way to rest.
  const power = tier === 2 ? 1 : tier === 1 ? 0.91 : 0.72;
  const distance = Math.min(unit / 380, 1.05) * power;
  const strike = ease(1 + age / 18);
  const windup = ease((age + 260) / 240) * (1 - strike);
  const t = Math.max(0, age);
  const kick = strike * Math.exp(-t / 142) * ease((560 - t) / 160);
  return {
    x: distance * (1.55 * windup * Math.sin(age * 0.073) + 4.5 * kick * Math.cos(t * 0.063)),
    y: distance * (windup * (-1.3 + 0.5 * Math.sin(age * 0.047)) + 8.25 * kick * Math.cos(t * 0.046)),
    rotation: power * (0.08 * windup * Math.sin(age * 0.062) + 0.24 * kick * Math.cos(t * 0.052)),
    // Zoom follows the envelope, never the direction of the shake. This
    // covers the moving corners without a second pulse on every reversal.
    scale: 1 + power * (0.023 * windup + 0.075 * kick),
  };
}
