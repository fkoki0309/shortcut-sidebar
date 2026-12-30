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
  ['editor.action.moveLinesUpAction', '行を上へ移動', 'alt+up', 'alt+up'],
  ['editor.action.moveLinesDownAction', '行を下へ移動', 'alt+down', 'alt+down'],
  ['editor.action.copyLinesDownAction', '行を下にコピー', 'shift+alt+down', 'shift+alt+down', 'ctrl+shift+alt+down'],
  ['editor.action.deleteLines', '行を削除', 'ctrl+shift+k', 'shift+cmd+k'],
  ['editor.action.formatDocument', 'コードを整形', 'shift+alt+f', 'shift+alt+f', 'ctrl+shift+i'],
  ['editor.action.revealDefinition', '定義へ移動', 'f12', 'f12'],
  ['editor.action.rename', '変数名などを一括変更', 'f2', 'f2'],
  ['editor.action.quickFix', 'クイックフィックス', 'ctrl+.', 'cmd+.'],
  ['editor.action.startFindReplaceAction', 'ファイル内で置換', 'ctrl+h', 'alt+cmd+f'],
  ['workbench.action.closeActiveEditor', 'タブを閉じる', 'ctrl+w', 'cmd+w'],
  ['workbench.action.reopenClosedEditor', '閉じたタブを開き直す', 'ctrl+shift+t', 'shift+cmd+t'],
  ['workbench.action.quickOpenPreviousRecentlyUsedEditorInGroup', '最近使ったタブに切り替え', 'ctrl+tab', 'ctrl+tab'],
  ['workbench.action.navigateBack', '前のカーソル位置に戻る', 'alt+left', 'ctrl+-', 'ctrl+alt+-'],
  ['workbench.action.navigateForward', '次のカーソル位置に進む', 'alt+right', 'ctrl+shift+-', 'ctrl+shift+-'],
];

module.exports = rows.map(([id, label, win, mac, linux, note]) => ({
  id,
  label,
  keys: { win, mac, linux: linux || win },
  note: note || {},
}));
