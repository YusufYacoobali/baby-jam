import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crownCharge, crownDive, crownImpact, crownRest, crownShine } from '../src/ui/coronationMotion.ts';

// Both stingers use the same simple mono PCM format as the other kitchen
// sounds. Check the actual sample positions against the animation clock.
function clip(name) {
  const wav = readFileSync(new URL(`../assets/audio/${name}.wav`, import.meta.url));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.toString('ascii', 36, 40), 'data');
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
  const samplesPerMs = wav.readUInt32LE(24) / 1000;
  const samples = Array.from({ length: (wav.length - 44) / 2 }, (_, i) =>
    Math.abs(wav.readInt16LE(44 + i * 2)) / 32768);
  const peak = Math.max(...samples);
  assert.ok(peak > 0.3 && peak < 0.9, `${name} should leave headroom for overlapping sounds`);
  assert.ok(Math.max(...samples.slice(-10 * samplesPerMs)) < 0.01, `${name} should fade out cleanly`);
  return { peakAt: samples.indexOf(peak) / samplesPerMs, duration: samples.length / samplesPerMs };
}

test('the crown swoosh peaks in the dive and clears before impact', () => {
  const sweep = clip('charge');
  assert.ok(crownCharge + sweep.peakAt > crownDive);
  assert.ok(crownCharge + sweep.duration < crownImpact);
});

test('the crown strikes on contact and rings through the sparkle before fading', () => {
  const hit = clip('crown');
  assert.ok(hit.peakAt < 16);
  assert.ok(crownImpact + hit.duration > crownShine);
  assert.ok(crownImpact + hit.duration < crownRest);
});
