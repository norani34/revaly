import { motion } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { listingsApi } from '../api/services';
import type { Listing } from '../api/types';
import { Hero } from '../components/home/Hero';
import { CardSkeleton, ProductCard } from '../components/market/ProductCard';
import { Kicker, Marquee, SectionHead } from '../components/ui/Bits';
import { LinkButton } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { EASE, Reveal, SplitWords, Tilt } from '../components/ui/Motion';
import { ScanCorners } from '../components/art/Doodles';
import { CATEGORIES, CATEGORY_ART } from '../data/categories';
import { useI18n } from '../i18n/I18nProvider';
import { useApp, useAsync } from '../state/AppState';
import { asset } from '../lib/asset';

export default function Home() {
  const { recent } = useApp();
  const { t } = useI18n();
  const { data, loading } = useAsync(() => listingsApi.list({ page_size: 100 }), []);
  const listings = data?.items ?? [];
  const recentItems = recent.map((id) => listings.find((l) => l.listing_id === id)).filter(Boolean) as Listing[];
  return (
    <>
      <Hero stats={{ listings: data ? data.total : null, free: data ? listings.filter((l) => l.listing_mode === 'donation').length : null }} />
      <Band />
      <Modes />
      <Categories counts={countBy(listings.map((l) => l.category_id))} />
      <Rail kicker={t.home.freshKicker} title={t.home.freshTitle} items={listings.slice(0, 10)} loading={loading} id="fresh" />
      {recentItems.length > 0 && <Rail kicker={t.home.recentKicker} title={t.home.recentTitle} items={recentItems} loading={false} id="recent" alt />}
      <LabTeaser />
      <SwapAndGive freeCount={listings.filter((l) => l.listing_mode === 'donation').length} />
      <Steps />
    </>
  );
}

const countBy = (ids: string[]) => ids.reduce<Record<string, number>>((a, id) => ((a[id] = (a[id] ?? 0) + 1), a), {});

/* One calm marquee band — the signature transition. */
function Band() {
  const { t } = useI18n();
  return (
    <div className="border-y border-forest bg-forest py-4 font-display text-2xl font-extrabold text-accent sm:text-3xl" aria-hidden>
      <Marquee items={t.home.marquee} speed={36} separator="✦" />
    </div>
  );
}

