import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listingsApi } from '../../api/services';
import type { Listing } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { ListingPrice } from '../market/ProductCard';
import { Modal } from '../ui/Bits';
import { Icon, type IconName } from '../ui/Icon';

type Item =
  | { kind: 'listing'; id: string; l: Listing }
  | { kind: 'page' | 'action'; id: string; label: string; icon: IconName; run: () => void };

/** Quick search: Ctrl/⌘+K or "/" — listings (keyword search) + pages + actions. */
export function CommandPalette() {
  const { t } = useI18n();
  const { paletteOpen, setPaletteOpen } = useApp();
  return (
    <Modal open={paletteOpen} onClose={() => setPaletteOpen(false)} title={t.palette.open} align="top" wide>
      {paletteOpen && <PaletteBody close={() => setPaletteOpen(false)} />}
    </Modal>
  );
}

function PaletteBody({ close }: { close: () => void }) {
  const { t, toggle: toggleLang } = useI18n();
  const { toggleTheme } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Listing[]>([]);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let alive = true;
    const h = window.setTimeout(() => {
      listingsApi
        .list({ query: q.trim() || undefined, page_size: 6 })
        .then((r) => alive && setResults(r.items))
        .catch(() => alive && setResults([]));
    }, 120);
    return () => {
      alive = false;
      window.clearTimeout(h);
    };
  }, [q]);

  const go = (to: string) => {
    close();
    nav(to);
  };

  const pages: Item[] = useMemo(
    () => [
      { kind: 'page', id: 'p-market', label: t.nav.market, icon: 'search', run: () => go('/market') },
      { kind: 'page', id: 'p-sell', label: t.nav.sell, icon: 'plus', run: () => go('/sell') },
      { kind: 'page', id: 'p-lab', label: t.nav.lab, icon: 'sparkle', run: () => go('/lab') },
      { kind: 'page', id: 'p-compare', label: t.nav.compare, icon: 'compare', run: () => go('/compare') },
      { kind: 'page', id: 'p-exchange', label: t.nav.exchange, icon: 'swap', run: () => go('/exchange') },
      { kind: 'page', id: 'p-donate', label: t.nav.donate, icon: 'gift', run: () => go('/donate') },
      { kind: 'page', id: 'p-saved', label: t.nav.saved, icon: 'heart', run: () => go('/dashboard?tab=saved') },
      { kind: 'page', id: 'p-dash', label: t.nav.dashboard, icon: 'user', run: () => go('/dashboard') },
      { kind: 'action', id: 'a-theme', label: t.palette.theme, icon: 'moon', run: () => toggleTheme() },
      { kind: 'action', id: 'a-lang', label: t.palette.lang, icon: 'globe', run: () => toggleLang() },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t],
  );

  const needle = q.trim().toLowerCase();
  const pageMatches = needle ? pages.filter((p) => p.kind !== 'listing' && p.label.toLowerCase().includes(needle)) : pages;
  const items: Item[] = [...results.map((l) => ({ kind: 'listing' as const, id: l.listing_id, l })), ...pageMatches];

  useEffect(() => setActive(0), [q, results.length]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = (it: Item) => (it.kind === 'listing' ? go(`/listing/${it.id}`) : it.run());

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) run(items[active]);
      else if (q.trim()) go(`/market?q=${encodeURIComponent(q.trim())}`);
    }
  };

  let idx = -1;
  const row = (it: Item, content: React.ReactNode) => {
    idx++;
    const i = idx;
    return (
      <li key={it.id} role="option" aria-selected={active === i} data-idx={i}>
        <button
          onMouseMove={() => setActive(i)}
          onClick={() => run(it)}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${active === i ? 'bg-accent-soft text-ink' : 'hover:bg-bg-2'}`}
        >
          {content}
          {active === i && <Icon name="enter" size={16} className="ms-auto text-muted" />}
        </button>
      </li>
    );
  };

  return (
    <div onKeyDown={onKey}>
      <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-edge bg-bg px-4">
        <Icon name="search" size={20} className="text-muted" />
        <input
          data-autofocus
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.palette.placeholder}
          dir="auto"
          className="h-14 w-full bg-transparent font-display text-lg font-semibold outline-none placeholder:text-muted"
          aria-label={t.palette.placeholder}
          aria-controls="palette-list"
          aria-activedescendant={undefined}
        />
      </div>

      <ul ref={list} id="palette-list" role="listbox" className="mt-4 max-h-[52vh] space-y-0.5 overflow-y-auto pe-1">
        {results.length > 0 && <li className="label-mono px-3 pb-1 pt-2 text-muted">{t.palette.listings}</li>}
        {results.map((l) =>
          row(
            { kind: 'listing', id: l.listing_id, l },
            <>
              <span className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-bg-2">
                {l.images?.[0] && <img src={l.images[0].storage_key_or_url} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-semibold" dir="auto">
                  {l.title}
                </span>
                <span className="block text-xs text-muted">{t.categoriesShort[l.category_id]}</span>
              </span>
              <ListingPrice l={l} className="text-sm" />
            </>,
          ),
        )}
        {pageMatches.length > 0 && <li className="label-mono px-3 pb-1 pt-3 text-muted">{t.palette.pages}</li>}
        {pageMatches.map((p) =>
          row(
            p,
            <>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sage-soft text-sage-ink">
                <Icon name={(p as { icon: IconName }).icon} size={17} />
              </span>
              <span className="font-display font-semibold">{(p as { label: string }).label}</span>
            </>,
          ),
        )}
        {items.length === 0 && <li className="px-3 py-8 text-center text-muted">{t.palette.empty}</li>}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span>{t.palette.hint}</span>
        {q.trim() && (
          <button onClick={() => go(`/market?q=${encodeURIComponent(q.trim())}`)} className="font-semibold text-sage-ink underline underline-offset-4">
            {t.palette.seeAll} →
          </button>
        )}
      </div>
    </div>
  );
}
