(function () {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const filter = $('filter');
  const list = $('list');
  const empty = $('empty');
  const toast = $('toast');

  const agent = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const platform = /mac/i.test(agent) ? 'mac' : /win/i.test(agent) ? 'win' : 'linux';

  let items = [];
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
    const deleteButton = el('button', { type: 'button', title: '一覧から削除', onclick: () => remove(item.id) }, icon(TRASH));
    for (const b of [deleteButton]) {
      b.tabIndex = -1;
      b.setAttribute('aria-label', `${item.label}: ${b.title}`);
    }
    const name = el('span', { className: 'name' }, el('span', { textContent: item.label }));
    if (item.note) name.append(el('span', { className: 'note', textContent: item.note }));
    name.append(el('span', { className: 'actions' }, deleteButton));

    const li = el('li', { className: 'row', draggable, tabIndex: -1 }, name, keyCaps(item.keys));
    li.dataset.id = item.id;
    return li;
  }

  function render() {
    const hadFocus = document.activeElement && document.activeElement.closest('.row');
    const q = query();
    const shown = items.filter((i) => matches(i, q));

    list.replaceChildren(
      ...shown.map((i) => row(i, !q))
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
        empty.replaceChildren(el('p', { textContent: 'ショートカットがありません。上の + から追加できます。' }));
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
      render();
    } else if (data.type === 'deleted') showDeleted(data.id, data.label);
  });

  vscode.postMessage({ type: 'ready', platform });
})();
