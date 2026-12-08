import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { aiApi, listingsApi } from '../../api/services';
import type { Listing, Purpose, RecommendationItem } from '../../api/types';
import { ContractCard, LabHeader, ServiceState } from '../../components/ai/LabBits';
import { LabShell } from '../../components/ai/LabShell';
import { ListingPrice, specLine } from '../../components/market/ProductCard';
import { Button, LinkButton } from '../../components/ui/Button';
import { Icon, type IconName } from '../../components/ui/Icon';
import { EASE } from '../../components/ui/Motion';
import { useI18n } from '../../i18n/I18nProvider';

const PURPOSES: { key: Purpose; icon: IconName; color: string }[] = [
  { key: 'programming', icon: 'cpu', color: 'var(--color-accent)' },
  { key: 'studying', icon: 'message', color: 'var(--color-accent)' },
  { key: 'gaming', icon: 'bolt', color: 'var(--color-clay)' },
  { key: 'general_use', icon: 'globe', color: 'var(--color-sage-soft)' },
];

type Phase = 'idle' | 'running' | 'done' | 'error';

export default function SuitabilityLab() {
  const { t, f } = useI18n();
  const [purpose, setPurpose] = useState<Purpose>('programming');
  const [budget, setBudget] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [items, setItems] = useState<(RecommendationItem & { listing?: Listing })[]>([]);
  const [error, setError] = useState<unknown>(null);

  const run = async () => {
    setPhase('running');
    setError(null);
    try {
      const r = await aiApi.recommend(purpose, { max_price: budget ? Number(budget) : null });
      const hydrated = await Promise.all(
        r.items.map(async (it) => ({ ...it, listing: it.listing ?? (await listingsApi.get(it.listing_id).catch(() => undefined)) })),
      );
      setItems(hydrated);
      setPhase('done');
    } catch (e) {
      setError(e);
      setPhase('error');
    }
  };

  return (
    <LabShell>
      <LabHeader title={t.suit.title} method={t.suit.method} what={t.suit.what} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="space-y-6">
          <fieldset>
            <legend className="font-display text-2xl font-extrabold">{t.suit.purposeQ}</legend>
            <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup">
              {PURPOSES.map((p) => {
                const on = purpose === p.key;
                return (
                  <motion.button
                    key={p.key}
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPurpose(p.key)}
                    whileTap={{ scale: 0.97 }}
                    className={`flex min-h-[8.5rem] flex-col justify-between rounded-[1.4rem] border-[2.5px] p-4 text-start transition-colors ${
                      on ? 'border-transparent text-ink' : 'border-night-line hover:border-white/50'
                    }`}
                    style={{ background: on ? p.color : 'transparent' }}
                  >
                    <Icon name={p.icon} size={26} />
                    <span>
                      <span className="block font-display text-xl font-extrabold">{t.purposes[p.key]}</span>
                      <span className={`block text-sm ${on ? 'text-ink/75' : 'text-night-muted'}`}>{t.purposeHints[p.key]}</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor="budget" className="label-mono text-accent">
              {t.suit.budget}
            </label>
            <div className="relative">
              <input id="budget" inputMode="numeric" className="field pe-16 font-mono" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ''))} />
              <span className="label-mono absolute end-4 top-1/2 -translate-y-1/2 text-night-muted">EGP</span>
            </div>
          </div>
          <Button variant="limeDark" size="lg" icon="sparkle" onClick={run} disabled={phase === 'running'} className="w-full">
            {phase === 'running' ? t.suit.running : t.suit.run}
          </Button>
          <ContractCard fields={t.suit.fields} />
        </div>

        <div className="min-w-0 space-y-5" aria-live="polite">
          {phase === 'idle' && (
            <div className="grid min-h-[22rem] place-items-center rounded-3xl border-2 border-dashed border-night-line p-8 text-center">
              <div>
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border-2 border-accent/50">
                  <Icon name={PURPOSES.find((p) => p.key === purpose)!.icon} size={40} className="text-accent" />
                </div>
                <p className="mt-5 font-display text-2xl font-extrabold">{f(t.suit.results, { purpose: t.purposes[purpose] })}</p>
                <p className="mt-2 text-night-muted">{t.lab.contractNote}</p>
              </div>
            </div>
          )}
          {phase === 'running' && (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-28 rounded-3xl" />
              ))}
            </div>
          )}
          <AnimatePresence mode="wait">
            {phase === 'error' && (
              <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                <ServiceState error={error} tool={t.lab.modules.suit.name} />
                <LinkButton to={`/market?category=cat_laptops${budget ? `&max=${budget}` : ''}`} variant="ghostDark" icon="arrow">
                  {t.suit.meanwhile}
                </LinkButton>
              </motion.div>
            )}
            {phase === 'done' && (
              <motion.div key="res" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: EASE }}>
                <h2 className="font-display text-2xl font-extrabold">{f(t.suit.results, { purpose: t.purposes[purpose] })}</h2>
                {items.length === 0 ? (
                  <p className="mt-4 rounded-2xl border-2 border-dashed border-night-line p-5 text-night-muted">{t.suit.noItems}</p>
                ) : (
                  <ol className="mt-4 space-y-3">
                    {items.map((it, i) => (
                      <motion.li
                        key={it.listing_id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.08, ease: EASE }}
                        className="list-none rounded-3xl border-2 border-night-line bg-night-2 p-4"
                      >
                        <div className="flex gap-4">
                          <span className="font-display text-4xl font-extrabold text-accent">{i + 1}</span>
                          {it.listing?.images?.[0] && <img src={it.listing.images[0].storage_key_or_url} alt="" className="h-20 w-24 rounded-xl object-cover" />}
                          <div className="min-w-0 flex-1">
                            <Link to={`/listing/${it.listing_id}`} className="font-display text-lg font-bold hover:text-accent" dir="auto">
                              {it.listing?.title ?? it.listing_id}
                            </Link>
                            {it.listing && <p className="font-mono text-xs text-night-muted" dir="ltr">{specLine(it.listing)}</p>}
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              {it.suitability_label && <span className="rounded-full bg-accent px-2.5 py-0.5 text-sm font-bold text-on-accent">{it.suitability_label}</span>}
                              {it.suitability_score != null && <span className="font-mono text-sm text-night-muted">score {it.suitability_score}</span>}
                              {it.listing && <ListingPrice l={it.listing} className="text-base" />}
                            </div>
                          </div>
                        </div>
                        {it.reasons.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-night-line pt-3 text-sm text-night-muted">
                            <li className="label-mono text-night-muted">{t.suit.why}</li>
                            {it.reasons.map((r, j) => (
                              <li key={j} className="flex gap-2" dir="auto">
                                <Icon name="check" size={15} className="mt-0.5 text-accent" /> {r}
                              </li>
                            ))}
                          </ul>
                        )}
                      </motion.li>
                    ))}
                  </ol>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LabShell>
  );
}
