const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const defaults = require('../src/defaults');

const ids = (state) => store.visible(state, 'win').map((i) => i.id);
const [a, b, c] = defaults.map((d) => d.id);

test('初期の一覧に ID の重複がない', () => {
  assert.equal(new Set(defaults.map((d) => d.id)).size, defaults.length);
});

test('削除した項目は、戻すと元の位置に入る', () => {
  const removed = store.remove(store.empty(), b);
  assert.deepEqual(ids(removed).slice(0, 2), [a, c]);
  assert.deepEqual(store.removed(removed, 'win').map((i) => i.id), [b]);
  assert.deepEqual(ids(store.restore(removed, [b])), ids(store.empty()));
});

test('並べ替え', () => {
  assert.deepEqual(ids(store.move(store.empty(), c, a)).slice(0, 3), [c, a, b]);
  assert.equal(ids(store.move(store.empty(), a, null)).at(-1), a);
});

test('保存データが古い・壊れているときも、一覧を表示できる', () => {
  assert.deepEqual(ids(store.normalize(undefined)), ids(store.empty()));
  const loaded = store.normalize({ order: ['なくなった項目', b], hidden: ['なくなった項目'] });
  assert.equal(ids(loaded)[0], b);
  assert.equal(ids(loaded).length, defaults.length);
});
