import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recipes } from '../prototype/recipes.js';
import { C, MASH_SECONDS, R, SIDE, WAVES, activate, advance, newMash, press, release, rub, tick } from '../src/mash/physics.ts';

function wait(m, seconds) {
  const ticks = Math.ceil(seconds * 60);
  for (let i = 0; i < ticks; i++) advance(m, seconds / ticks);
}

function hold(m, item) {
  press(m, item.x, item.y);
  wait(m, 0.4);
  release(m);
}

function knead(m) {
  press(m, C, C);
  wait(m, MASH_SECONDS);
  release(m);
  wait(m, 0.4);
}

function circle(m, turns, r = 135, offset = 0) {
  press(m, C + offset + r, C);
  for (let i = 1; i <= turns * 24; i++) {
    const angle = i * Math.PI / 12;
    rub(m, C + offset + r * Math.cos(angle), C + r * Math.sin(angle));
    advance(m, 1 / 60);
  }
  release(m);
}

const events = (m, kind) => m.events.filter(e => e.kind === kind).map(e => e.id);

test('the zoom keeps fruit in their stand positions while the recipe stays sorted', () => {
  const m = newMash([0, 3, 4], false, 3, [4, 0, 3]);
  const [berry, grape, lemon] = m.whole;
  assert.deepEqual(m.whole.map(p => p.id), [0, 3, 4]);
  assert.ok(lemon.x < berry.x && berry.x < grape.x);
  assert.ok(berry.y < lemon.y && berry.y < grape.y);
  assert.deepEqual(events(m, 'squeeze'), [3]);
});

const opening = { token: 7, start: 1000, end: -1, cancelled: false, dx: 0, dy: 0 };

test('a stationary opening hold includes time before mount and bursts only the touched fruit', () => {
  for (const reduced of [true, false]) {
    for (const frames of [[1040, 1080, 1240, 1400], [1300, 1400], [1400]]) {
      const m = newMash([0, 3, 4], reduced, 4, [4, 3, 0], opening.token);
      for (const ms of frames) tick(m, ms, opening);
      assert.deepEqual(events(m, 'squeeze'), [4]);
      assert.deepEqual(events(m, 'burst'), [4]);
      assert.equal(m.down, false);
      tick(m, 1700, { ...opening, end: 1699 });
      assert.deepEqual(events(m, 'burst'), [4]);
      assert.equal(m.whole[0].pressure + m.whole[1].pressure, 0);
    }
  }
});

test('an early lift recorded before the zoom mounts charges exactly the held interval', () => {
  const m = newMash([0, 4], false, 4, [4, 0], opening.token);
  tick(m, 1800, { ...opening, end: 1075 });
  const lemon = m.whole[1];
  assert.ok(Math.abs(lemon.pressure - (0.35 + (0.075 / 0.4) * 0.65)) < 0.001);
  assert.ok(lemon.dent > 0 && lemon.dent < lemon.pressure);
  assert.equal(m.down, false);
  assert.deepEqual(events(m, 'squeeze'), [4]);
  assert.deepEqual(events(m, 'burst'), []);
});

test('a late first frame respects a 400 ms lift boundary to the millisecond', () => {
  for (const duration of [20, 399, 400, 1050]) {
    const m = newMash([0], false, 0, [0], opening.token);
    tick(m, 2500, { ...opening, end: opening.start + duration });
    assert.equal(m.down, false);
    assert.deepEqual(events(m, 'burst'), duration >= 400 ? [0] : []);
    tick(m, 3000, opening);
    assert.deepEqual(events(m, 'burst'), duration >= 400 ? [0] : []);
  }
});

test('cancelled, missing, and superseded opening gestures release without a ghost hold', () => {
  for (const stopped of [undefined, { ...opening, cancelled: true, end: 1085 }, { ...opening, token: 8 }]) {
    const m = newMash([2], false, 2, [2], opening.token);
    tick(m, 1030, opening);
    tick(m, 1540, stopped);
    tick(m, 2300, opening);
    assert.equal(m.down, false);
    assert.deepEqual(events(m, 'burst'), []);
    hold(m, m.whole[0]);
    assert.deepEqual(events(m, 'burst'), [2]);
  }
});

