// Matching for the Ctrl+K search: words in any order, with one typing slip allowed in longer words.

const words = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);

/** True when the two words differ by at most one added, missing, changed or swapped letter. */
function oneSlip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (i === a.length && i === b.length) return true;
  const rest = (x, y) => a.slice(x) === b.slice(y);
  return rest(i + 1, i + 1) || rest(i + 1, i) || rest(i, i + 1)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(i + 2, i + 2));
}

/** 0 means no match; a higher number is a better match. */
export function searchScore(item, query) {
  const typed = String(query || '').trim().toLowerCase();
  if (!typed) return 1;
  const title = String(item.title || '').toLowerCase();
  if (title.startsWith(typed)) return 5;
  if (title.includes(typed)) return 4;
  const text = [item.title, item.subtitle, item.section, item.keywords].filter(Boolean).join(' ').toLowerCase();
  if (text.includes(typed)) return 3;
  const have = words(text);
  const wanted = words(typed);
  if (!wanted.length) return 0;
  if (wanted.every((word) => have.some((other) => other.includes(word)))) return 2;
  // Numbers (bills, phones, tables) must be exact; only longer words get the benefit of the doubt.
  const close = (word) => have.some((other) => other.includes(word)
    || (word.length >= 4 && !/\d/.test(word) && oneSlip(word, other)));
  return wanted.every(close) ? 1 : 0;
}

/** Matching items, best first; equal matches keep their original order. */
export function searchItems(items, query) {
  return items
    .map((item, index) => ({ item, index, score: searchScore(item, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}