function Modes() {
  const { t } = useI18n();
  const cfg: { to: string; img: string; icon: IconName }[] = [
    { to: '/market', img: asset('/img/laptop-dell.jpg'), icon: 'search' },
    { to: '/sell', img: asset('/img/laptop-cafe.jpg'), icon: 'camera' },
    { to: '/exchange', img: asset('/img/books-startup.jpg'), icon: 'swap' },
    { to: '/donate', img: asset('/img/acc-backpack.jpg'), icon: 'gift' },
  ];
  return (
    <section className="mx-auto max-w-[1400px] px-5 py-24 md:px-8" aria-labelledby="modes-title">
      <SectionHead id="modes-title" title={<SplitWords text={t.home.modesTitle} inView />} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {t.home.modes.map((m, i) => {
          const c = cfg[i];
          return (
            <Reveal key={m.key} delay={i * 0.07}>
              <Link to={c.to} className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-surface card lift">
                <div className="relative aspect-[4/3] overflow-hidden bg-bg-2">
                  <img src={c.img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-snap)] group-hover:scale-105" />
                  <span className="absolute start-3 top-3 grid h-10 w-10 place-items-center rounded-xl bg-surface/95 text-ink shadow-sm">
                    <Icon name={c.icon} size={18} />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-4xl font-extrabold leading-display condensed">{m.title}</h3>
                    <span className="font-mono text-xs text-muted">0{i + 1}</span>
                  </div>
                  <p className="mt-3 flex-1 text-[0.98rem] text-muted">{m.body}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-display font-bold text-sage-ink">
                    {m.cta}
                    <Icon name="arrow" size={16} className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function Categories({ counts }: { counts: Record<string, number> }) {
  const { t, f } = useI18n();
  return (
    <section className="border-y border-line bg-bg-2 py-24" aria-labelledby="cats-title">
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <SectionHead
          id="cats-title"
          kicker={t.home.catsKicker}
          title={<SplitWords text={t.home.catsTitle} inView />}
          sub={t.home.catsSub}
          action={
            <LinkButton to="/market" variant="ghost" icon="arrow">
              {t.common.seeAll}
            </LinkButton>
          }
        />
        <div className="grid grid-flow-row-dense auto-rows-[12.5rem] grid-cols-2 gap-4 md:auto-rows-[14rem] lg:grid-cols-4">
          {CATEGORIES.map((c, i) => {
            const art = CATEGORY_ART[c.category_id];
            const big = c.category_id === 'cat_laptops';
            const span = big ? 'col-span-2 row-span-2' : c.category_id === 'cat_books' ? 'row-span-2' : c.category_id === 'cat_engineering' ? 'col-span-2' : '';
            return (
              <Reveal key={c.category_id} delay={(i % 4) * 0.05} className={span}>
                <Link to={`/market?category=${c.category_id}`} className="group relative flex h-full flex-col justify-end overflow-hidden rounded-[1.6rem] card-sm">
                  <img src={art.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-snap)] group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/25 to-transparent" />
                  <div className="relative flex items-end justify-between gap-3 p-4 text-night-ink sm:p-5">
                    <div>
                      <span className="mb-2 grid h-9 w-9 place-items-center rounded-xl bg-night-ink/15 backdrop-blur">
                        <Icon name={art.icon} size={18} />
                      </span>
                      <h3 className={`font-display font-extrabold leading-tight-x ${big ? 'text-[clamp(1.8rem,3.4vw,3rem)]' : 'text-xl'}`}>{t.categories[c.category_id]}</h3>
                      <p className="mt-1 text-sm text-night-ink/75">{f(t.common.listings, { n: counts[c.category_id] ?? 0 })}</p>
                    </div>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent opacity-0 transition-all duration-300 group-hover:opacity-100">
                      <Icon name="arrowUpRight" size={18} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Rail({ kicker, title, items, loading, id, alt = false }: { kicker: string; title: string; items: Listing[]; loading: boolean; id: string; alt?: boolean }) {
  const { t, dir } = useI18n();
  const rail = useRef<HTMLDivElement>(null);
  const scroll = (sign: number) => rail.current?.scrollBy({ left: sign * (dir === 'rtl' ? -1 : 1) * 340, behavior: 'smooth' });
  return (
    <section className={`py-24 ${alt ? 'border-t border-line' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <SectionHead
          id={`${id}-title`}
          kicker={kicker}
          title={<SplitWords text={title} inView />}
          action={
            <div className="flex items-center gap-2">
              <button onClick={() => scroll(-1)} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface hover:border-edge" aria-label="Previous">
                <Icon name="arrow" size={18} className="rotate-180" />
              </button>
              <button onClick={() => scroll(1)} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface hover:border-edge" aria-label="Next">
                <Icon name="arrow" size={18} />
              </button>
              <LinkButton to="/market" variant="ink" icon="arrow" className="ms-2">
                {t.common.seeAll}
              </LinkButton>
            </div>
          }
        />
      </div>
      <div ref={rail} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 md:scroll-px-8 md:px-8 xl:px-[max(2rem,calc((100vw-1400px)/2+2rem))]">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-[17.5rem] shrink-0">
                <CardSkeleton />
              </div>
            ))
          : items.map((l, i) => (
              <motion.div
                key={l.listing_id}
                className="w-[17.5rem] shrink-0 snap-start sm:w-[19rem]"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, ease: EASE, delay: Math.min(i, 5) * 0.05 }}
              >
                <ProductCard l={l} />
              </motion.div>
            ))}
      </div>
    </section>
  );
}

function LabTeaser() {
  const { t } = useI18n();
  const mods = [
    { k: 'damage', ...t.lab.modules.damage, to: '/lab/damage', icon: 'scan' as const },
    { k: 'price', ...t.lab.modules.price, to: '/lab/price', icon: 'tag' as const },
    { k: 'shap', ...t.lab.modules.shap, to: '/lab/price', icon: 'info' as const },
    { k: 'suit', ...t.lab.modules.suit, to: '/lab/suitability', icon: 'cpu' as const },
    { k: 'compare', ...t.lab.modules.compare, to: '/compare', icon: 'compare' as const },
    { k: 'search', ...t.lab.modules.search, to: '/market', icon: 'search' as const },
  ];
  const consoleLines = ['$ load listing.images  # 1–5', '$ yolo11s.detect(visible_damage)', '$ xgboost.estimate(specs, age, condition, damage)', '$ shap.tree_explainer(estimate)', '$ awaiting real input'];
  return (
    <section className="on-dark relative overflow-hidden bg-night py-28 text-night-ink" aria-labelledby="lab-title">
      <div className="pointer-events-none absolute inset-0 bg-graph-dark" aria-hidden />
      <div className="glow -top-40 start-1/4 h-[34rem] w-[34rem] bg-sage opacity-30" aria-hidden />
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Kicker dark>{t.home.labKicker}</Kicker>
            <h2 id="lab-title" className="mt-5 font-display text-[clamp(4.5rem,13vw,10rem)] font-extrabold leading-display text-accent condensed">
              <SplitWords text={t.home.labTitle} inView />
            </h2>
            <p className="mt-3 font-display text-[clamp(1.5rem,3vw,2.3rem)] font-bold leading-tight-x">{t.home.labTitleSub}</p>
            <p className="mt-6 max-w-xl text-lg text-night-muted">{t.home.labBody}</p>
            <div className="mt-8">
              <LinkButton to="/lab" variant="accentDark" size="lg" icon="arrow" magnetic>
                {t.home.labCta}
              </LinkButton>
            </div>
          </div>
          <Reveal>
            <Tilt className="relative">
              <div className="relative overflow-hidden rounded-[1.8rem] border border-night-line">
                <img src={asset('/img/laptop-glow.jpg')} alt="" className="aspect-[5/4] w-full object-cover opacity-75" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-night via-night/30 to-transparent" />
                <ScanCorners className="m-5" />
                <div className="scanline" />
                <div className="absolute inset-x-5 bottom-5 rounded-2xl border border-night-line bg-night/85 p-4 font-mono text-[0.76rem] leading-relaxed backdrop-blur" dir="ltr">
                  {consoleLines.map((l, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + i * 0.25, duration: 0.4 }}
                      className={i === consoleLines.length - 1 ? 'text-accent' : 'text-night-muted'}
                    >
                      {l}
                      {i === consoleLines.length - 1 && <span className="blink"> ▮</span>}
                    </motion.p>
                  ))}
                </div>
              </div>
              <span className="absolute -top-3 end-5 rounded-full border border-night-line bg-night-2 px-3 py-1.5 font-mono text-[0.68rem] text-night-muted">{t.home.labVisualTag}</span>
            </Tilt>
          </Reveal>
        </div>

        <ul className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mods.map((m, i) => (
            <motion.li
              key={m.k}
              className="h-full list-none"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, ease: EASE, delay: (i % 3) * 0.07 }}
            >
              <Link to={m.to} className="group flex h-full flex-col rounded-[1.4rem] border border-night-line bg-night-2/70 p-6 transition-colors hover:border-accent/60 hover:bg-night-3">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-night-3 text-accent">
                    <Icon name={m.icon} size={18} />
                  </span>
                  <Icon name="arrowUpRight" size={18} className="text-night-muted transition-colors group-hover:text-accent" />
                </div>
                <h3 className="mt-6 font-display text-2xl font-extrabold">{m.name}</h3>
                <p className="mt-1 font-mono text-[0.74rem] text-accent/80">{m.method}</p>
                <p className="mt-3 text-night-muted">{m.out}</p>
              </Link>
            </motion.li>
          ))}
        </ul>
        <p className="mt-10 flex items-center gap-2 text-sm text-night-muted">
          <Icon name="info" size={16} /> {t.home.honesty}
        </p>
      </div>
    </section>
  );
}

function SwapAndGive({ freeCount }: { freeCount: number }) {
  const { t, f } = useI18n();
  return (
    <section className="mx-auto grid max-w-[1400px] gap-5 px-5 py-24 md:px-8 lg:grid-cols-2" aria-label={`${t.home.exchangeKicker} / ${t.home.donateKicker}`}>
      <Reveal>
        <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-sage-soft p-8 card md:p-10">
          <Kicker>{t.home.exchangeKicker}</Kicker>
          <h2 className="mt-5 flex flex-wrap items-center gap-x-4 font-display text-[clamp(2.8rem,6vw,5rem)] font-extrabold leading-display condensed">
            <span>{t.home.exchangeTitleA}</span>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-forest text-accent" aria-hidden>
              <Icon name="swap" size={26} weight={2.4} />
            </span>
            <span>{t.home.exchangeTitleB}</span>
          </h2>
          <p className="mt-5 max-w-md flex-1 text-lg text-ink-2">{t.home.exchangeBody}</p>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
            <LinkButton to="/exchange" variant="ink" size="lg" icon="arrow">
              {t.home.exchangeCta}
            </LinkButton>
            <img src={asset('/img/lab-heart.jpg')} alt="" loading="lazy" className="hidden h-32 w-40 rounded-2xl object-cover sm:block" />
          </div>
        </div>
      </Reveal>
      <Reveal delay={0.08}>
        <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-accent-soft p-8 card md:p-10">
          <Kicker>{t.home.donateKicker}</Kicker>
          <h2 className="mt-5 max-w-lg font-display text-[clamp(2.6rem,5.4vw,4.6rem)] font-extrabold leading-display condensed">
            <SplitWords text={t.home.donateTitle} inView />
          </h2>
          <p className="mt-5 max-w-md flex-1 text-lg text-ink-2">{t.home.donateBody}</p>
          <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <LinkButton to="/donate" variant="ink" size="lg" icon="arrow">
                {t.home.donateCta}
              </LinkButton>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-semibold">
                <Icon name="gift" size={16} /> {f(t.home.donateCount, { n: freeCount })}
              </span>
            </div>
            <img src={asset('/img/acc-headphones.jpg')} alt="" loading="lazy" className="hidden h-32 w-40 rounded-2xl object-cover sm:block" />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Steps() {
  const { t } = useI18n();
  const icons: IconName[] = ['camera', 'pencil', 'scan', 'bolt'];
  return (
    <section className="border-t border-line bg-bg-2 py-24" aria-labelledby="steps-title">
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <SectionHead id="steps-title" kicker={t.home.stepsKicker} title={<SplitWords text={t.home.stepsTitle} inView />} />
        <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {t.home.steps.map((s, i) => (
            <motion.li
              key={i}
              className="relative flex list-none flex-col rounded-[1.6rem] bg-surface p-6 card-sm"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }}
            >
              <div className="flex items-center justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${i === 0 ? 'bg-accent text-on-accent' : 'bg-sage-soft text-sage-ink'}`}>
                  <Icon name={icons[i]} size={20} />
                </span>
                <span className="font-display text-5xl font-extrabold text-line">{i + 1}</span>
              </div>
              <h3 className="mt-6 font-display text-2xl font-extrabold">{s.t}</h3>
              <p className="mt-2 text-muted">{s.b}</p>
            </motion.li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap items-center gap-5">
          <LinkButton to="/sell" size="xl" iconStart="plus" magnetic>
            {t.nav.sell}
          </LinkButton>
          <p className="flex max-w-lg items-center gap-2 text-sm text-muted">
            <Icon name="info" size={16} /> {t.home.honesty}
          </p>
        </div>
      </div>
    </section>
  );
}
