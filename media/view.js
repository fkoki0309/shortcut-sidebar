(function () {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const filter = $('filter');
  const list = $('list');
  const empty = $('empty');
  const toast = $('toast');
  const addSlot = $('add-slot');

  const agent = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const platform = /mac/i.test(agent) ? 'mac' : /win/i.test(agent) ? 'win' : 'linux';

  let items = [];
  let editingId = null;
  let activeId = null;
  let dragId = null;

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function icon(path) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', path);
    svg.append(p);
    return svg;
  }
  const PENCIL = 'M10.8 2.7l2.5 2.5M3 13l.7-3.2 7.6-7.6a1 1 0 0 1 1.4 0l1.1 1.1a1 1 0 0 1 0 1.4l-7.6 7.6L3 13z';
  const TRASH = 'M2.5 4h11M6 4V2.5h4V4M4 4l.6 9.5h6.8L12 4M6.6 6.5v4.5M9.4 6.5v4.5';

  function keyCaps(keys) {
    const box = el('span', { className: 'keys' });
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', Keys.text(keys, platform));
    for (const stroke of Keys.caps(keys, platform)) {
      box.append(el('span', { className: 'stroke' }, ...stroke.map((c) => el('kbd', { textContent: c }))));
    }
    return box;
  }

  // ---- 絞り込み ----
  const squash = (s) => s.normalize('NFKC').toLowerCase().replace(/[\s+]/g, '');
  const query = () => squash(filter.value);
  function matches(item, q) {
    if (!q) return true;
    const command = item.builtin ? item.id.split('.').pop() : '';
    return [item.label, item.keys, Keys.text(item.keys, platform), item.note, command].some((s) => squash(s).includes(q));
  }

  // ---- 一覧 ----
  function row(item, draggable) {
    const editButton = el('button', { type: 'button', title: '編集', onclick: () => openEdit(item.id) }, icon(PENCIL));
    const deleteButton = el('button', { type: 'button', title: '一覧から削除', onclick: () => remove(item.id) }, icon(TRASH));
    for (const b of [editButton, deleteButton]) {
      b.tabIndex = -1;
      b.setAttribute('aria-label', `${item.label}: ${b.title}`);
    }
    const name = el('span', { className: 'name' }, el('span', { textContent: item.label }));
    if (item.note) name.append(el('span', { className: 'note', textContent: item.note }));
    name.append(el('span', { className: 'actions' }, editButton, deleteButton));

    const li = el('li', { className: 'row', draggable, tabIndex: -1 }, name, keyCaps(item.keys));
    li.dataset.id = item.id;
    li.dataset.vscodeContext = JSON.stringify({ webviewSection: 'item', itemId: item.id, builtin: item.builtin });
    return li;
  }

  function render() {
    const hadFocus = document.activeElement && document.activeElement.closest('.row');
    const q = query();
    const shown = items.filter((i) => i.id === editingId || matches(i, q));
    const openForm = editingId && list.querySelector('form');

    list.replaceChildren(
      ...shown.map((i) => (i.id === editingId ? el('li', { className: 'editing' }, openForm || form(i)) : row(i, !q)))
    );
    if (!shown.some((i) => i.id === activeId)) activeId = null;
    const active = rowOf(activeId) || list.querySelector('.row');
    if (active) {
      active.tabIndex = 0;
      if (hadFocus) active.focus({ preventScroll: true });
    }

    empty.hidden = shown.length > 0;
    if (!shown.length) {
      if (items.length) {
        empty.replaceChildren(`「${filter.value.trim()}」に一致するショートカットはありません。`);
      } else {
        empty.replaceChildren(
          el('p', { textContent: 'ショートカットがありません。上の + から追加できます。' }),
          el('button', { type: 'button', className: 'primary', textContent: '初期状態に戻す', onclick: () => vscode.postMessage({ type: 'reset' }) })
        );
      }
    }
  }

  const rowOf = (id) => [...list.querySelectorAll('.row')].find((r) => r.dataset.id === id) || null;

  function setActive(r) {
    list.querySelectorAll('.row[tabindex="0"]').forEach((x) => (x.tabIndex = -1));
    r.tabIndex = 0;
    activeId = r.dataset.id;
  }

  function remove(id) {
    const r = rowOf(id);
    const next = r && (r.nextElementSibling || r.previousElementSibling);
    if (next && next.dataset.id) activeId = next.dataset.id;
    vscode.postMessage({ type: 'delete', id });
  }

  function moveTo(id, beforeId) {
    // 返事を待たずに並べ替えて、動きを滑らかに見せる
    const item = items.find((i) => i.id === id);
    if (!item || id === beforeId) return;
    items = items.filter((i) => i.id !== id);
    const at = beforeId === null ? items.length : items.findIndex((i) => i.id === beforeId);
    items.splice(at, 0, item);
    render();
    vscode.postMessage({ type: 'move', id, beforeId });
  }

  // ---- 追加・編集フォーム ----
  function form(item) {
    const name = el('input', { type: 'text', value: item ? item.label : '', placeholder: '例: 行を削除', spellcheck: false });
    const keys = el('input', { type: 'text', value: item ? Keys.text(item.keys, platform) : '', spellcheck: false, autocomplete: 'off' });
    keys.placeholder = platform === 'mac' ? '例: cmd+shift+k' : '例: Ctrl+Shift+K';
    const record = el('button', { type: 'button', className: 'secondary', textContent: '押して入力' });
    const error = el('p', { className: 'error', hidden: true });
    error.setAttribute('role', 'alert');

    let recording = false;
    let strokes = [];
    let timer;
    const stop = () => {
      clearTimeout(timer);
      recording = false;
      record.textContent = '押して入力';
      keys.classList.remove('recording');
      keys.readOnly = false;
    };
    const start = () => {
      recording = true;
      strokes = [];
      record.textContent = '中止';
      keys.classList.add('recording');
      keys.readOnly = true;
      keys.dataset.before = keys.value;
      keys.value = 'キーを押してください';
      keys.focus();
    };
    const cancelRecording = () => {
      if (!strokes.length) keys.value = keys.dataset.before;
      stop();
    };
    record.onmousedown = (e) => e.preventDefault(); // 入力欄のフォーカスを保つ
    record.onclick = () => (recording ? cancelRecording() : start());
    keys.onblur = () => recording && cancelRecording();
    keys.addEventListener('keydown', (e) => {
      if (!recording) return;
      // VS Code 側のショートカットが動かないように、ここで止める
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const stroke = Keys.fromEvent(e);
      if (!stroke) return;
      strokes.push(stroke);
      keys.value = Keys.text(strokes.join(' '), platform);
      clearTimeout(timer);
      // Ctrl+K Ctrl+S のような 2 段階のキーのため、少しだけ次を待つ
      if (strokes.length === 2) stop();
      else timer = setTimeout(stop, 1200);
    });

    const f = el('form', { className: 'form' },
      el('label', {}, '名前', name),
      el('label', {}, 'キー', el('span', { className: 'with-button' }, keys, record)),
      error,
      el('p', { className: 'hint', textContent: 'この一覧の表示だけが変わります。VS Code のキー割り当ては変わりません。' }),
      el('div', { className: 'buttons' },
        el('button', { type: 'submit', className: 'primary', textContent: item ? '保存' : '追加' }),
        el('button', { type: 'button', className: 'secondary', textContent: 'キャンセル', onclick: close }))
    );
    function close() {
      stop();
      if (item) {
        editingId = null;
        activeId = item.id;
        render();
        const r = rowOf(item.id);
        if (r) r.focus();
      } else {
        addSlot.replaceChildren();
      }
    }
    f.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing) {
        e.stopPropagation();
        close();
      }
    });
    f.onsubmit = (e) => {
      e.preventDefault();
      if (recording) stop();
      const label = name.value.trim();
      const value = Keys.normalize(keys.value);
      const missing = !label ? name : !value ? keys : null;
      error.hidden = !missing;
      if (missing) {
        error.textContent = missing === name ? '名前を入力してください。' : 'キーを入力してください。';
        missing.focus();
        return;
      }
      if (item) {
        item.label = label;
        item.keys = value;
        item.note = '';
        close();
        vscode.postMessage({ type: 'edit', id: item.id, label, keys: value });
      } else {
        filter.value = '';
        saveFilter();
        close();
        window.scrollTo(0, 0);
        vscode.postMessage({ type: 'add', label, keys: value });
      }
    };
    setTimeout(() => {
      name.focus();
      name.select();
    });
    return f;
  }

  function openEdit(id) {
    addSlot.replaceChildren();
    list.querySelectorAll('.editing').forEach((n) => n.remove());
    editingId = id;
    render();
    const li = list.querySelector('.editing');
    if (li) li.scrollIntoView({ block: 'nearest' });
  }

  function openAdd() {
    if (editingId) {
      editingId = null;
      render();
    }
    if (!addSlot.firstChild) addSlot.append(form(null));
    window.scrollTo(0, 0);
  }

  // ---- 削除の取り消し ----
  let toastTimer;
  function showDeleted(id, label) {
    clearTimeout(toastTimer);
    const undo = el('button', { type: 'button', textContent: '元に戻す' });
    undo.onclick = () => {
      toast.hidden = true;
      activeId = id;
      vscode.postMessage({ type: 'undoDelete', id });
    };
    toast.replaceChildren(el('span', { textContent: `「${label}」を削除しました` }), undo);
    toast.hidden = false;
    toastTimer = setTimeout(() => (toast.hidden = true), 8000);
  }

  // ---- イベント ----
  const saveFilter = () => vscode.setState({ filter: filter.value });
  filter.value = (vscode.getState() || {}).filter || '';
  filter.addEventListener('input', () => {
    saveFilter();
    render();
  });
  filter.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && filter.value) {
      e.stopPropagation();
      filter.value = '';
      saveFilter();
      render();
    } else if (e.key === 'ArrowDown') {
      const first = list.querySelector('.row');
      if (first) {
        e.preventDefault();
        setActive(first);
        first.focus();
      }
    }
  });

  list.addEventListener('focusin', (e) => {
    const r = e.target.closest('.row');
    if (r) setActive(r);
  });
  list.addEventListener('dblclick', (e) => {
    const r = e.target.closest('.row');
    if (r && !e.target.closest('button')) openEdit(r.dataset.id);
  });
  list.addEventListener('keydown', (e) => {
    const r = e.target;
    if (!r.classList.contains('row')) return;
    const rows = [...list.querySelectorAll('.row')];
    const at = rows.indexOf(r);
    const id = r.dataset.id;
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      if (!query()) {
        const pos = items.findIndex((i) => i.id === id);
        if (e.key === 'ArrowUp' && pos > 0) moveTo(id, items[pos - 1].id);
        if (e.key === 'ArrowDown' && pos < items.length - 1) moveTo(id, items[pos + 2] ? items[pos + 2].id : null);
        const moved = rowOf(id);
        if (moved) moved.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const to = rows[at + (e.key === 'ArrowUp' ? -1 : 1)];
      if (to) to.focus();
      else if (e.key === 'ArrowUp') filter.focus();
    } else if (e.key === 'Enter' || e.key === 'F2') {
      openEdit(id);
    } else if (e.key === 'Delete' || (platform === 'mac' && e.key === 'Backspace')) {
      remove(id);
    } else {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  });

  const clearMark = () => list.querySelectorAll('.before, .after').forEach((r) => r.classList.remove('before', 'after'));
  list.addEventListener('dragstart', (e) => {
    const r = e.target.closest && e.target.closest('.row');
    if (!r) return;
    dragId = r.dataset.id;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    r.classList.add('dragging');
  });
  list.addEventListener('dragover', (e) => {
    const r = e.target.closest('.row');
    if (!dragId || !r) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    clearMark();
    const box = r.getBoundingClientRect();
    r.classList.add(e.clientY < box.top + box.height / 2 ? 'before' : 'after');
  });
  list.addEventListener('drop', (e) => {
    const r = list.querySelector('.before, .after');
    if (!dragId || !r) return;
    e.preventDefault();
    let beforeId = r.dataset.id;
    if (r.classList.contains('after')) {
      const pos = items.findIndex((i) => i.id === beforeId);
      beforeId = items[pos + 1] ? items[pos + 1].id : null;
    }
    const id = dragId;
    dragId = null;
    moveTo(id, beforeId);
  });
  list.addEventListener('dragend', () => {
    dragId = null;
    clearMark();
    list.querySelectorAll('.dragging').forEach((r) => r.classList.remove('dragging'));
  });

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'items') {
      items = data.items;
      if (editingId && !items.some((i) => i.id === editingId)) editingId = null;
      render();
    } else if (data.type === 'deleted') showDeleted(data.id, data.label);
    else if (data.type === 'openAdd') openAdd();
    else if (data.type === 'openEdit') openEdit(data.id);
  });

  vscode.postMessage({ type: 'ready', platform });
})();
