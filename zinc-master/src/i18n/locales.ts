import en from '../../locales/en.json' with { type: 'json' };
import tr from '../../locales/tr.json' with { type: 'json' };
import type { Dict, Locale } from './i18n.ts';

export const DICTS: Record<Locale, Dict> = { en: en as Dict, tr: tr as Dict };
