import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { exchangeApi, listingsApi } from '../api/services';
import type { Condition, ExchangeMatch, ExchangeRequest } from '../api/types';
import { ServiceState } from '../components/ai/LabBits';
import { CardSkeleton, ProductCard } from '../components/market/ProductCard';
import { EmptyState, Kicker } from '../components/ui/Bits';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EASE, Reveal } from '../components/ui/Motion';
import { CATEGORIES } from '../data/categories';
import { useI18n } from '../i18n/I18nProvider';
import { useApp, useAsync } from '../state/AppState';

const CONDITIONS: Condition[] = ['new', 'like_new', 'good', 'fair', 'for_parts'];

export default function Exchange() {
  const { t } = useI18n();
  const board = useAsync(() => listingsApi.list({ listing_mode: 'exchange', page_size: 24 }), []);

  return (
    <div className="bg-bg-2">
      {/* Hero */}
      <section className="relative -mt-[76px] overflow-hidden border-b border-line bg-sage-soft pb-16 pt-[120px]">
        <div className="pointer-events-none absolute inset-0 bg-dots" aria-hidden />
        <div className="relative mx-auto max-w-[1400px] px-5 md:px-8">
          <Kicker>{t.exchange.kicker}</Kicker>
          <h1 className="mt-6 grid items-center gap-x-8 font-display text-[clamp(4rem,13vw,11rem)] font-extrabold leading-display condensed md:grid-cols-[auto_auto_auto] md:justify-start">
            <motion.span initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.8, ease: EASE }}>
              {t.exchange.titleA}
            </motion.span>
            <motion.span
              className="my-3 grid h-20 w-20 place-items-center rounded-full border-[3px] border-edge bg-surface md:h-28 md:w-28"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 160, damping: 14 }}
              aria-hidden
            >
              <Icon name="swap" size={44} weight={2.6} />
            </motion.span>
            <motion.span className="text-sage-ink" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}>
              {t.exchange.titleB}
            </motion.span>
          </h1>
          <p className="mt-6 max-w-xl text-xl font-medium rtl:mt-14">{t.exchange.sub}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-5 py-16 md:px-8">
        <RequestForm />
        <HowItWorks />
        <MyRequests />

        <section className="mt-24" aria-labelledby="board-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <Kicker>{t.exchange.boardSub}</Kicker>
              <h2 id="board-title" className="mt-2 font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold condensed">
                {t.exchange.board}
              </h2>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {board.loading && !board.data
              ? Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
              : board.data?.items.map((l) => <ProductCard key={l.listing_id} l={l} />)}
          </div>
          {board.data?.items.length === 0 && <EmptyState title={t.market.emptyTitle} body={t.market.emptyBody} tone="coral" />}
        </section>
      </div>
    </div>
  );
}

