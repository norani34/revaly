import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nProvider';
import { Icon } from '../ui/Icon';
import { EASE } from '../ui/Motion';

/**
 * Oversized search. Rotating example queries (in both languages) show that
 * natural-language Arabic + English queries are welcome.
 */
export function SearchBar({
  initial = '',
  onSearch,
  size = 'xl',
  examples,
  placeholder,
  tone = 'light',
}: {
  initial?: string;
  onSearch?: (q: string) => void;
  size?: 'lg' | 'xl';
  examples?: string[];
  placeholder?: string;
  tone?: 'light' | 'dark';
}) {
  const { t } = useI18n();
  const nav = useNavigate();
  const reduce = useReducedMotion();
  const id = useId();
  const [q, setQ] = useState(initial);
  const [focus, setFocus] = useState(false);
  const [i, setI] = useState(0);
  const list = examples ?? t.home.searchPlaceholders;

  useEffect(() => setQ(initial), [initial]);
  useEffect(() => {
    if (reduce || q || focus) return;
    const h = window.setInterval(() => setI((n) => (n + 1) % list.length), 2800);
    return () => window.clearInterval(h);
  }, [reduce, q, focus, list.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (onSearch) onSearch(v);
    else nav(v ? `/market?q=${encodeURIComponent(v)}` : '/market');
  };

  const big = size === 'xl';
  const showRotator = !q && !focus && !placeholder;

  return (
    <form role="search" onSubmit={submit} className="w-full">
      <label htmlFor={id} className="sr-only">
        {t.home.searchLabel}
      </label>
      <div
        className={`group relative flex items-center gap-2 rounded-[1.4rem] card transition-[box-shadow,border-color] ${
          tone === 'dark' ? 'bg-night-2 text-night-ink [--bc:var(--color-night-line)]' : 'bg-surface'
        } ${big ? 'p-2 ps-5 sm:p-2.5 sm:ps-6' : 'p-1.5 ps-4'} focus-within:[--bc:var(--color-sage)] focus-within:[--ps:var(--color-sage)]`}
      >
        <Icon name="search" size={big ? 26 : 20} weight={2.4} className="shrink-0 text-muted" />
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            placeholder={placeholder ?? (focus ? list[i] : '')}
            dir="auto"
            autoComplete="off"
            enterKeyHint="search"
            className={`w-full bg-transparent font-display font-semibold outline-none placeholder:text-muted ${
              big ? 'h-13 text-lg sm:h-15 sm:text-xl md:text-2xl' : 'h-11 text-base'
            } ${tone === 'dark' ? 'placeholder:text-night-ink/35' : ''}`}
          />
          {showRotator && (
            <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden" aria-hidden>
              <AnimatePresence mode="wait">
                <motion.span
                  key={i}
                  initial={{ y: 26, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -26, opacity: 0 }}
                  transition={{ duration: 0.45, ease: EASE }}
                  dir="auto"
                  className={`truncate font-display font-semibold ${big ? 'text-lg sm:text-xl md:text-2xl' : 'text-base'} ${
                    tone === 'dark' ? 'text-night-muted' : 'text-muted'
                  }`}
                >
                  {list[i]}
                </motion.span>
              </AnimatePresence>
            </div>
          )}
        </div>
        <button
          type="submit"
          className={`shrink-0 rounded-xl bg-accent font-display font-extrabold text-on-accent transition-transform hover:brightness-95 active:scale-95 ${
            big ? 'h-12 px-5 text-base sm:h-13 sm:px-7 sm:text-lg' : 'h-10 px-4'
          }`}
        >
          <span className="hidden sm:inline">{t.home.searchBtn}</span>
          <Icon name="arrow" size={22} weight={2.6} className="sm:hidden" />
          <span className="sr-only sm:hidden">{t.home.searchBtn}</span>
        </button>
      </div>
    </form>
  );
}
