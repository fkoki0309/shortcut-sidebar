const test = require('node:test');
const assert = require('node:assert/strict');
const Keys = require('../media/keys');

test('手入力のいろいろな書き方を同じ形式にそろえる', () => {
  const cases = [
    ['Ctrl + Shift + P', 'ctrl+shift+p'],
    ['Ｃｔｒｌ＋Ｐ', 'ctrl+p'],
    ['⇧⌘P', 'shift+cmd+p'],
    ['⌘ + P', 'cmd+p'],
    ['⌘+', 'cmd++'],
    ['Ctrl++', 'ctrl++'],
    ['Ctrl + K Ctrl + S', 'ctrl+k ctrl+s'],
    ['⌘K ⌘S', 'cmd+k cmd+s'],
    ['ctrl+k v', 'ctrl+k v'],
    ['Ctrl+Shift+Alt+↓', 'ctrl+shift+alt+down'],
    ['', ''],
  ];
  for (const [input, expected] of cases) assert.equal(Keys.normalize(input), expected, input);
});

test('OS に合わせて表示する', () => {
  assert.equal(Keys.text('shift+cmd+p', 'mac'), '⇧⌘P');
  assert.equal(Keys.text('ctrl+k ctrl+s', 'win'), 'Ctrl+K Ctrl+S');
  assert.deepEqual(Keys.caps('ctrl++', 'win'), [['Ctrl', '+']]);
});
