// キー表記の読み取りと表示。画面とテストの両方から使う。
// 保存形式は VS Code と同じ "ctrl+shift+p" / "ctrl+k ctrl+s"。
(function (root) {
  const MODIFIERS = {
    ctrl: 'ctrl', control: 'ctrl', '⌃': 'ctrl',
    shift: 'shift', '⇧': 'shift',
    alt: 'alt', option: 'alt', opt: 'alt', '⌥': 'alt',
    cmd: 'cmd', command: 'cmd', meta: 'cmd', win: 'cmd', windows: 'cmd', super: 'cmd', '⌘': 'cmd',
  };
  const ORDER = ['ctrl', 'shift', 'alt', 'cmd'];
  const ALIASES = {
    esc: 'escape', return: 'enter', del: 'delete', ins: 'insert', pgup: 'pageup', pgdn: 'pagedown',
    '↑': 'up', '↓': 'down', '←': 'left', '→': 'right',
    arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
  };

  function parseStroke(text) {
    // "ctrl++" の最後の + はキーそのもの
    const plusKey = text === '+' || text.endsWith('++');
    const parts = (plusKey ? text.slice(0, -1) : text).split('+').filter(Boolean);
    if (plusKey) parts.push('+');
    const mods = new Set();
    let key = '';
    for (const p of parts) {
      if (MODIFIERS[p]) mods.add(MODIFIERS[p]);
      else key = ALIASES[p] || p;
    }
    return { mods, key };
  }

  /** 手入力("Ctrl + Shift + P"、"⇧⌘P"、全角など)を保存形式にそろえる。 */
  function normalize(input) {
    return input
      .normalize('NFKC')
      .toLowerCase()
      .trim()
      .replace(/[⌃⇧⌥⌘]\s*(?:\+(?=\S))?\s*/g, (m) => m[0] + '+')
      .replace(/\s*\+\s*/g, '+')
      .split(/\s+/)
      .filter(Boolean)
      .map((s) => {
        const { mods, key } = parseStroke(s);
        return [...ORDER.filter((m) => mods.has(m)), key].filter(Boolean).join('+');
      })
      .join(' ');
  }
  const api = { normalize };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Keys = api;
})(globalThis);
