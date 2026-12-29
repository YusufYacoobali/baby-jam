import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShelfWriter } from '../src/game/persistence.ts';
import { readSave } from '../src/game/game.ts';

const first = readSave('{"jars":{"04":1}}');
const second = readSave('{"jars":{"04":2},"textures":{"04":"silky"}}');
const muted = { ...second, sound: false };

test('rapid lid clicks and mute changes leave the most recent complete snapshot on disk', async () => {
  const { promise, resolve } = Promise.withResolvers();
  const writes = [];
  const writer = createShelfWriter(async data => {
    writes.push(JSON.parse(data));
    await promise;
  }, assert.fail);
  const saving = writer.save(first);
  void writer.save(second);
  void writer.save(muted);
  assert.deepEqual(writes, [first]);
  resolve();
  await saving;
  assert.deepEqual(writes, [first, muted]);
  await writer.retry();
  assert.deepEqual(writes, [first, muted]);
});

test('a full disk triggers one warning and retries safely on foreground', async () => {
  const signals = [];
  const writes = [];
  let full = true;
  const writer = createShelfWriter(async data => {
    writes.push(JSON.parse(data));
    if (full) throw new Error('Disk full');
  }, failed => signals.push(failed));
  await writer.save(first);
  await writer.save(second);
  assert.deepEqual(signals, [true]);
  full = false;
  await writer.retry();
  assert.deepEqual(writes, [first, second, second]);
  assert.deepEqual(signals, [true, false]);
});

test('a failed previous write cannot replace newly collected recipes', async () => {
  const { promise, reject } = Promise.withResolvers();
  const writes = [];
  const writer = createShelfWriter(async data => {
    writes.push(JSON.parse(data));
    if (writes.length === 1) await promise;
  }, assert.fail);
  const done = writer.save(first);
  void writer.save(second);
  reject(new Error('Storage temporarily busy'));
  await done;
  assert.deepEqual(writes, [first, second]);
});
