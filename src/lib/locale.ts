import { englishCopy } from '../content/english.ts';

export const isEnglish = (path: string) => path === '/en' || path.startsWith('/en/');
export const homeHref = (path: string) => isEnglish(path) ? '/en/' : '/';
export const alternateHref = (path: string) => isEnglish(path) ? path.slice(3) || '/' : '/en' + path;

export function translator(path: string) {
  const en = isEnglish(path);
  return (value: string) => en && Object.hasOwn(englishCopy, value) ? englishCopy[value] : value;
}

export function localizeContent<T>(value: T, path: string): T {
  if (!isEnglish(path)) return value;
  const t = translator(path);
  const translate = (item: unknown): unknown => {
    if (typeof item === 'string') return t(item);
    if (Array.isArray(item)) return item.map(translate);
    if (item && typeof item === 'object') {
      return Object.fromEntries(Object.entries(item).map(([key, entry]) => [key, translate(entry)]));
    }
    return item;
  };
  return translate(value) as T;
}
