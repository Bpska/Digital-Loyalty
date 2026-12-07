export function readCheckoutDraft(storage, key, tableId) {
  try {
    const draft = JSON.parse(storage.getItem(key) || 'null');
    if (!draft?.tableId || (tableId && draft.tableId !== tableId) || !Array.isArray(draft.items) || !draft.items.length) return null;
    if (draft.items.some(item => !item?.name || !Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0 || !Number.isFinite(Number(item.price)) || Number(item.price) < 0)) return null;
    return draft;
  } catch { return null; }
}
