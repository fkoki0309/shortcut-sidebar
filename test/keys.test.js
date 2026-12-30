const test = require('node:test');
const assert = require('node:assert/strict');
const Keys = require('../media/keys');
const defaults = require('../src/defaults');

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

test('初期の一覧は、表示した文字を読み直しても同じ表示になる', () => {
  for (const d of defaults) {
    for (const platform of ['win', 'mac', 'linux']) {
      const shown = Keys.text(d.keys[platform], platform);
      assert.equal(Keys.text(Keys.normalize(shown), platform), shown, d.id);
    }
  }
});

test('押したキーを読み取る', () => {
  const press = (o) => Keys.fromEvent({ key: '', code: '', ctrlKey: false, shiftKey: false, altKey: false, metaKey: false, ...o });
  assert.equal(press({ key: 'P', code: 'KeyP', ctrlKey: true, shiftKey: true }), 'ctrl+shift+p');
  assert.equal(press({ key: 'Process', code: 'KeyP', ctrlKey: true }), 'ctrl+p', '日本語入力中');
  assert.equal(press({ key: 'å', code: 'KeyA', altKey: true }), 'alt+a', 'Mac の Option 併用時');
  assert.equal(press({ key: 'ArrowUp', code: 'ArrowUp', altKey: true }), 'alt+up');
  assert.equal(press({ key: 'Control', code: 'ControlLeft', ctrlKey: true }), '', '修飾キーだけ');
});
