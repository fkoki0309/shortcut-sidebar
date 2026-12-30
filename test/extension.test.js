const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

// VS Code の代わり。ウィンドウの切り替えだけを再現する
let provider;
let changeWindowState = () => {};
const vscode = {
  Uri: { joinPath: (...parts) => parts.join('/') },
  commands: { registerCommand: () => ({}) },
  window: {
    registerWebviewViewProvider: (_id, p) => ((provider = p), {}),
    onDidChangeWindowState: (fn) => ((changeWindowState = fn), {}),
  },
};
const load = Module._load;
Module._load = (request, ...rest) => (request === 'vscode' ? vscode : load(request, ...rest));
const { activate } = require('../src/extension');
const store = require('../src/store');

test('別のウィンドウで削除した項目は、ウィンドウに戻ると一覧から消える', async () => {
  let saved;
  let receive;
  const shown = [];
  activate({
    subscriptions: [],
    extensionUri: '',
    globalState: { get: () => saved, update: async (_key, value) => (saved = value), setKeysForSync() {} },
  });
  provider.resolveWebviewView({
    webview: { asWebviewUri: (u) => u, onDidReceiveMessage: (fn) => (receive = fn), postMessage: (m) => shown.push(m) },
    onDidChangeVisibility() {},
    onDidDispose() {},
  });
  await receive({ type: 'ready', platform: 'mac' });
  const { id } = shown.at(-1).items[0];

  saved = store.remove(store.empty(), id); // 別のウィンドウでの削除
  changeWindowState({ focused: true });
  assert.ok(!shown.at(-1).items.some((i) => i.id === id));
});
