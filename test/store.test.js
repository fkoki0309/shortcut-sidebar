const test = require('node:test');
const assert = require('node:assert/strict');
const store = require('../src/store');
const defaults = require('../src/defaults');

test('初期の一覧に ID の重複がない', () => {
  assert.equal(new Set(defaults.map((d) => d.id)).size, defaults.length);
});