function RequestForm() {
  const { t } = useI18n();
  const { toast } = useApp();
  const [have, setHave] = useState('');
  const [need, setNeed] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState<Condition | ''>('');
  const [errs, setErrs] = useState<{ have?: string; need?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er: typeof errs = {};
    if (have.trim().length < 3) er.have = t.exchange.errShort;
    if (need.trim().length < 3) er.need = t.exchange.errShort;
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await exchangeApi.create({
        offered_item_description: have.trim(),
        needed_item_description: need.trim(),
        category_id: category || null,
        condition: condition || null,
      });
      toast(t.exchange.posted, 'lime');
      setHave('');
      setNeed('');
      setCategory('');
      setCondition('');
    } catch (err) {
      toast((err as Error).message || t.common.errorGeneric, 'coral');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="relative" noValidate>
      <div className="grid gap-5 md:grid-cols-2">
        <Reveal>
          <label htmlFor="xr-have" className="block h-full rounded-[2rem] bg-surface p-6 card">
            <span className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-edge bg-accent text-on-accent">
                <Icon name="arrowUpRight" size={20} />
              </span>
              <span className="font-display text-3xl font-extrabold">{t.exchange.have}</span>
            </span>
            <textarea
              id="xr-have"
              rows={4}
              dir="auto"
              value={have}
              onChange={(e) => setHave(e.target.value)}
              placeholder={t.exchange.havePh}
              aria-invalid={!!errs.have}
              className="mt-4 w-full resize-none bg-transparent font-display text-2xl font-semibold outline-none placeholder:text-ink/30"
            />
            {errs.have && <span className="font-semibold text-danger" role="alert">{errs.have}</span>}
          </label>
        </Reveal>
        <Reveal delay={0.1}>
          <label htmlFor="xr-need" className="block h-full rounded-[2rem] bg-ink p-6 text-bg card [--ps:var(--color-sage)]">
            <span className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-surface bg-sage text-night-ink">
                <Icon name="arrowUpRight" size={20} className="rotate-180" />
              </span>
              <span className="font-display text-3xl font-extrabold">{t.exchange.need}</span>
            </span>
            <textarea
              id="xr-need"
              rows={4}
              dir="auto"
              value={need}
              onChange={(e) => setNeed(e.target.value)}
              placeholder={t.exchange.needPh}
              aria-invalid={!!errs.need}
              className="mt-4 w-full resize-none bg-transparent font-display text-2xl font-semibold text-bg outline-none placeholder:text-bg/30"
            />
            {errs.need && <span className="font-semibold text-clay" role="alert">{errs.need}</span>}
          </label>
        </Reveal>
      </div>
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="xr-cat" className="text-sm font-semibold">
            {t.exchange.category}
          </label>
          <select id="xr-cat" className="field !py-2.5 min-w-52" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t.exchange.any}</option>
            {CATEGORIES.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {t.categories[c.category_id]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="xr-cond" className="text-sm font-semibold">
            {t.exchange.condition}
          </label>
          <select id="xr-cond" className="field !py-2.5 min-w-52" value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
            <option value="">{t.exchange.any}</option>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {t.conditions[c]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="ink" size="lg" icon="swap" disabled={busy} className="ms-auto [--ps:var(--color-sage)]" magnetic>
          {busy ? t.exchange.posting : t.exchange.submit}
        </Button>
      </div>
    </form>
  );
}

function HowItWorks() {
  const { t } = useI18n();
  return (
    <ol className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {t.exchange.how.map((s, i) => (
        <motion.li
          key={s}
          className="flex list-none items-start gap-4 rounded-[1.6rem] border-2 border-edge bg-surface p-5"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.08, ease: EASE }}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sage-soft font-display text-xl font-extrabold text-sage-ink">{i + 1}</span>
          <span className="font-display text-lg font-bold leading-snug">{s}</span>
        </motion.li>
      ))}
    </ol>
  );
}

