/**
 * Runtime-switchable localization (TR / EN).
 *
 *  - Dictionaries are plain nested JSON (locales/en.json, locales/tr.json).
 *  - Keys are dot paths: t('stages.pickle.name').
 *  - {param} interpolation; numbers are formatted for the active locale (1.5 ↔ 1,5).
 *  - Missing keys fall back to English, then to the key itself (visible in QA, never a crash).
 *  - setLocale() notifies subscribers, so UI re-renders in place – no restart.
 */
export type Locale = 'en' | 'tr';
export interface Dict { [key: string]: string | Dict }
export type Params = Record<string, string | number>;

const lookup = (d: Dict, key: string): string | Dict | undefined =>
  key.split('.').reduce<string | Dict | undefined>((o, k) => (o && typeof o === 'object' ? o[k] : undefined), d);

export function flattenKeys(d: Dict, prefix = ''): string[] {
  return Object.entries(d).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : flattenKeys(v, prefix + k + '.')));
}

export interface I18n {
  readonly locale: Locale;
  t(key: string, params?: Params): string;
  num(v: number, digits?: number): string;
  /** locale-aware percent: EN "2.5%", TR "%2,5" */
  pct(v: number, digits?: number): string;
  /** rewrite decimal points inside a fixed string for the locale ("≥ 6.4 mm" → "≥ 6,4 mm") */
  dec(s: string): string;
  has(key: string): boolean;
  setLocale(l: Locale): void;
  onChange(fn: (l: Locale) => void): () => void;
}

export function createI18n(dicts: Record<Locale, Dict>, initial: Locale = 'en'): I18n {
  let locale: Locale = initial;
  const subs = new Set<(l: Locale) => void>();
  const tag = (): string => (locale === 'tr' ? 'tr-TR' : 'en-US');
  const num = (v: number, digits = 1): string => new Intl.NumberFormat(tag(), { maximumFractionDigits: digits }).format(v);
  return {
    get locale() { return locale; },
    t(key, params) {
      const s = lookup(dicts[locale], key) ?? lookup(dicts.en, key);
      if (typeof s !== 'string') return key;
      return s.replace(/\{(\w+)\}/g, (m, k: string) => {
        const v = params?.[k];
        return v === undefined ? m : typeof v === 'number' ? num(v) : v;
      });
    },
    num,
    pct(v, digits = 1) { return locale === 'tr' ? '%' + num(v, digits) : num(v, digits) + '%'; },
    dec(s) { return locale === 'tr' ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s; },
    has(key) { return typeof lookup(dicts[locale], key) === 'string'; },
    setLocale(l) { if (l !== locale) { locale = l; subs.forEach(fn => fn(l)); } },
    onChange(fn) { subs.add(fn); return () => { subs.delete(fn); }; }
  };
}