test('opening rubs track finger displacement without charging the zoom or the same move twice', () => {
  const m = newMash([0, 1], false, 1, [1, 0], opening.token);
  const slide = { ...opening, dx: 16 };
  tick(m, 1010, slide, 0.5);
  const pressure = m.whole[1].pressure;
  assert.ok(pressure > 0.52);
  tick(m, 1010, slide, 0.5);
  assert.equal(m.whole[1].pressure, pressure);
  tick(m, 1040, { ...slide, dx: 74, end: 1039 }, 0.5);
  assert.deepEqual(events(m, 'burst'), [1]);
  assert.equal(m.whole[0].pressure, 0);
});

test('entry and a short hold dent only the fruit touched, with partial spring-back', () => {
  const m = newMash([0, 3, 4], false, 4);
  assert.deepEqual(m.whole.map(p => p.pressure), [0, 0, 0.35]);
  const berry = m.whole[0];
  press(m, berry.x, berry.y);
  wait(m, 0.13);
  const dent = berry.dent;
  const pressure = berry.pressure;
  release(m);
  wait(m, 0.56);
  assert.ok(berry.dent > 0 && berry.dent < dent * 0.67);
  assert.equal(berry.pressure, pressure);
  assert.equal(m.whole[1].pressure, 0);
  assert.deepEqual(events(m, 'burst'), []);
  assert.equal(m.readyAt, -1);
});

test('gestures outside the pan, cancellation and rubbing empty space do not hit nearby fruit', () => {
  const m = newMash([1]);
  press(m, 0, 0);
  rub(m, C, C);
  press(m, C + 245, C);
  rub(m, C + 260, C);
  release(m);
  rub(m, C, C);
  wait(m, 1);
  assert.equal(m.whole[0].pressure, 0);
  assert.equal(m.burstCount, 0);
});

test('a short rub bursts a fruit, and a grape slide and lemon jet respond to direction', () => {
  for (const id of [0, 1, 2, 3, 4, 5]) {
    const m = newMash([id]);
    press(m, C, C);
    if (id === 3) rub(m, C, C + 114);
    else rub(m, C + 157, C);
    assert.deepEqual(events(m, 'burst'), [id]);
    assert.ok(m.poolAt >= 0);
    assert.equal(m.readyAt, -1);
    if (id === 0) assert.ok(m.drops.some(p => p.kind === 'seed'));
    if (id === 2) assert.ok(m.drops.some(p => p.kind === 'ribbon'));
    if (id === 3) assert.ok(events(m, 'pop').length);
    if (id === 4) assert.ok(m.drops.filter(p => p.vx > 350).length > m.drops.length / 2);
    if (id === 5) assert.ok(m.drops.some(p => p.kind === 'cube'));
    wait(m, 2);
    release(m);
    assert.equal(m.smoothAt, -1);
    assert.deepEqual(events(m, 'burst'), [id], 'staying down cannot trigger more bursts');
  }
});

test('idle, cancelled and off-bowl gestures cannot finish a batch', () => {
  const m = newMash([1, 4]);
  hold(m, m.whole[0]);
  hold(m, m.whole[1]);
  wait(m, 35);
  assert.equal(m.active, 0);
  assert.equal(m.readyAt, -1);
  press(m, C, C);
  wait(m, 9);
  release(m, true);
  const before = m.active;
  wait(m, 0.4);
  press(m, C, C);
  assert.equal(m.active, before);
  rub(m, C + SIDE, C);
  wait(m, 0.3);
  const offBowl = m.active;
  wait(m, 31);
  assert.equal(m.active, offBowl);
  release(m);
  wait(m, 17);
  press(m, C, C);
  wait(m, 30 - offBowl - 0.001);
  assert.equal(m.readyAt, -1);
  assert.equal(m.smoothAt, -1);
  wait(m, 0.001);
  assert.equal(m.active, 30);
  assert.equal(events(m, 'ready').length, 1);
  const pieces = m.pieces.length;
  wait(m, 12);
  assert.ok(pieces >= 6);
  assert.equal(m.pieces.length, pieces, 'holding after the ring fills preserves the chunky choice');
  assert.equal(m.active, 30);
  assert.equal(events(m, 'ready').length, 1);
  assert.equal(m.smoothAt, -1);
});

