const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const defaults = require('../src/defaults');

const ids = (state) => store.visible(state, 'win').map((i) => i.id);
const first = (state, platform = 'win') => store.visible(state, platform)[0];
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

test('キーの編集は、その OS の表示だけを変える', () => {
  const edited = store.edit(store.empty(), a, 'win', '新しい名前', 'ctrl+1');
  assert.equal(first(edited).keys, 'ctrl+1');
  assert.equal(first(edited, 'mac').keys, defaults[0].keys.mac);
  assert.equal(first(edited, 'mac').label, '新しい名前');
  assert.deepEqual(store.edit(edited, a, 'win', defaults[0].label, defaults[0].keys.win).edits, {});
});

test('追加した項目は一番上に入り、保存して読み直しても残る', () => {
  const added = store.add(store.empty(), 'custom:1', 'win', 'テスト', 'ctrl+9');
  const loaded = store.normalize(JSON.parse(JSON.stringify(added)));
  assert.equal(ids(loaded)[0], 'custom:1');
});

test('保存データが古い・壊れているときも、一覧を表示できる', () => {
  assert.deepEqual(ids(store.normalize(undefined)), ids(store.empty()));
  const loaded = store.normalize({ order: ['なくなった項目', b], hidden: ['なくなった項目'] });
  assert.equal(ids(loaded)[0], b);
  assert.equal(ids(loaded).length, defaults.length);
});
