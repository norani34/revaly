import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { aiApi, listingsApi } from '../../api/services';
import type { Condition, Listing, PriceEstimate, PriceFeatures } from '../../api/types';
import { ContractCard, LabHeader, ServiceState } from '../../components/ai/LabBits';
import { LaptopSelect, LabShell, useLaptopListings } from '../../components/ai/LabShell';
import { ShapChart } from '../../components/ai/ShapChart';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { EASE } from '../../components/ui/Motion';
import { useI18n } from '../../i18n/I18nProvider';
import { aiSession } from '../../state/aiSession';

type Phase = 'idle' | 'running' | 'done' | 'error';
interface Form {
  cpu: string;
  ram_gb: string;
  gpu: string;
  storage_type: string;
  storage_gb: string;
  age_months: string;
  condition: Condition | '';
}

const fromListing = (l: Listing): Form => ({
  cpu: l.laptop_spec?.cpu ?? '',
  ram_gb: l.laptop_spec?.ram_gb?.toString() ?? '',
  gpu: l.laptop_spec?.gpu ?? '',
  storage_type: l.laptop_spec?.storage_type ?? '',
  storage_gb: l.laptop_spec?.storage_gb?.toString() ?? '',
  age_months: l.laptop_spec?.age_months?.toString() ?? '',
  condition: l.condition,
});