test('a stationary knead draws up different pieces at each milestone, including in reduced motion', () => {
  for (const reduced of [false, true]) {
    const m = newMash([2], reduced);
    hold(m, m.whole[0]);
    press(m, C, C);
    const pieces = new Set(m.pieces);
    for (let wave = 1; wave <= WAVES; wave++) {
      for (let i = 0; i < 60; i++) {
        wait(m, 0.1);
        for (const p of m.pieces) pieces.add(p);
        assert.ok(m.pieces.length > 0 && m.pieces.length <= 16);
        assert.equal(m.smoothAt, -1);
      }
      assert.equal(m.wave, wave);
      if (wave <= 3) assert.ok(m.pieces.some(p => p.kind === wave + 2));
      assert.equal(m.readyAt >= 0, wave === WAVES);
    }
    release(m);
    assert.ok(pieces.size > 65);
    assert.ok(events(m, 'pop').length > 60);
    assert.deepEqual(events(m, 'wave'), [1, 2, 3, 4]);
    assert.deepEqual(events(m, 'burst'), [2]);
    if (reduced) assert.equal(m.drops.length, 0);
  }
});

test('pauses between holds are idle, and a little finger jitter keeps the knead going', () => {
  const m = newMash([5]);
  hold(m, m.whole[0]);
  for (let i = 0; i < 5; i++) {
    press(m, C, C);
    for (let j = 0; j < 60; j++) {
      rub(m, C + (j % 2 ? -1 : 1), C);
      advance(m, 1 / 60);
    }
    release(m);
    wait(m, 0.45);
  }
  assert.ok(Math.abs(m.active - 5) < 1e-8);
  assert.ok(events(m, 'pop').length >= 14);
});

test('lifting just after the last piece is swept away leaves a fresh pocket to touch', () => {
  const m = newMash([0], true);
  hold(m, m.whole[0]);
  const pieces = new Set(m.pieces);
  const p = m.pieces[0];
  press(m, p.x, p.y);
  for (const piece of pieces) rub(m, piece.x, piece.y);
  assert.equal(m.pieces.length, 0);
  release(m);
  assert.ok(m.pieces.length > 0);
  assert.ok(!m.pieces.some(p => pieces.has(p)));
  wait(m, 5);
  assert.equal(m.active, 0);
  assert.equal(m.smoothAt, -1);
});

test('rhythmic taps and switch actions count elapsed play, never the number of events', () => {
  for (const assisted of [true, false]) {
    const m = newMash([2], true);
    hold(m, m.whole[0]);
    const tap = () => {
      if (assisted) activate(m);
      else {
        press(m, C, C);
        release(m);
      }
    };
    for (let i = 0; i < 180; i++) tap();
    assert.equal(m.active, 0);
    assert.equal(m.readyAt, -1);
    for (let i = 1; i <= 75; i++) {
      wait(m, 0.4);
      tap();
      assert.equal(m.readyAt >= 0, i === 75);
    }
    assert.ok(m.pieces.length >= 6);
    assert.equal(events(m, 'ready').length, 1);
  }
});

test('rapid swipes keep digging up fruit, stay time bounded and can finish silky', () => {
  for (const reduced of [true, false]) {
    const m = newMash([0, 3, 5], reduced);
    for (const p of m.whole) hold(m, p);
    press(m, C - 218, C);
    for (let i = 1; i <= 300; i++) {
      wait(m, 0.1);
      rub(m, C + (i % 2 ? 218 : -218), C);
      assert.equal(m.readyAt >= 0, i === 300);
      assert.equal(m.smoothAt, -1);
      assert.ok(m.pieces.length <= 16 && m.rings.length <= 12 && m.drops.length <= 84);
    }
    assert.ok(events(m, 'pop').length >= 140);
    assert.equal(events(m, 'ready').length, 1);
    assert.ok(m.pieces.length > 0);
    for (let i = 1; i <= 14; i++) {
      wait(m, 0.1);
      rub(m, C + (i % 2 ? 218 : -218), C);
    }
    release(m);
    assert.equal(m.pieces.length, 0);
    assert.equal(events(m, 'silky').length, 1);
  }
});

