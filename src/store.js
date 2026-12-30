// 一覧の状態を扱う純粋関数。引数の state は書き換えず、新しい state を返す。
//   order  : 全項目の並び順(削除済みも含む。戻したときに元の位置へ入る)
//   hidden : 一覧から削除した項目
//   edits  : 初期項目への変更 { id: { label, keys: { win|mac|linux } } }
//   custom : 追加した項目     { id: { label, keys: { win|mac|linux } } }
const defaults = require('./defaults');
const defaultById = new Map(defaults.map((d) => [d.id, d]));

const empty = () => ({ order: defaults.map((d) => d.id), hidden: [], edits: {}, custom: {} });

function normalize(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const custom = { ...(s.custom || {}) };
  const known = (id) => defaultById.has(id) || Object.hasOwn(custom, id);
  const order = [...new Set(Array.isArray(s.order) ? s.order : [])].filter(known);
  const seen = new Set(order);
  for (const id of [...defaultById.keys(), ...Object.keys(custom)]) if (!seen.has(id)) order.push(id);
  return {
    order,
    hidden: (Array.isArray(s.hidden) ? s.hidden : []).filter(known),
    edits: { ...(s.edits || {}) },
    custom,
  };
}

function toItem(state, id, platform) {
  const base = defaultById.get(id);
  if (!base) {
    const c = state.custom[id];
    return { id, builtin: false, label: c.label, keys: c.keys[platform] ?? Object.values(c.keys)[0] ?? '', note: '' };
  }
  const e = state.edits[id] || {};
  const editedKeys = e.keys && e.keys[platform];
  return {
    id,
    builtin: true,
    label: e.label ?? base.label,
    keys: editedKeys ?? base.keys[platform],
    note: editedKeys === undefined ? base.note[platform] || '' : '',
  };
}

const visible = (state, platform) =>
  state.order.filter((id) => !state.hidden.includes(id)).map((id) => toItem(state, id, platform));

const removed = (state, platform) =>
  state.order.filter((id) => state.hidden.includes(id)).map((id) => toItem(state, id, platform));

const remove = (state, id) =>
  state.order.includes(id) && !state.hidden.includes(id) ? { ...state, hidden: [...state.hidden, id] } : state;

const restore = (state, ids) => ({ ...state, hidden: state.hidden.filter((h) => !ids.includes(h)) });

/** id を beforeId の直前へ移す。beforeId が null なら末尾へ。 */
function move(state, id, beforeId) {
  if (id === beforeId || !state.order.includes(id)) return state;
  const order = state.order.filter((x) => x !== id);
  const at = beforeId === null ? -1 : order.indexOf(beforeId);
  order.splice(at < 0 ? order.length : at, 0, id);
  return { ...state, order };
}

function edit(state, id, platform, label, keys) {
  const base = defaultById.get(id);
  if (!base) {
    const c = state.custom[id];
    if (!c) return state;
    return { ...state, custom: { ...state.custom, [id]: { label, keys: { ...c.keys, [platform]: keys } } } };
  }
  const prev = state.edits[id] || {};
  const next = {};
  if (label !== base.label) next.label = label;
  const nextKeys = { ...(prev.keys || {}) };
  if (keys !== base.keys[platform]) nextKeys[platform] = keys;
  else delete nextKeys[platform];
  if (Object.keys(nextKeys).length) next.keys = nextKeys;
  const edits = { ...state.edits };
  if (Object.keys(next).length) edits[id] = next;
  else delete edits[id];
  return { ...state, edits };
}

/** 追加した項目はすぐ目に入るように一番上へ置く。 */
function add(state, id, platform, label, keys) {
  return {
    ...state,
    custom: { ...state.custom, [id]: { label, keys: { [platform]: keys } } },
    order: [id, ...state.order],
  };
}

module.exports = { empty, normalize, visible, removed, remove, restore, move, edit, add };
