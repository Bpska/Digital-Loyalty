// Same rules as the web search (frontend/src/shared/utils/searchMatch.js):
// words in any order, with one typing slip allowed in longer words.

export const searchWords = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);

function oneSlip(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (i === a.length && i === b.length) return true;
  const rest = (x: number, y: number) => a.slice(x) === b.slice(y);
  return rest(i + 1, i + 1) || rest(i + 1, i) || rest(i, i + 1)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(i + 2, i + 2));
}

/** 0 means no match; a higher number is a better match. */
export function searchScore(text: string, query: string): number {
  const typed = query.trim().toLowerCase();
  if (!typed) return 1;
  const value = text.toLowerCase();
  if (value.startsWith(typed)) return 4;
  if (value.includes(typed)) return 3;
  const have = searchWords(text);
  const wanted = searchWords(typed);
  if (!wanted.length) return 0;
  if (wanted.every((word) => have.some((other) => other.includes(word)))) return 2;
  const close = (word: string) => have.some((other) => other.includes(word) || (word.length >= 4 && !/\d/.test(word) && oneSlip(word, other)));
  return wanted.every(close) ? 1 : 0;
}

export function bestMatches<T>(rows: T[], query: string, text: (row: T) => string, limit: number): T[] {
  return rows
    .map((row, index) => ({ row, index, score: searchScore(text(row), query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.row);
}