test('a suspended frame cannot skip the mash, regular ticks can complete it', () => {
  const m = newMash([4]);
  hold(m, m.whole[0]);
  tick(m, 0);
  press(m, C, C);
  tick(m, 45000);
  assert.ok(m.active <= 0.461);
  for (let i = 1; i <= 118; i++) tick(m, 45000 + i * 250);
  assert.equal(m.readyAt, -1);
  tick(m, 75000);
  assert.equal(m.active, 30);
  assert.equal(events(m, 'ready').length, 1);
});

test('every flavour bursts with 400ms holds, can be poured chunky after mashing, then stirred silky', () => {
  for (const reduced of [true, false]) {
    for (const recipe of recipes) {
      const m = newMash(recipe.ids, reduced);
      for (const p of m.whole) {
        assert.equal(m.readyAt, -1);
        hold(m, p);
        if (reduced) assert.equal(m.drops.length, 0);
      }
      wait(m, 1);
      assert.deepEqual(events(m, 'burst'), recipe.ids);
      assert.ok(m.poolAt >= 0);
      assert.equal(m.readyAt, -1);
      assert.ok(m.pieces.length >= 10);
      knead(m);
      assert.ok(m.readyAt >= m.poolAt + 30);
      assert.equal(events(m, 'ready').length, 1);
      assert.equal(m.smoothAt, -1);
      assert.ok(m.pieces.length >= 6);
      for (const piece of m.pieces) assert.ok(Math.hypot(piece.x - C, piece.y - C) + piece.r < R);
      circle(m, 3);
      assert.equal(m.pieces.length, 0, recipe.name);
      assert.ok(m.smoothAt > m.readyAt);
      assert.equal(events(m, 'silky').length, 1);
    }
  }
});

test('a fast sweep through multiple pieces pops every intersected one in a single event', () => {
  const m = newMash([0, 1]);
  for (const p of m.whole) hold(m, p);
  wait(m, 0.4);
  const [a, b] = m.pieces;
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  press(m, a.x - 67 * dx / length, a.y - 67 * dy / length);
  rub(m, b.x, b.y);
  release(m);
  assert.ok(!m.pieces.includes(a));
  assert.ok(!m.pieces.includes(b));
});

test('a fresh swipe can reach just-burst pieces before they finish bouncing', () => {
  const m = newMash([0]);
  press(m, C, C);
  rub(m, C + 160, C);
  release(m);
  const [piece] = m.pieces;
  press(m, C - R, piece.y);
  rub(m, C + R, piece.y);
  release(m);
  assert.ok(!m.pieces.includes(piece));
  assert.ok(m.seeds.length >= 10);
  wait(m, 0.5);
  assert.equal(m.trail.length, 0);
  assert.ok(m.seeds.length > 0, 'seeds linger as the groove fills back in');
  wait(m, 0.6);
  assert.equal(m.seeds.length, 0);
});

test('one quick downward swipe plays the three grape pops in succession', () => {
  const m = newMash([3]);
  press(m, C, C);
  rub(m, C, C + 177);
  release(m);
  assert.deepEqual(events(m, 'burst'), [3]);
  assert.deepEqual(events(m, 'pop'), [3]);
  wait(m, 0.09);
  assert.deepEqual(events(m, 'pop'), [3, 3]);
  wait(m, 0.55);
  assert.deepEqual(events(m, 'pop'), [3, 3, 3]);
});

test('tap targets for soft pieces and bubbles span at least 48 points on compact phones', () => {
  for (const width of [269, 308, 378]) {
    const scale = width / SIDE;
    for (const [type, r] of [['pieces', 36], ['bubbles', 23]]) {
      const m = newMash([0]);
      hold(m, m.whole[0]);
      const target = { id: 0, x: C, y: C, r, born: m.time };
      if (type === 'bubbles') {
        m.pieces = [];
        m.smoothAt = m.time;
        m.bubbles = [target];
      } else {
        m.pieces = [{ ...m.pieces[0], ...target }];
      }
      const reach = Math.max(24, (r + 19) * scale);
      press(m, C + (reach + 0.1) / scale, C, scale);
      release(m);
      assert.equal(m[type].length, 1);
      press(m, C + (reach - 0.1) / scale, C, scale);
      assert.equal(m[type].length, 0);
    }
  }
});

