import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ServiceUnavailableError } from '../api/http';
import { listingsApi, searchApi } from '../api/services';
import type { Condition, Listing, ListingMode, ListingQuery } from '../api/types';
import { CardSkeleton, ProductCard } from '../components/market/ProductCard';
import { SearchBar } from '../components/market/SearchBar';
import { EmptyState, Modal } from '../components/ui/Bits';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EASE, SplitWords } from '../components/ui/Motion';
import { CATEGORIES, CATEGORY_ART } from '../data/categories';
import { useI18n } from '../i18n/I18nProvider';
import { useApp, useAsync } from '../state/AppState';

type SearchMode = 'browse' | 'semantic' | 'keyword' | 'fallback-preview' | 'fallback-unreachable';
const CONDITIONS: Condition[] = ['new', 'like_new', 'good', 'fair', 'for_parts'];
const MODES: ListingMode[] = ['sale', 'exchange', 'donation'];

export default function Market() {
  const { t, f } = useI18n();
  const { preview } = useApp();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(false);

  const q = params.get('q') ?? '';
  const filters: ListingQuery = {
    category_id: params.get('category') ?? undefined,
    listing_mode: (params.get('mode') as ListingMode) ?? undefined,
    condition: (params.get('condition') as Condition) ?? undefined,
    min_price: params.get('min') ? Number(params.get('min')) : undefined,
    max_price: params.get('max') ? Number(params.get('max')) : undefined,
    sort: (params.get('sort') as ListingQuery['sort']) ?? 'newest',
    page_size: 60,
  };

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const { data, loading, error, reload } = useAsync<{ items: Listing[]; total: number; mode: SearchMode }>(async () => {
    if (q && !preview) {
      try {
        const r = await searchApi.semantic(q, filters);
        return { items: r.hits.map((h) => h.listing), total: r.total, mode: 'semantic' };
      } catch (e) {
        if (!(e instanceof ServiceUnavailableError)) throw e;
        const r = await listingsApi.list({ ...filters, query: q });
        return { ...r, mode: 'fallback-unreachable' };
      }
    }
    const r = await listingsApi.list({ ...filters, query: q || undefined });
    return { ...r, mode: q ? 'fallback-preview' : 'browse' };
  }, [params.toString(), preview]);

  const activeCount = useMemo(
    () => ['mode', 'condition', 'min', 'max'].filter((k) => params.get(k)).length + (params.get('sort') && params.get('sort') !== 'newest' ? 1 : 0),
    [params],
  );

  const filtersUI = (
    <div className="flex flex-col gap-5 lg:flex-row lg:flex-wrap lg:items-end">
      <fieldset>
        <legend className="label-mono mb-2 text-muted">{t.market.mode}</legend>
        <LayoutGroup id="mode-seg">
          <div className="flex rounded-2xl border-2 border-edge bg-surface p-1" role="radiogroup" aria-label={t.market.mode}>
            {[null, ...MODES].map((m) => {
              const active = (params.get('mode') ?? null) === m;
              return (
                <button
                  key={m ?? 'all'}
                  role="radio"
                  aria-checked={active}
                  onClick={() => set('mode', m)}
                  className="relative rounded-xl px-3.5 py-2 font-display text-sm font-bold"
                >
                  {active && (
                    <motion.span
                      layoutId="mode-pill"
                      className={`absolute inset-0 rounded-xl border-2 border-edge ${
                        m === 'sale' ? 'bg-accent text-on-accent' : m === 'exchange' ? 'bg-clay' : m === 'donation' ? 'bg-accent text-on-accent' : 'bg-ink'
                      } text-on-accent`}
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className={`relative ${active && !m ? 'text-bg' : ''}`}>{m ? t.modes[m] : t.market.all}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor="f-cond" className="label-mono text-muted">
          {t.market.condition}
        </label>
        <select id="f-cond" className="field !py-2.5 lg:w-44" value={params.get('condition') ?? ''} onChange={(e) => set('condition', e.target.value)}>
          <option value="">{t.market.all}</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {t.conditions[c]}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="label-mono mb-2 text-muted">{t.market.price} (EGP)</legend>
        <div className="flex items-center gap-2">
          <input
            aria-label={t.market.min}
            placeholder={t.market.min}
            inputMode="numeric"
            className="field !py-2.5 w-28"
            value={params.get('min') ?? ''}
            onChange={(e) => set('min', e.target.value.replace(/\D/g, ''))}
          />
          <span aria-hidden>—</span>
          <input
            aria-label={t.market.max}
            placeholder={t.market.max}
            inputMode="numeric"
            className="field !py-2.5 w-28"
            value={params.get('max') ?? ''}
            onChange={(e) => set('max', e.target.value.replace(/\D/g, ''))}
          />
        </div>
      </fieldset>
      <div className="flex flex-col gap-2">
        <label htmlFor="f-sort" className="label-mono text-muted">
          {t.market.sort}
        </label>
        <select id="f-sort" className="field !py-2.5 lg:w-40" value={params.get('sort') ?? 'newest'} onChange={(e) => set('sort', e.target.value === 'newest' ? null : e.target.value)}>
          <option value="newest">{t.market.newest}</option>
          <option value="price_asc">{t.market.priceAsc}</option>
          <option value="price_desc">{t.market.priceDesc}</option>
        </select>
      </div>
      {activeCount > 0 && (
        <button
          onClick={() => {
            const next = new URLSearchParams();
            if (q) next.set('q', q);
            if (params.get('category')) next.set('category', params.get('category')!);
            setParams(next, { replace: true });
          }}
          className="h-11 self-start rounded-xl px-3 font-semibold underline decoration-2 underline-offset-4 hover:text-sage lg:self-end"
        >
          {t.market.clearFilters}
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-surface">
      {/* Header */}
      <section className="relative -mt-[76px] overflow-hidden bg-bg-2 bg-graph pb-10 pt-[120px]">
        <div className="mx-auto max-w-[1400px] px-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="font-display text-[clamp(3.6rem,12vw,10rem)] font-extrabold leading-display condensed">
              <SplitWords text={t.market.title} />
            </h1>
            <p className="mb-4 rounded-full border-2 border-edge bg-accent px-4 py-1.5 font-display font-bold text-on-accent">
              {f(t.market.sub, { n: data?.total ?? '…' })}
            </p>
          </div>
          <div className="mt-8 max-w-4xl">
            <SearchBar initial={q} size="xl" placeholder={t.market.searchPlaceholder} onSearch={(v) => set('q', v || null)} />
            <SearchModeNote mode={data?.mode} />
          </div>
        </div>
      </section>

      {/* Animated category navigation (sticky) */}
      <nav className="sticky top-[84px] z-40 border-y-[2.5px] border-edge bg-surface/95 backdrop-blur" aria-label={t.market.category}>
        <LayoutGroup id="cat-nav">
          <ul className="no-scrollbar mx-auto flex max-w-[1400px] gap-1.5 overflow-x-auto px-5 py-2.5 md:px-8">
            {[null, ...CATEGORIES.map((c) => c.category_id)].map((id) => {
              const active = (params.get('category') ?? null) === id;
              const art = id ? CATEGORY_ART[id] : null;
              return (
                <li key={id ?? 'all'} className="shrink-0">
                  <button
                    onClick={() => set('category', id)}
                    aria-current={active ? 'page' : undefined}
                    className="relative flex items-center gap-2 rounded-full px-4 py-2 font-display text-sm font-bold"
                  >
                    {active && (
                      <motion.span
                        layoutId="cat-pill"
                        className="absolute inset-0 rounded-full bg-ink"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    {art && <Icon name={art.icon} size={15} className={`relative ${active ? 'text-bg' : 'text-muted'}`} />}
                    <span className={`relative ${active ? 'text-bg' : 'text-ink-2'}`}>
                      {id ? t.categoriesShort[id] : t.market.all}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </LayoutGroup>
      </nav>

      <section className="mx-auto max-w-[1400px] px-5 pb-24 pt-8 md:px-8">
        <div className="hidden lg:block">{filtersUI}</div>
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Button variant="paper" size="sm" iconStart="filter" onClick={() => setSheet(true)}>
            {t.market.filters}
            {activeCount > 0 && <span className="ms-1 rounded-full bg-sage px-2 text-night-ink">{activeCount}</span>}
          </Button>
        </div>
        <Modal open={sheet} onClose={() => setSheet(false)} title={t.market.filters}>
          {filtersUI}
          <Button className="mt-6 w-full" variant="ink" onClick={() => setSheet(false)}>
            {t.market.showResults}
          </Button>
        </Modal>

        <div className="mt-8 flex items-baseline justify-between gap-4 border-b-2 border-dashed border-line pb-4">
          <h2 className="font-display text-2xl font-extrabold" dir="auto">
            {q ? f(t.market.resultsFor, { q }) : params.get('category') ? t.categories[params.get('category')!] : t.market.all}
          </h2>
          <span className="label-mono text-muted">{data ? f(t.common.results, { n: data.total }) : ''}</span>
        </div>

        {error ? (
          <EmptyState title={t.market.loadError} body={t.common.errorGeneric} tone="coral" action={<Button variant="ink" onClick={reload} icon="refresh">{t.common.retry}</Button>} />
        ) : loading && !data ? (
          <div className="mt-8 grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : data && data.items.length === 0 ? (
          <EmptyState
            title={t.market.emptyTitle}
            body={t.market.emptyBody}
            action={
              <Button variant="lime" icon="refresh" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                {t.market.emptyReset}
              </Button>
            }
          />
        ) : (
          <motion.ul layout className="mt-8 grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {data?.items.map((l, i) => (
                <motion.li
                  key={l.listing_id}
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.45, ease: EASE, delay: Math.min(i, 8) * 0.035 }}
                  className="list-none"
                >
                  <ProductCard l={l} priority={i < 4} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>
    </div>
  );
}

function SearchModeNote({ mode }: { mode?: SearchMode }) {
  const { t } = useI18n();
  const { setConnectionOpen } = useApp();
  if (mode === 'semantic')
    return (
      <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-sage px-3 py-1 text-sm font-semibold text-night-ink">
        <Icon name="sparkle" size={16} /> {t.market.semanticOn}
      </p>
    );
  if (mode === 'fallback-preview' || mode === 'fallback-unreachable')
    return (
      <button
        onClick={() => setConnectionOpen(true)}
        className="mt-3 inline-flex items-center gap-2 rounded-xl border-2 border-edge bg-accent px-3 py-1.5 text-start text-sm font-semibold text-on-accent"
      >
        <Icon name="info" size={16} /> {mode === 'fallback-preview' ? t.market.keywordFallback : t.market.semanticUnreachable}
      </button>
    );
  return (
    <p className="label-mono mt-3 flex items-center gap-2 text-muted">
      <Icon name="sparkle" size={14} /> {t.home.searchHint}
    </p>
  );
}
