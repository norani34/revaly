import { LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { listingsApi } from '../api/services';
import { CardSkeleton, ProductCard } from '../components/market/ProductCard';
import { EmptyState, Kicker } from '../components/ui/Bits';
import { LinkButton } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EASE, Float, SplitWords } from '../components/ui/Motion';
import { CATEGORIES } from '../data/categories';
import { useI18n } from '../i18n/I18nProvider';
import { useAsync } from '../state/AppState';
import { asset } from '../lib/asset';

export default function Donate() {
  const { t, f } = useI18n();
  const [cat, setCat] = useState<string | null>(null);
  const all = useAsync(() => listingsApi.list({ listing_mode: 'donation', page_size: 100 }), []);
  const items = (all.data?.items ?? []).filter((l) => !cat || l.category_id === cat);
  const catsWithItems = CATEGORIES.filter((c) => all.data?.items.some((l) => l.category_id === c.category_id));

  return (
    <div className="bg-bg-2">
      <section className="relative -mt-[76px] overflow-hidden border-b border-line bg-accent-soft pb-20 pt-[120px]">
        <div className="pointer-events-none absolute inset-0 bg-graph opacity-60" aria-hidden />
        <div className="pointer-events-none absolute end-[4%] top-[130px] hidden w-[300px] lg:block" aria-hidden>
          <Float rotate={-6} amp={12}>
            <img src={asset('/img/acc-backpack.jpg')} alt="" className="aspect-[4/5] w-full rounded-[1.8rem] border-[3px] border-edge object-cover shadow-[calc(var(--dx)*10px)_10px_0_0_var(--color-ink)]" />
          </Float>
          <span className="absolute -start-4 top-6 rounded-full bg-ink px-4 py-2 font-display text-lg font-extrabold text-bg">{t.common.free}</span>
        </div>
        <div className="relative mx-auto max-w-[1400px] px-5 md:px-8">
          <Kicker>{t.donate.kicker}</Kicker>
          <h1 className="mt-5 max-w-[15ch] font-display text-[clamp(3.6rem,10vw,8.5rem)] font-extrabold leading-display condensed">
            <SplitWords text={t.donate.title} />
          </h1>
          <p className="mt-6 max-w-xl text-xl font-medium">{t.donate.sub}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <LinkButton to="/sell?mode=donation" variant="ink" size="lg" iconStart="gift" magnetic>
              {t.donate.cta}
            </LinkButton>
            <span className="rounded-full border-2 border-edge bg-surface px-4 py-2 font-display font-bold">{f(t.donate.count, { n: all.data?.total ?? '…' })}</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-16 md:px-8">
        <ol className="grid gap-5 md:grid-cols-3">
          {t.donate.how.map((s, i) => (
            <motion.li
              key={s.t}
              className="relative list-none overflow-hidden rounded-[1.8rem] bg-surface p-6 card"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, ease: EASE }}
            >
              <span className="font-display text-7xl font-extrabold text-sage">{i + 1}</span>
              <h2 className="mt-2 font-display text-2xl font-extrabold">{s.t}</h2>
              <p className="mt-1 text-muted">{s.b}</p>
            </motion.li>
          ))}
        </ol>

        <div className="mt-16 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold condensed">{t.donate.browse}</h2>
          <p className="flex items-center gap-2 text-sm text-muted">
            <Icon name="info" size={16} /> {t.donate.note}
          </p>
        </div>
        <LayoutGroup id="don-cats">
          <div className="mt-5 flex flex-wrap gap-2">
            {[null, ...catsWithItems.map((c) => c.category_id)].map((id) => {
              const on = cat === id;
              return (
                <button key={id ?? 'all'} onClick={() => setCat(id)} className="relative rounded-full border-2 border-edge px-4 py-2 font-display font-bold" aria-pressed={on}>
                  {on && <motion.span layoutId="don-pill" className="absolute inset-0 rounded-full bg-accent text-on-accent" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                  <span className="relative">{id ? t.categoriesShort[id] : t.donate.all}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
        <div className="mt-8 grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {all.loading && !all.data ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />) : items.map((l) => <ProductCard key={l.listing_id} l={l} />)}
        </div>
        {all.data && items.length === 0 && <EmptyState title={t.donate.empty} body="" tone="sun" />}
      </section>
    </div>
  );
}
