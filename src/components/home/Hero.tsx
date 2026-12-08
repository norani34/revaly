import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nProvider';
import { CATEGORIES } from '../../data/categories';
import { SearchBar } from '../market/SearchBar';
import { LinkButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { EASE, Float } from '../ui/Motion';
import { ScanCorners } from '../art/Doodles';
import { asset } from '../../lib/asset';

export function Hero({ stats }: { stats: { listings: number | null; free: number | null } }) {
  const { t, lang, num } = useI18n();
  const isAr = lang === 'ar';
  const lines = t.home.lines;

  const renderLine = (line: string, i: number) => {
    const words = line.split(' ');
    const last = words.pop()!;
    const lead = words.length ? words.join(' ') + ' ' : '';
    if (i === 1)
      return (
        <>
          {lead}
          <span className="relative inline-block px-[0.06em]">
            <motion.span
              className="absolute inset-x-0 bottom-[0.08em] top-[0.16em] -z-10 origin-left rounded-[0.14em] bg-accent rtl:origin-right"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.75, duration: 0.7, ease: EASE }}
              aria-hidden
            />
            <span className="text-on-accent">{last}</span>
          </span>
        </>
      );
    if (i === 2)
      return (
        <>
          {lead}
          <span className="text-sage">{last}</span>
        </>
      );
    return line;
  };

  const statItems = [
    { n: stats.listings, label: t.home.statListings, icon: 'tag' as const },
    { n: stats.free, label: t.home.statFree, icon: 'gift' as const },
    { n: CATEGORIES.length, label: t.home.statCats, icon: 'book' as const },
  ];

  return (
    <section className="relative -mt-[76px] overflow-hidden pb-20 pt-[112px] sm:pb-24" aria-labelledby="hero-title">
      {/* ambient vibes: two soft glows from the same palette + faint grid */}
      <div className="pointer-events-none absolute inset-0 bg-graph [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden />
      <div className="glow drift -top-32 start-[-10%] h-[30rem] w-[30rem] bg-accent" aria-hidden />
      <div className="glow drift end-[-8%] top-40 h-[34rem] w-[34rem] bg-sage [animation-delay:-6s]" aria-hidden />

      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-5 md:px-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Copy column */}
        <div className="lg:col-span-7">
          <motion.p
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-sm font-semibold text-muted backdrop-blur"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <span className="h-2 w-2 rounded-full bg-sage" /> {t.home.kicker}
          </motion.p>

          <h1
            id="hero-title"
            className={`isolate mt-6 font-display font-extrabold ${
              isAr ? 'text-[clamp(2.8rem,6.4vw,5.8rem)] leading-[1.18]' : 'condensed text-[clamp(2.9rem,6.5vw,6.6rem)] leading-[0.9] tracking-[-0.03em]'
            }`}
          >
            {lines.map((line, i) => (
              <span key={i} className="block overflow-hidden" style={{ paddingBlock: '0.06em 0.1em', marginBlock: '-0.06em -0.1em' }}>
                <motion.span className="block" initial={{ y: '108%' }} animate={{ y: '0%' }} transition={{ delay: 0.1 + i * 0.12, duration: 0.9, ease: EASE }}>
                  {renderLine(line, i)}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7, ease: EASE }}>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-2 md:text-xl">{t.home.sub}</p>
            <div className="mt-8 max-w-2xl">
              <SearchBar />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {CATEGORIES.slice(0, 5).map((c) => (
                  <Link
                    key={c.category_id}
                    to={`/market?category=${c.category_id}`}
                    className="rounded-full border border-line bg-surface/80 px-3.5 py-1.5 text-sm font-semibold text-ink-2 transition-colors hover:border-edge hover:text-ink"
                  >
                    {t.categoriesShort[c.category_id]}
                  </Link>
                ))}
              </div>
            </div>
            <div className="mt-9 flex flex-wrap gap-3">
              <LinkButton to="/market" variant="ink" size="lg" icon="arrow">
                {t.home.ctaBrowse}
              </LinkButton>
              <LinkButton to="/sell" variant="accent" size="lg" iconStart="plus" magnetic>
                {t.home.ctaSell}
              </LinkButton>
            </div>
          </motion.div>
        </div>

        {/* Visual column: an ordered photo grid with one honest AI cue */}
        <motion.div className="lg:col-span-5" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.9, ease: EASE }} aria-hidden>
          <div className="grid grid-cols-6 grid-rows-6 gap-3 sm:gap-4" style={{ aspectRatio: '1 / 1.02' }}>
            <Float className="col-span-4 row-span-4" amp={6} duration={7}>
              <div className="relative h-full overflow-hidden rounded-[1.6rem] card">
                <img src={asset('/img/laptop-topdown.jpg')} alt="" className="h-full w-full object-cover" />
                <ScanCorners className="m-4" />
                <div className="scanline" />
                <span className="absolute bottom-3 start-3 inline-flex items-center gap-2 rounded-full bg-forest/90 px-3 py-1.5 font-mono text-[0.68rem] text-accent backdrop-blur">
                  <span className="blink h-1.5 w-1.5 rounded-full bg-accent" /> {t.home.stickerScan}
                </span>
              </div>
            </Float>
            <Float className="col-span-2 row-span-2" amp={8} duration={6} delay={0.8}>
              <div className="h-full overflow-hidden rounded-[1.4rem] card">
                <img src={asset('/img/books-stack.jpg')} alt="" className="h-full w-full object-cover" />
              </div>
            </Float>
            <div className="col-span-2 row-span-2 flex flex-col justify-between rounded-[1.4rem] bg-forest p-4 text-night-ink">
              <Icon name="sparkle" size={20} className="text-accent" />
              <p className="font-display text-[0.95rem] font-bold leading-snug">{t.home.stickerAi}</p>
            </div>
            <Float className="col-span-3 row-span-2" amp={5} duration={6.5} delay={0.4}>
              <div className="h-full overflow-hidden rounded-[1.4rem] card">
                <img src={asset('/img/calc-scientific.jpg')} alt="" className="h-full w-full object-cover" />
              </div>
            </Float>
            <Float className="col-span-3 row-span-2" amp={5} duration={7.5} delay={1.2}>
              <div className="h-full overflow-hidden rounded-[1.4rem] card">
                <img src={asset('/img/lab-microscopes.jpg')} alt="" className="h-full w-full object-cover" />
              </div>
            </Float>
          </div>
        </motion.div>
      </div>

      {/* Live stats strip — real counts from the data, not decoration */}
      <motion.dl className="relative mx-auto mt-14 grid max-w-[1400px] grid-cols-3 gap-3 px-5 md:px-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.6 }}>
        {statItems.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3 backdrop-blur">
            <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage-soft text-sage-ink sm:grid">
              <Icon name={s.icon} size={18} />
            </span>
            <div className="min-w-0">
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-2xl font-extrabold leading-none sm:text-3xl">{s.n === null ? '—' : num(s.n)}</dd>
              <dd className="mt-1 truncate text-xs text-muted sm:text-sm">{s.label}</dd>
            </div>
          </div>
        ))}
      </motion.dl>
    </section>
  );
}
