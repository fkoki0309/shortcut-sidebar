// キー表記の読み取りと表示。画面とテストの両方から使う。
// 保存形式は VS Code と同じ "ctrl+shift+p" / "ctrl+k ctrl+s"。
(function (root) {
  const MODIFIERS = {
    ctrl: 'ctrl', control: 'ctrl', '⌃': 'ctrl',
    shift: 'shift', '⇧': 'shift',
    alt: 'alt', option: 'alt', opt: 'alt', '⌥': 'alt',
    cmd: 'cmd', command: 'cmd', meta: 'cmd', win: 'cmd', windows: 'cmd', super: 'cmd', '⌘': 'cmd',
  };
  const LABELS = {
    mac: { ctrl: '⌃', shift: '⇧', alt: '⌥', cmd: '⌘' },
    win: { ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt', cmd: 'Win' },
    linux: { ctrl: 'Ctrl', shift: 'Shift', alt: 'Alt', cmd: 'Super' },
  };
  const ORDER = ['ctrl', 'shift', 'alt', 'cmd'];
  const NAMED = {
    up: '↑', down: '↓', left: '←', right: '→', enter: 'Enter', space: 'Space', tab: 'Tab',
    escape: 'Esc', backspace: 'Backspace', delete: 'Delete', insert: 'Insert',
    home: 'Home', end: 'End', pageup: 'PageUp', pagedown: 'PageDown',
  };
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

  /** 表示用のキー名。["Ctrl","K"],["Ctrl","S"] のように、続けて押す単位で分ける。 */
  function caps(keys, platform) {
    return keys.split(' ').filter(Boolean).map((s) => {
      const { mods, key } = parseStroke(s);
      const name = NAMED[key] || (key.length === 1 || /^f\d+$/.test(key) ? key.toUpperCase() : key);
      return [...ORDER.filter((m) => mods.has(m)).map((m) => LABELS[platform][m]), name].filter(Boolean);
    });
  }

  const text = (keys, platform) =>
    caps(keys, platform).map((c) => c.join(platform === 'mac' ? '' : '+')).join(' ');

  /** 押されたキーを保存形式にする。修飾キーだけなら空文字。 */
  function fromEvent(e) {
    if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(e.key)) return '';
    let key;
    // 日本語入力中や Option 併用時は e.key が変わるので、英数字は物理キーで判断する
    const m = /^(?:Key|Digit)(.)$/.exec(e.code);
    if (m) key = m[1].toLowerCase();
    else if (e.code === 'Space') key = 'space';
    else if (['Process', 'Unidentified', 'Dead'].includes(e.key)) return '';
    else key = ALIASES[e.key.toLowerCase()] || e.key.toLowerCase();
    return [e.ctrlKey && 'ctrl', e.shiftKey && 'shift', e.altKey && 'alt', e.metaKey && 'cmd', key].filter(Boolean).join('+');
  }

  const api = { normalize, caps, text, fromEvent };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Keys = api;
})(globalThis);
