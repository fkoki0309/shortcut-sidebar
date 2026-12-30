const vscode = require('vscode');
const crypto = require('crypto');

const VIEW_ID = 'shortcutSidebar.list';

class ShortcutView {
  constructor(context) {
    this.context = context;
    this.view = undefined;
  }

  resolveWebviewView(view) {
    this.view = view;
    const media = vscode.Uri.joinPath(this.context.extensionUri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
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
<title>ショートカット一覧</title>
</head>
<body>
</body>
</html>`;
  }
}

function activate(context) {
  const view = new ShortcutView(context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_ID, view),
  );
}

module.exports = { activate };