test('overlapping tap targets pop just the nearer bubble and leave whole fruit aim unchanged', () => {
  const m = newMash([0]);
  const scale = 269 / SIDE;
  press(m, C + m.whole[0].r + 6, C, scale);
  release(m);
  assert.equal(m.whole[0].pressure, 0);
  hold(m, m.whole[0]);
  m.pieces = [];
  m.smoothAt = m.time;
  const left = { id: 0, x: C - 45, y: C, r: 23, born: m.time };
  m.bubbles = [left, { ...left, x: C + 45 }];
  press(m, C + 1, C, scale);
  assert.deepEqual(m.bubbles, [left]);
});

test('wide swirls reach central pieces in reduced motion without idle drift', () => {
  for (const ids of [[2, 5], [4, 5]]) {
    const m = newMash(ids, true);
    for (const p of m.whole) hold(m, p);
    knead(m);
    wait(m, 0.6);
    const positions = m.pieces.map(p => [p.x, p.y]);
    wait(m, 0.6);
    assert.deepEqual(m.pieces.map(p => [p.x, p.y]), positions);
    circle(m, 3, 225);
    assert.ok(m.smoothAt >= 0);
  }
});

test('repeated tiny and off-centre swirls work with reduced motion and stop on lift', () => {
  for (const { ids, name } of recipes) {
    const batch = newMash(ids, true);
    for (const p of batch.whole) hold(batch, p);
    knead(batch);
    wait(batch, 0.6);
    for (const [radius, offset, turns] of [[20, 0, 14], [60, 90, 7], [60, -90, 7]]) {
      const m = structuredClone(batch);
      circle(m, 1, radius, offset);
      assert.ok(m.pieces.length > 0, name + ' can still be poured chunky');
      circle(m, 2, radius, offset);
      const positions = m.pieces.map(p => [p.x, p.y]);
      wait(m, 0.6);
      assert.deepEqual(m.pieces.map(p => [p.x, p.y]), positions);
      circle(m, turns - 3, radius, offset);
      assert.equal(m.pieces.length, 0, name + ' at radius ' + radius + ' offset ' + offset);
      assert.equal(events(m, 'silky').length, 1);
    }
  }
});

test('tap-only access can reach endless bubble play in reduced motion', () => {
  const m = newMash([0, 3, 4], true);
  for (let i = 0; i < 9; i++) activate(m);
  assert.deepEqual(events(m, 'burst'), [0, 3, 4]);
  assert.equal(m.smoothAt, -1);
  for (let i = 1; i <= 60; i++) {
    wait(m, 0.5);
    activate(m);
    assert.equal(m.readyAt >= 0, i === 60);
  }
  assert.equal(m.smoothAt, -1);
  wait(m, 1);
  const count = m.pieces.length;
  for (let i = 0; i < count; i++) activate(m);
  assert.ok(m.smoothAt >= 0);
  wait(m, 4);
  assert.equal(m.bubbles.length, 7);
  activate(m);
  assert.equal(m.bubbles.length, 6);
  wait(m, 2);
  assert.equal(m.bubbles.length, 7);
  assert.equal(events(m, 'silky').length, 1);
});

test('repeated stirring stays bounded and leaves no old effects', () => {
  const m = newMash([0, 2, 5]);
  for (const p of m.whole) hold(m, p);
  wait(m, 0.3);
  for (let i = 0; i < 30; i++) {
    circle(m, 3);
    assert.ok(m.drops.length <= 84 && m.bubbles.length <= 7);
    assert.ok(m.rings.length <= 12 && m.trail.length <= 38 && m.seeds.length <= 18);
    assert.ok(Number.isFinite(m.angle));
    m.events = [];
  }
  wait(m, 2);
  assert.deepEqual([m.drops, m.rings, m.trail, m.seeds], [[], [], [], []]);
});