export default function PriceLab() {
  const { t, f, price } = useI18n();
  const [params, setParams] = useSearchParams();
  const { data } = useLaptopListings();
  const [listing, setListing] = useState<Listing | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<PriceEstimate | null>(null);
  const [error, setError] = useState<unknown>(null);
  const abort = useRef<AbortController | null>(null);

  const listingId = params.get('listing') ?? data?.mine[0]?.listing_id ?? data?.all[0]?.listing_id ?? '';

  useEffect(() => {
    if (!listingId) return;
    listingsApi.get(listingId).then((l) => {
      setListing(l);
      setForm(fromListing(l));
      setPhase('idle');
      setResult(null);
      setError(null);
    });
    return () => abort.current?.abort();
  }, [listingId]);

  const damage = listing ? aiSession.damageTypes(listing.listing_id) : null;
  const labels: Record<keyof Form, string> = {
    cpu: t.listing.cpu,
    ram_gb: t.sell.ram,
    gpu: t.listing.gpu,
    storage_type: t.sell.storageType,
    storage_gb: t.sell.storage,
    age_months: t.sell.age,
    condition: t.listing.condition,
  };
  const missing = form ? (Object.keys(form) as (keyof Form)[]).filter((k) => !String(form[k]).trim()) : [];

  const run = async () => {
    if (!listing || !form) return;
    abort.current?.abort();
    abort.current = new AbortController();
    const n = (v: string) => (v.trim() === '' ? null : Number(v));
    const features: PriceFeatures = {
      cpu: form.cpu.trim() || null,
      ram_gb: n(form.ram_gb),
      gpu: form.gpu.trim() || null,
      storage_type: form.storage_type || null,
      storage_gb: n(form.storage_gb),
      age_months: n(form.age_months),
      condition: form.condition || null,
      detected_damage: damage,
    };
    setPhase('running');
    setError(null);
    setResult(null);
    try {
      const e = await aiApi.runPriceEstimate(listing.listing_id, features, abort.current.signal);
      setResult(e);
      setPhase(e.status === 'completed' && e.estimated_price != null ? 'done' : 'error');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError(e);
      setPhase('error');
    }
  };

  const asking = listing?.listing_mode === 'sale' ? listing.price_amount : null;
  const diffPct = result?.estimated_price && asking ? Math.round(((asking - result.estimated_price) / result.estimated_price) * 100) : null;

  return (
    <LabShell>
      <LabHeader title={t.price.title} method={t.price.method} what={t.price.what} accent="purple" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-6">
          <LaptopSelect id="price-listing" label={t.price.pickListing} value={listingId} data={data} onChange={(v) => setParams(v ? { listing: v } : {}, { replace: true })} />

          {form && (
            <fieldset className="rounded-3xl border-2 border-night-line bg-night-2/80 p-5">
              <legend className="label-mono px-2 text-accent">{t.price.inputs}</legend>
              <p className="text-sm text-night-muted">{t.price.inputsNote}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(['cpu', 'gpu'] as const).map((k) => (
                  <div key={k} className="flex flex-col gap-1.5">
                    <label htmlFor={`pf-${k}`} className="text-sm font-semibold">
                      {labels[k]}
                    </label>
                    <input id={`pf-${k}`} className="field !py-2.5 font-mono text-sm" dir="ltr" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  </div>
                ))}
                {(['ram_gb', 'storage_gb', 'age_months'] as const).map((k) => (
                  <div key={k} className="flex flex-col gap-1.5">
                    <label htmlFor={`pf-${k}`} className="text-sm font-semibold">
                      {labels[k]}
                    </label>
                    <input
                      id={`pf-${k}`}
                      inputMode="numeric"
                      className="field !py-2.5 font-mono text-sm"
                      value={form[k]}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value.replace(/[^\d]/g, '') })}
                    />
                  </div>
                ))}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="pf-st" className="text-sm font-semibold">
                    {labels.storage_type}
                  </label>
                  <select id="pf-st" className="field !py-2.5 text-sm" value={form.storage_type} onChange={(e) => setForm({ ...form, storage_type: e.target.value })}>
                    <option value="">—</option>
                    <option value="SSD">SSD</option>
                    <option value="HDD">HDD</option>
                    <option value="eMMC">eMMC</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <span className="text-sm font-semibold">{t.price.damage}</span>
                  <span className={`rounded-xl border-2 px-3 py-2.5 font-mono text-sm ${damage ? 'border-accent/60 text-accent' : 'border-dashed border-night-line text-night-muted'}`}>
                    {damage ? (damage.length ? damage.join(', ') : t.damage.none) : t.price.damageNone}
                  </span>
                </div>
              </div>
              {missing.length > 0 && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-accent/15 p-3 text-sm text-accent">
                  <Icon name="alert" size={16} className="mt-0.5" /> {f(t.price.missing, { fields: missing.map((k) => labels[k]).join(', ') })}
                </p>
              )}
            </fieldset>
          )}

          <Button variant="limeDark" size="lg" icon="bolt" onClick={run} disabled={!listing || phase === 'running'} className="w-full">
            {phase === 'running' ? t.price.running : t.price.run}
          </Button>
          <ContractCard fields={t.price.fields} />
        </div>

        <div className="min-w-0 space-y-5" aria-live="polite">
          {phase === 'idle' && (
            <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-night-line p-8">
              <p className="label-mono text-night-muted">{t.price.estimate}</p>
              <p className="mt-3 font-display text-[clamp(3rem,7vw,5.5rem)] font-extrabold leading-none text-night-ink/15" aria-hidden>
                EGP ———
              </p>
              <p className="mt-4 text-night-muted">{t.lab.contractNote}</p>
            </div>
          )}
          {phase === 'running' && (
            <div className="relative overflow-hidden rounded-3xl border-2 border-accent/40 bg-night-2 p-8">
              <div className="scanline" />
              <p className="label-mono text-accent">
                <span className="blink">▮</span> {t.price.running}
              </p>
              <div className="mt-6 space-y-3">
                {[70, 45, 85, 30].map((w, i) => (
                  <div key={i} className="skeleton h-6 rounded-md" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          )}
          <AnimatePresence mode="wait">
            {phase === 'error' && (
              <motion.div key="err" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ServiceState error={error} status={result?.status} tool={t.lab.modules.price.name} />
              </motion.div>
            )}
            {phase === 'done' && result && result.estimated_price != null && (
              <motion.div key="res" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="space-y-5">
                <section className="relative overflow-hidden rounded-3xl bg-accent p-7 text-on-accent card [--ps:var(--color-sage)]">
                  <p className="label-mono">{t.price.estimate}</p>
                  <p className="mt-2 font-display text-[clamp(3rem,8vw,6rem)] font-extrabold leading-none condensed">{price(result.estimated_price, result.currency)}</p>
                  <p className="mt-3 font-semibold">{t.price.advisory}</p>
                  {result.model_version && <p className="mt-1 font-mono text-xs opacity-70">model {result.model_version}</p>}
                  {asking != null && diffPct != null && (
                    <p className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-xl border-2 border-edge bg-surface px-3 py-2 text-sm font-semibold">
                      {t.price.asking}: {price(asking, listing?.currency)} ·{' '}
                      {f(t.price.diff, { pct: `${Math.abs(diffPct)}%`, dir: diffPct >= 0 ? t.price.above : t.price.below })}
                    </p>
                  )}
                </section>
                <section className="rounded-3xl border-2 border-night-line bg-night-2 p-6">
                  <h2 className="font-display text-2xl font-extrabold">{t.price.shapTitle}</h2>
                  <p className="mt-1 text-sm text-night-muted">{t.price.shapSub}</p>
                  <div className="mt-6">
                    {result.explanation && result.explanation.length > 0 ? (
                      <ShapChart rows={result.explanation} currency={result.currency} base={result.base_value} estimate={result.estimated_price} />
                    ) : (
                      <p className="rounded-xl border-2 border-dashed border-night-line p-4 text-night-muted">{t.price.shapMissing}</p>
                    )}
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </LabShell>
  );
}
