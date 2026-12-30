import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cheeringArm, coronationAct } from '../src/toast/coronationAct.ts';
import { stage } from '../src/toast/stage.ts';
import { coronationLayout, crownEnd, crownImpact, crownRest, heroPose } from '../src/ui/coronationMotion.ts';

test('Toast follows the crown, squeezes eyes shut at contact, then looks forward with both arms up', () => {
  const left = coronationAct(-640, -3, 0);
  const right = coronationAct(-270, 2, 0);
  assert.equal(left.lookX, -1);
  assert.equal(right.lookX, 1);
  assert.ok(right.lookY < left.lookY && left.lookY < 0);
  assert.equal(left.blink, 0);
  assert.equal(left.arms, 0);
  assert.equal(left.shade, 0);

  const squash = coronationAct(60, 0, 0);
  assert.ok(squash.blink > 0.57 && squash.press > 0.9);
  assert.ok(squash.shade > 0.9);
  const cheer = coronationAct(345, 1, 1);
  assert.ok(cheer.grin > 1 && cheer.blink === 0 && cheer.arms === 1);
  assert.notEqual(cheeringArm(-1, cheer).angle, cheeringArm(1, cheer).angle);

  const resting = coronationAct(crownRest - crownImpact - 100, 1, 0);
  assert.equal(resting.lookX, 0);
  assert.equal(resting.blink, 0);
  assert.equal(Math.abs(resting.wave), 0);
  assert.ok(resting.grin > 0.9 && resting.arms === 1);
  assert.equal(resting.ground, 1);
});

test('even in the widest squash and wave, the fingertips stay inside the stage', () => {
  const { scale, unit } = coronationLayout(360, 740, 0, 0, 740, 360, 100, 80);
  for (let t = 0; t <= crownEnd; t += 4) {
    const { stretch, tilt, jump } = heroPose(t);
    const act = coronationAct(t - crownImpact, 1, jump);
    for (const side of [-1, 1]) {
      const arm = cheeringArm(side, act);
      // Bound the curved hand by its tip controls and allow for the outline.
      for (const [x, y] of [[54, -27], [62, -57], [38, -61]]) {
        const dx = arm.scale * (x * Math.cos(arm.angle) - y * Math.sin(arm.angle));
        const dy = arm.scale * (x * Math.sin(arm.angle) + y * Math.cos(arm.angle));
        const px = (arm.x + side * dx) * (1.84 - 0.84 * stretch);
        const py = (arm.y + dy - stage.toast.pivot) * stretch;
        const edge = Math.abs(px * Math.cos(tilt) - py * Math.sin(tilt)) + 4;
        assert.ok(edge * scale < unit / 2, `hand clips at ${t} ms`);
      }
    }
  }
});
