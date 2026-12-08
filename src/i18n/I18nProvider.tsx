import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import en, { type Dict } from './en';
import ar from './ar';

export type Lang = 'en' | 'ar';

interface I18n {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  t: Dict;
  setLang: (l: Lang) => void;
  toggle: () => void;
  f: (template: string, vars: Record<string, string | number>) => string;
  num: (n: number) => string;
  price: (amount: number | null | undefined, currency: string | null | undefined) => string;
  ago: (iso: string) => string;
}

const Ctx = createContext<I18n | null>(null);
const LS = 'ec.lang';

/** Western digits in both languages: specs like "i7 / 16GB / RTX 3060" stay readable side-by-side. */
const LOCALE: Record<Lang, string> = { en: 'en-EG', ar: 'ar-EG-u-nu-latn' };

function initialLang(): Lang {
  const saved = localStorage.getItem(LS);
  if (saved === 'ar' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem(LS, lang);
  }, [lang, dir]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const toggle = useCallback(() => setLangState((l) => (l === 'en' ? 'ar' : 'en')), []);

  const value = useMemo<I18n>(() => {
    const locale = LOCALE[lang];
    const nf = new Intl.NumberFormat(locale);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    return {
      lang,
      dir,
      t: lang === 'ar' ? ar : en,
      setLang,
      toggle,
      f: (template, vars) => template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)),
      num: (n) => nf.format(n),
      price: (amount, currency) => {
        if (amount == null) return '';
        if (!currency) return nf.format(amount);
        try {
          return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
        } catch {
          return `${nf.format(amount)} ${currency}`;
        }
      },
      ago: (iso) => {
        const diff = (new Date(iso).getTime() - Date.now()) / 1000;
        const abs = Math.abs(diff);
        if (abs < 60) return rtf.format(Math.round(diff), 'second');
        if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
        if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
        if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
        return rtf.format(Math.round(diff / (86400 * 30)), 'month');
      },
    };
  }, [lang, dir, setLang, toggle]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
