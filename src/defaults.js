// 初期表示の一覧。上にあるものほど、よく使うと思われるもの。
// [VS Code のコマンド ID, 表示名, Windows, Mac, Linux(省略時は Windows と同じ), 補足]
const rows = [
  ['workbench.action.quickOpen', 'ファイル名で検索して開く', 'ctrl+p', 'cmd+p'],
  ['editor.action.commentLine', '行コメントの切り替え', 'ctrl+/', 'cmd+/'],
  ['workbench.action.showCommands', 'コマンドパレットを開く', 'ctrl+shift+p', 'shift+cmd+p'],
  ['workbench.action.files.save', 'ファイルを保存', 'ctrl+s', 'cmd+s'],
  ['actions.find', 'ファイル内を検索', 'ctrl+f', 'cmd+f'],
  ['workbench.action.findInFiles', '全ファイルから検索', 'ctrl+shift+f', 'shift+cmd+f'],
  ['editor.action.addSelectionToNextFindMatch', '同じ単語を次々に選択', 'ctrl+d', 'cmd+d'],
  ['workbench.action.terminal.toggleTerminal', 'ターミナルの表示 / 非表示', 'ctrl+`', 'ctrl+`', undefined,
    { win: 'JIS配列では Ctrl+@', mac: 'JIS配列では ⌃⇧@' }],
  ['workbench.action.toggleSidebarVisibility', 'サイドバーの表示 / 非表示', 'ctrl+b', 'cmd+b'],
];

module.exports = rows.map(([id, label, win, mac, linux, note]) => ({
  id,
  label,
  keys: { win, mac, linux: linux || win },
  note: note || {},
}));
