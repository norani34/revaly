import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { aiApi, listingsApi } from '../api/services';
import type { ComparisonResult, Listing, Purpose } from '../api/types';
import { ServiceState } from '../components/ai/LabBits';
import { LaptopSelect, useLaptopListings } from '../components/ai/LabShell';
import { ListingPrice } from '../components/market/ProductCard';
import { Kicker } from '../components/ui/Bits';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EASE, SplitWords } from '../components/ui/Motion';
import { useI18n } from '../i18n/I18nProvider';
import { useApp } from '../state/AppState';
import { aiSession } from '../state/aiSession';

const PURPOSES: Purpose[] = ['programming', 'studying', 'gaming', 'general_use'];

export default function Compare() {
  const { t, f } = useI18n();
  const { compare, toggleCompare, clearCompare } = useApp();
  const { data } = useLaptopListings();
  const [a, setA] = useState(compare[0] ?? '');
  const [b, setB] = useState(compare[1] ?? '');
  const [la, setLa] = useState<Listing | null>(null);
  const [lb, setLb] = useState<Listing | null>(null);
  const [purpose, setPurpose] = useState<Purpose>('programming');
  const [phase, setPhase] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [swapSpin, setSwapSpin] = useState(0);

  useEffect(() => {
    if (!a) return setLa(null);
    listingsApi.get(a).then(setLa).catch(() => setLa(null));
  }, [a]);
  useEffect(() => {
    if (!b) return setLb(null);
    listingsApi.get(b).then(setLb).catch(() => setLb(null));
  }, [b]);
  useEffect(() => {
    setPhase('idle');
    setResult(null);
  }, [a, b, purpose]);

  // keep the global compare tray in sync with the two slots
  useEffect(() => {
    clearCompare();
    [a, b].filter(Boolean).forEach((id) => toggleCompare(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b]);

  const ready = la && lb && la.listing_id !== lb.listing_id;

  const run = async () => {
    if (!ready) return;
    setPhase('running');
    setError(null);
    try {
      setResult(await aiApi.compare(la.listing_id, lb.listing_id, purpose));
      setPhase('done');
    } catch (e) {
      setError(e);
      setPhase('error');
    }
  };

  return (
    <div className="pb-24">
      <section className="relative -mt-[76px] overflow-hidden border-b border-line bg-bg-2 pb-16 pt-[120px]">
        <div className="pointer-events-none absolute inset-0 bg-graph" aria-hidden />
        <div className="relative mx-auto max-w-[1400px] px-5 md:px-8">
          <Kicker>
            {t.compare.kicker}
          </Kicker>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <h1 className="h-page">
              <SplitWords text={t.compare.title} />
            </h1>
            <p className="mb-4 max-w-sm font-display text-2xl font-bold leading-tight-x">{t.compare.sub}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        {/* Slots */}
        <div className="relative -mt-8 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
          <Slot letter="A" color="var(--color-accent)" listing={la}>
            <LaptopSelect id="cmp-a" labelClass="text-muted" label={t.compare.a} value={a} onChange={setA} data={data} placeholder={t.compare.choose} />
          </Slot>
          <Slot letter="B" color="var(--color-clay)" listing={lb}>
            <LaptopSelect id="cmp-b" labelClass="text-muted" label={t.compare.b} value={b} onChange={setB} data={data} placeholder={t.compare.choose} />
          </Slot>
          <motion.button
            onClick={() => {
              setA(b);
              setB(a);
              setSwapSpin((s) => s + 180);
            }}
            animate={{ rotate: swapSpin }}
            className="absolute start-1/2 top-1/2 z-10 hidden h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-edge bg-surface md:grid rtl:translate-x-1/2"
            aria-label="Swap A and B"
          >
            <Icon name="swap" size={26} weight={2.6} />
          </motion.button>
        </div>

        {/* Purpose */}
        <fieldset className="mt-10">
          <legend className="label-mono mb-3 text-muted">{t.compare.purpose}</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {PURPOSES.map((p) => (
              <button
                key={p}
                role="radio"
                aria-checked={purpose === p}
                onClick={() => setPurpose(p)}
                className={`rounded-full border-2 border-edge px-5 py-2.5 font-display font-bold transition-transform ${purpose === p ? '-rotate-2 bg-forest text-accent' : 'bg-surface hover:bg-bg-2'}`}
              >
                {t.purposes[p]}
              </button>
            ))}
          </div>
        </fieldset>

        {!ready ? (
          <div className="mt-10 rounded-[2rem] border-[3px] border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-bold">{la && lb ? t.compare.same : t.compare.empty}</p>
            <Link to="/market?category=cat_laptops" className="mt-4 inline-block font-semibold underline decoration-2 underline-offset-4 hover:text-sage">
              {t.nav.market} →
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
            <FactsTable a={la} b={lb} />
            <div className="on-dark relative self-start overflow-hidden rounded-[2rem] bg-night p-6 text-night-ink lg:sticky lg:top-28">
              <div className="pointer-events-none absolute inset-0 bg-graph-dark" aria-hidden />
              <div className="relative">
                <p className="label-mono text-accent">{t.lab.modules.compare.method}</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold">{t.compare.summary}</h2>
                <Button variant="limeDark" className="mt-5 w-full" icon="sparkle" onClick={run} disabled={phase === 'running'}>
                  {phase === 'running' ? t.compare.running : f(t.compare.run, { purpose: t.purposes[purpose] })}
                </Button>
                <div className="mt-5" aria-live="polite">
                  {phase === 'running' && <div className="skeleton h-28 rounded-2xl" />}
                  <AnimatePresence mode="wait">
                    {phase === 'error' && (
                      <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <ServiceState error={error} tool={t.lab.modules.compare.name} />
                      </motion.div>
                    )}
                    {phase === 'done' && result && (
                      <motion.div key="r" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE }}>
                        <p className="whitespace-pre-line text-lg leading-relaxed" dir="auto">
                          {result.summary}
                        </p>
                        {result.attributes?.some((x) => x.note) && (
                          <ul className="mt-4 space-y-1.5 border-t border-night-line pt-4 text-sm text-night-muted">
                            {result.attributes
                              .filter((x) => x.note)
                              .map((x) => (
                                <li key={x.name} dir="auto">
                                  <strong className="text-accent">{x.name}:</strong> {x.note}
                                </li>
                              ))}
                          </ul>
                        )}
                        <p className="mt-4 text-xs text-night-muted">{t.common.estimateNote}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Slot({ letter, color, listing, children }: { letter: string; color: string; listing: Listing | null; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="relative min-w-0 rounded-[2rem] bg-surface p-5 card">
      <span
        className="absolute -top-5 start-6 grid h-12 w-12 place-items-center rounded-xl border-[3px] border-edge font-display text-2xl font-extrabold"
        style={{ background: color }}
      >
        {letter}
      </span>
      <div className="mt-4">{children}</div>
      <AnimatePresence mode="wait">
        {listing ? (
          <motion.div key={listing.listing_id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex gap-4">
            {listing.images?.[0] && <img src={listing.images[0].storage_key_or_url} alt="" className="h-20 w-24 shrink-0 rounded-xl sm:h-24 sm:w-32 border-2 border-edge object-cover" />}
            <div className="min-w-0">
              <Link to={`/listing/${listing.listing_id}`} className="clamp-2 font-display text-lg font-bold hover:text-sage" dir="auto">
                {listing.title}
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <ListingPrice l={listing} className="text-xl" />
                <span className="text-sm text-muted">{t.conditions[listing.condition]}</span>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="mt-4 grid h-24 place-items-center rounded-xl border-2 border-dashed border-line text-muted">{t.compare.choose}</div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FactsTable({ a, b }: { a: Listing; b: Listing }) {
  const { t, f, price } = useI18n();
  const sa = a.laptop_spec;
  const sb = b.laptop_spec;
  const da = aiSession.getDamage(a.listing_id);
  const db = aiSession.getDamage(b.listing_id);
  const dmg = (d: ReturnType<typeof aiSession.getDamage>) =>
    d?.status === 'completed' ? f(t.damage.findingsCount, { n: d.detections?.length ?? 0 }) : t.compare.notAnalysed;

  type Row = { label: string; va: ReactNode; vb: ReactNode; na?: number | null; nb?: number | null; better?: 'high' | 'low'; tag?: string };
  const rows: Row[] = [
    {
      label: t.compare.price,
      va: a.listing_mode === 'sale' ? price(a.price_amount, a.currency) : t.modes[a.listing_mode],
      vb: b.listing_mode === 'sale' ? price(b.price_amount, b.currency) : t.modes[b.listing_mode],
      na: a.listing_mode === 'sale' ? a.price_amount : null,
      nb: b.listing_mode === 'sale' ? b.price_amount : null,
      better: 'low',
      tag: t.compare.cheaper,
    },
    { label: t.listing.cpu, va: sa?.cpu, vb: sb?.cpu },
    { label: t.listing.ram, va: sa?.ram_gb != null ? f(t.common.gb, { n: sa.ram_gb }) : null, vb: sb?.ram_gb != null ? f(t.common.gb, { n: sb.ram_gb }) : null, na: sa?.ram_gb, nb: sb?.ram_gb, better: 'high', tag: t.compare.more },
    { label: t.listing.gpu, va: sa?.gpu, vb: sb?.gpu },
    {
      label: t.listing.storage,
      va: sa?.storage_gb != null ? `${f(t.common.gb, { n: sa.storage_gb })} ${sa.storage_type ?? ''}` : null,
      vb: sb?.storage_gb != null ? `${f(t.common.gb, { n: sb.storage_gb })} ${sb.storage_type ?? ''}` : null,
      na: sa?.storage_gb,
      nb: sb?.storage_gb,
      better: 'high',
      tag: t.compare.more,
    },
    {
      label: t.listing.age,
      va: sa?.age_months != null ? f(t.common.monthsLong, { n: sa.age_months }) : null,
      vb: sb?.age_months != null ? f(t.common.monthsLong, { n: sb.age_months }) : null,
      na: sa?.age_months,
      nb: sb?.age_months,
      better: 'low',
      tag: t.compare.newer,
    },
    { label: t.listing.condition, va: t.conditions[a.condition], vb: t.conditions[b.condition] },
    { label: t.compare.visibleDamage, va: dmg(da), vb: dmg(db) },
  ];

  return (
    <section className="rounded-[2rem] bg-surface p-5 card sm:p-7" aria-labelledby="facts-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="facts-title" className="h-section">
          {t.compare.facts}
        </h2>
        <p className="label-mono text-muted">{t.compare.factsNote}</p>
      </div>
      <div className="mt-6 hidden grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] text-sm sm:grid sm:text-base" role="table">
        <div role="row" className="contents">
          <span role="columnheader" className="pb-3 font-display text-xl font-extrabold">
            A
          </span>
          <span role="columnheader" aria-label="—" />
          <span role="columnheader" className="pb-3 text-end font-display text-xl font-extrabold">
            B
          </span>
        </div>
        {rows.map((r) => {
          const both = r.na != null && r.nb != null && r.better;
          const max = both ? Math.max(r.na!, r.nb!, 1) : 1;
          const leader = both && r.na !== r.nb ? ((r.better === 'high' ? r.na! > r.nb! : r.na! < r.nb!) ? 'a' : 'b') : null;
          return (
            <div key={r.label} role="row" className="contents">
              <div role="cell" className="relative border-t-2 border-dashed border-line py-3 pe-3">
                {both && (
                  <motion.span
                    className="absolute inset-y-2 end-0 rounded-s-md bg-accent/70"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(r.na! / max) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, ease: EASE }}
                    aria-hidden
                  />
                )}
                <span className="relative flex min-w-0 flex-wrap items-center gap-2 break-words font-mono font-medium" dir="auto">
                  {r.va ?? <span className="text-muted">{t.common.notProvided}</span>}
                  {leader === 'a' && <span className="rounded-full bg-ink px-2 py-0.5 font-display text-[0.7rem] font-bold text-accent">{r.tag}</span>}
                </span>
              </div>
              <div role="rowheader" className="grid place-items-center border-t-2 border-dashed border-line px-2 py-3 text-center">
                <span className="label-mono whitespace-nowrap rounded-full border-2 border-edge bg-bg-2 px-2.5 py-1 !text-[0.62rem]">{r.label}</span>
              </div>
              <div role="cell" className="relative border-t-2 border-dashed border-line py-3 ps-3 text-end">
                {both && (
                  <motion.span
                    className="absolute inset-y-2 start-0 rounded-e-md bg-sage/45"
                    initial={{ width: 0 }}
                    whileInView={{ width: `${(r.nb! / max) * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, ease: EASE }}
                    aria-hidden
                  />
                )}
                <span className="relative flex min-w-0 flex-wrap items-center justify-end gap-2 break-words font-mono font-medium" dir="auto">
                  {leader === 'b' && <span className="rounded-full bg-ink px-2 py-0.5 font-display text-[0.7rem] font-bold text-accent">{r.tag}</span>}
                  {r.vb ?? <span className="text-muted">{t.common.notProvided}</span>}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {/* Phones: one row per attribute — label on top, A and B side by side */}
      <dl className="mt-6 space-y-3 sm:hidden">
        {rows.map((r) => {
          const both = r.na != null && r.nb != null && r.better;
          const leader = both && r.na !== r.nb ? ((r.better === 'high' ? r.na! > r.nb! : r.na! < r.nb!) ? 'a' : 'b') : null;
          return (
            <div key={r.label} className="rounded-2xl border border-line p-3">
              <dt className="label-mono text-muted">{r.label}</dt>
              <dd className="mt-2 grid grid-cols-2 gap-2 text-sm">
                {(['a', 'b'] as const).map((side) => (
                  <div key={side} className={`min-w-0 rounded-xl px-2.5 py-2 ${leader === side ? 'bg-accent-soft' : 'bg-bg-2'}`}>
                    <span className="block font-display text-xs font-bold text-muted">{side.toUpperCase()}</span>
                    <span className="block break-words font-mono font-medium" dir="auto">
                      {(side === 'a' ? r.va : r.vb) ?? <span className="text-muted">{t.common.notProvided}</span>}
                    </span>
                    {leader === side && <span className="mt-1 inline-block rounded-full bg-ink px-2 py-0.5 font-display text-[0.7rem] font-bold text-bg">{r.tag}</span>}
                  </div>
                ))}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