function MyRequests() {
  const { t, ago } = useI18n();
  const { dataVersion } = useApp();
  void dataVersion; // re-render when local data changes
  const mine = exchangeApi.mine();
  return (
    <section className="mt-20" aria-labelledby="mine-title">
      <h2 id="mine-title" className="font-display text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold condensed">
        {t.exchange.mine}
      </h2>
      {mine.length === 0 ? (
        <p className="mt-4 rounded-2xl border-2 border-dashed border-line p-6 text-muted">{t.exchange.mineEmpty}</p>
      ) : (
        <ul className="mt-6 space-y-4">
          <AnimatePresence>
            {mine.map((r) => (
              <motion.li key={r.exchange_request_id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="list-none">
                <RequestCard r={r} ago={ago(r.created_at)} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}

export function RequestCard({ r, ago }: { r: ExchangeRequest; ago: string }) {
  const { t } = useI18n();
  const { toast } = useApp();
  const [phase, setPhase] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [matches, setMatches] = useState<ExchangeMatch[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [contacted, setContacted] = useState<string[]>([]);
  const closed = r.status === 'closed';

  const find = async () => {
    setPhase('running');
    setError(null);
    try {
      setMatches(await exchangeApi.matches(r.exchange_request_id));
      setPhase('done');
    } catch (e) {
      setError(e);
      setPhase('error');
    }
  };

  return (
    <div className={`rounded-[1.8rem] border-[2.5px] border-edge bg-surface p-5 ${closed ? 'opacity-60' : ''}`}>
      <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
        <div>
          <p className="label-mono text-muted">{t.exchange.have}</p>
          <p className="font-display text-xl font-bold" dir="auto">
            {r.offered_item_description}
          </p>
        </div>
        <span className="hidden h-10 w-10 place-items-center rounded-full bg-forest text-accent md:grid" aria-hidden>
          <Icon name="swap" size={18} />
        </span>
        <div>
          <p className="label-mono text-muted">{t.exchange.need}</p>
          <p className="font-display text-xl font-bold" dir="auto">
            {r.needed_item_description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <span className={`rounded-full border-2 border-edge px-3 py-1 text-sm font-bold ${closed ? 'bg-bg-2' : 'bg-accent text-on-accent'} text-on-accent`}>{closed ? t.exchange.closed : t.exchange.active}</span>
          <span className="text-sm text-muted">{ago}</span>
        </div>
      </div>
      {(r.category_id || r.condition) && (
        <p className="mt-3 flex flex-wrap gap-2 text-sm">
          {r.category_id && <span className="rounded-full border border-edge px-2.5 py-0.5">{t.categories[r.category_id]}</span>}
          {r.condition && <span className="rounded-full border border-edge px-2.5 py-0.5">{t.conditions[r.condition]}</span>}
        </p>
      )}
      {!closed && (
        <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-dashed border-line pt-4">
          <Button size="sm" variant="coral" iconStart="search" onClick={find} disabled={phase === 'running'}>
            {phase === 'running' ? t.exchange.finding : t.exchange.findMatches}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => exchangeApi.close(r.exchange_request_id)}>
            {t.exchange.close}
          </Button>
        </div>
      )}
      <AnimatePresence>
        {phase === 'error' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="on-dark mt-4 overflow-hidden rounded-3xl bg-night p-1">
            <ServiceState error={error} tool={t.exchange.matches} />
          </motion.div>
        )}
        {phase === 'done' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 overflow-hidden">
            <p className="label-mono text-muted">{t.exchange.matches}</p>
            <p className="mt-1 text-sm text-muted">{t.exchange.matchNote}</p>
            {matches.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-bg-2 p-4 font-semibold">{t.exchange.noMatch}</p>
            ) : (
              <ul className="mt-3 grid gap-3 md:grid-cols-2">
                {matches.map((m) => (
                  <li key={m.exchange_match_id} className="rounded-2xl border-2 border-edge bg-bg-2 p-4">
                    {m.counterpart && (
                      <p className="text-sm" dir="auto">
                        <strong>{t.exchange.theyHave}:</strong> {m.counterpart.offered_item_description}
                        <br />
                        <strong>{t.exchange.theyNeed}:</strong> {m.counterpart.needed_item_description}
                      </p>
                    )}
                    <p className="mt-2 font-mono text-xs text-muted">
                      {m.match_status}
                      {m.match_score != null ? ` · score ${m.match_score}` : ''}
                    </p>
                    <Button
                      size="sm"
                      variant="ink"
                      className="mt-3"
                      disabled={contacted.includes(m.exchange_match_id)}
                      onClick={async () => {
                        try {
                          await exchangeApi.contact(m.exchange_match_id);
                          setContacted((c) => [...c, m.exchange_match_id]);
                          toast(t.exchange.contacted, 'lime');
                        } catch (e) {
                          toast((e as Error).message, 'coral');
                        }
                      }}
                    >
                      {contacted.includes(m.exchange_match_id) ? t.exchange.contacted : t.exchange.contact}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
