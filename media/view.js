(function () {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
  const filter = $('filter');
  const list = $('list');
  const empty = $('empty');

  const agent = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  const platform = /mac/i.test(agent) ? 'mac' : /win/i.test(agent) ? 'win' : 'linux';

  let items = [];

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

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
  function row(item) {
    const name = el('span', { className: 'name' }, el('span', { textContent: item.label }));
    if (item.note) name.append(el('span', { className: 'note', textContent: item.note }));

    const li = el('li', { className: 'row' }, name, keyCaps(item.keys));
    li.dataset.id = item.id;
    return li;
  }

  function render() {
    const q = query();
    const shown = items.filter((i) => matches(i, q));

    list.replaceChildren(
      ...shown.map((i) => row(i))
    );
    empty.hidden = shown.length > 0;
    if (!shown.length) {
      if (items.length) {
        empty.replaceChildren(`「${filter.value.trim()}」に一致するショートカットはありません。`);
      } else {
        empty.replaceChildren(el('p', { textContent: 'ショートカットがありません。上の + から追加できます。' }));
      }
    }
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
    }
  });

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'items') {
      items = data.items;
      render();
    }
  });

  vscode.postMessage({ type: 'ready', platform });
})();
