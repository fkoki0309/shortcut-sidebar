const vscode = require('vscode');
const crypto = require('crypto');
const store = require('./store');

const VIEW_ID = 'shortcutSidebar.list';
const STATE_KEY = 'state';

class ShortcutView {
  constructor(context) {
    this.context = context;
    this.view = undefined;
    this.ready = false;
    this.pending = [];
    this.platform = { darwin: 'mac', win32: 'win' }[process.platform] || 'linux';
  }

  get state() {
    return store.normalize(this.context.globalState.get(STATE_KEY));
  }

  async update(next) {
    await this.context.globalState.update(STATE_KEY, next);
    this.render();
  }

  resolveWebviewView(view) {
    this.view = view;
    this.ready = false;
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
    view.webview.onDidReceiveMessage((m) => this.onMessage(m));
    view.onDidChangeVisibility(() => view.visible && this.render());
    view.onDidDispose(() => {
      this.view = undefined;
      this.ready = false;
    });
    view.webview.html = this.html(view.webview, media);
  }

  html(webview, media) {
    const nonce = crypto.randomBytes(16).toString('hex');
    const uri = (f) => webview.asWebviewUri(vscode.Uri.joinPath(media, f));
    return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${uri('view.css')}">
<title>ショートカット一覧</title>
</head>
<body data-vscode-context='{"preventDefaultContextMenuItems": true}'>
<div class="search"><input id="filter" type="text" placeholder="名前やキーで絞り込み" aria-label="名前やキーで絞り込み" spellcheck="false" autocomplete="off"></div>
<div id="add-slot"></div>
<ul id="list" aria-label="ショートカット一覧"></ul>
<div id="empty" class="empty" hidden></div>
<div id="toast" class="toast" role="status" hidden></div>
<script nonce="${nonce}" src="${uri('keys.js')}"></script>
<script nonce="${nonce}" src="${uri('view.js')}"></script>
</body>
</html>`;
  }

  render() {
    if (this.ready) {
      this.view.webview.postMessage({ type: 'items', items: store.visible(this.state, this.platform) });
    }
  }

  /** 画面の準備ができていなければ、できてから送る。 */
  send(message) {
    if (this.ready) this.view.webview.postMessage(message);
    else this.pending.push(message);
  }

  async onMessage(m) {
    switch (m.type) {
      case 'ready':
        this.platform = m.platform;
        this.ready = true;
        this.render();
        this.pending.splice(0).forEach((p) => this.view.webview.postMessage(p));
        break;
      case 'delete':
        await this.delete(m.id);
        break;
      case 'undoDelete':
        await this.update(store.restore(this.state, [m.id]));
        break;
      case 'move':
        await this.update(store.move(this.state, m.id, m.beforeId));
        break;
      case 'edit':
        await this.update(store.edit(this.state, m.id, this.platform, m.label, m.keys));
        break;
      case 'add':
        await this.update(store.add(this.state, `custom:${crypto.randomUUID()}`, this.platform, m.label, m.keys));
        break;
      case 'reset':
        await this.reset();
        break;
    }
  }

  async delete(id) {
    const item = store.visible(this.state, this.platform).find((i) => i.id === id);
    if (!item) return;
    await this.update(store.remove(this.state, id));
    this.send({ type: 'deleted', id, label: item.label });
  }

  async add() {
    await vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    this.send({ type: 'openAdd' });
  }

  async restore() {
    const removed = store.removed(this.state, this.platform);
    if (!removed.length) {
      vscode.window.showInformationMessage('削除した項目はありません。');
      return;
    }
    const picked = await vscode.window.showQuickPick(
      removed.map((i) => ({ label: i.label, description: i.keys, id: i.id })),
      { canPickMany: true, title: '削除した項目を戻す', placeHolder: '戻す項目を選んでください' }
    );
    if (picked && picked.length) await this.update(store.restore(this.state, picked.map((p) => p.id)));
  }

  async reset() {
    const yes = '初期状態に戻す';
    const answer = await vscode.window.showWarningMessage(
      'ショートカット一覧を初期状態に戻しますか?',
      { modal: true, detail: '追加した項目、編集した内容、並び順、削除の状態がすべて失われます。' },
      yes
    );
    if (answer === yes) await this.update(store.empty());
  }
}

function activate(context) {
  context.globalState.setKeysForSync([STATE_KEY]);
  const view = new ShortcutView(context);
  const command = (id, fn) => vscode.commands.registerCommand(`shortcutSidebar.${id}`, fn);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_ID, view, { webviewOptions: { retainContextWhenHidden: true } }),
    // 別のウィンドウでの変更は通知されないので、戻ってきたときに描き直す
    vscode.window.onDidChangeWindowState((w) => w.focused && view.render()),
    command('add', () => view.add()),
    command('restore', () => view.restore()),
    command('reset', () => view.reset()),
    command('item.edit', (c) => c && view.send({ type: 'openEdit', id: c.itemId })),
    command('item.delete', (c) => c && view.delete(c.itemId)),
    command('item.top', (c) => c && view.update(store.move(view.state, c.itemId, view.state.order[0]))),
    command('item.keybinding', (c) =>
      c && vscode.commands.executeCommand('workbench.action.openGlobalKeybindings', `@command:${c.itemId}`))
  );
}

module.exports = { activate };
