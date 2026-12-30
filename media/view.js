(function () {
  const vscode = acquireVsCodeApi();
  const $ = (id) => document.getElementById(id);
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

  // ---- 一覧 ----
  function row(item) {
    const name = el('span', { className: 'name' }, el('span', { textContent: item.label }));
    if (item.note) name.append(el('span', { className: 'note', textContent: item.note }));

    const li = el('li', { className: 'row' }, name, keyCaps(item.keys));
    li.dataset.id = item.id;
    return li;
  }

  function render() {
    list.replaceChildren(
      ...items.map((i) => row(i))
    );
    empty.hidden = items.length > 0;
    if (!items.length) {
      empty.replaceChildren(el('p', { textContent: 'ショートカットがありません。上の + から追加できます。' }));
    }
  }

  window.addEventListener('message', ({ data }) => {
    if (data.type === 'items') {
      items = data.items;
      render();
    }
  });

  vscode.postMessage({ type: 'ready', platform });
})();
