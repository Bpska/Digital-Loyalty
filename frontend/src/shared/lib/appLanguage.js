import { useCallback, useSyncExternalStore } from 'react';
import odia from '../../../../packages/translations/odia.json';

const storageKey = 'heylane_language';
const listeners = new Set();
export const normalizeLanguage = (value) =>
  String(value || '').toLowerCase().split(/[-_]/)[0] === 'or' ? 'or' : 'en';

function readLanguage() {
  try {
    return normalizeLanguage(globalThis.localStorage?.getItem(storageKey));
  } catch {
    return 'en';
  }
}

let language = readLanguage();
export const getLanguage = () => language;
export function setLanguage(value) {
  language = normalizeLanguage(value);
  try {
    globalThis.localStorage?.setItem(storageKey, language);
  } catch { /* The current session still supports switching if storage is blocked. */ }
  if (typeof document !== 'undefined') document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function translate(source, parameters = {}, code = language) {
  if (typeof source !== 'string') return source;
  let result = code === 'or' ? odia[source] ?? source : source;
  for (const [name, value] of Object.entries(parameters)) {
    result = result.replaceAll(`{${name}}`, String(value ?? ''));
  }
  return result;
}

export function useTranslation() {
  const lang = useSyncExternalStore(subscribe, getLanguage, () => 'en');
  const t = useCallback((source, parameters) => translate(source, parameters, lang), [lang]);
  return { lang, setLang: setLanguage, t };
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    language = readLanguage();
    document.documentElement.lang = language;
    listeners.forEach((listener) => listener());
  });
}
