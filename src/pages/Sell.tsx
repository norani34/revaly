import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/http';
import { listingsApi } from '../api/services';
import type { Condition, Listing, ListingMode } from '../api/types';
import { ProductCard } from '../components/market/ProductCard';
import { Field, Kicker } from '../components/ui/Bits';
import { Button, LinkButton } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { EASE } from '../components/ui/Motion';
import { CATEGORIES, LAPTOP_CATEGORY } from '../data/categories';
import { ME } from '../data/seed';
import { useI18n } from '../i18n/I18nProvider';
import { useApp } from '../state/AppState';
import { MAX_PHOTOS, processImage, type ImageError } from '../lib/images';
import { BASE } from '../lib/asset';

type StepKey = 'type' | 'details' | 'specs' | 'photos' | 'review';
const STEP_INDEX: Record<StepKey, number> = { type: 0, details: 1, specs: 2, photos: 3, review: 4 };
const CONDITIONS: Condition[] = ['new', 'like_new', 'good', 'fair', 'for_parts'];

interface Photo {
  id: string;
  file: File;
  dataUrl: string;
}
interface Draft {
  mode: ListingMode | null;
  title: string;
  category_id: string;
  item_type: string;
  description: string;
  condition: Condition | '';
  price: string;
  cpu: string;
  ram: string;
  gpu: string;
  storage_type: string;
  storage: string;
  age: string;
  condition_details: string;
  photos: Photo[];
}

const MODE_THEME: Record<ListingMode, { bg: string; ink: string; icon: IconName }> = {
  sale: { bg: 'var(--color-accent)', ink: 'var(--color-ink)', icon: 'tag' },
  exchange: { bg: 'var(--color-clay)', ink: 'var(--color-ink)', icon: 'swap' },
  donation: { bg: 'var(--color-accent)', ink: 'var(--color-ink)', icon: 'gift' },
};

const posInt = (v: string) => v === '' || /^\d+$/.test(v.trim());

export default function Sell() {
  const { t, f } = useI18n();
  const { toast } = useApp();
  const [params] = useSearchParams();
  const initialMode = (['sale', 'exchange', 'donation'] as ListingMode[]).find((m) => m === params.get('mode')) ?? null;

  const [d, setD] = useState<Draft>({
    mode: initialMode,
    title: '',
    category_id: params.get('category') ?? '',
    item_type: '',
    description: '',
    condition: '',
    price: '',
    cpu: '',
    ram: '',
    gpu: '',
    storage_type: '',
    storage: '',
    age: '',
    condition_details: '',
    photos: [],
  });
  const [stepIdx, setStepIdx] = useState(initialMode ? 1 : 0);
  const [dirSign, setDirSign] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Listing | null>(null);
  const [uploadWarn, setUploadWarn] = useState(false);

  const laptop = d.category_id === LAPTOP_CATEGORY;
  const steps: StepKey[] = useMemo(() => ['type', 'details', ...(laptop ? (['specs'] as StepKey[]) : []), 'photos', 'review'], [laptop]);
  const step = steps[Math.min(stepIdx, steps.length - 1)];
  const theme = d.mode ? MODE_THEME[d.mode] : null;

  const up = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setErrors((e) => {
      const n = { ...e };
      delete n[k as string];
      return n;
    });
  };

  const validate = (s: StepKey) => {
    const e: Record<string, string> = {};
    if (s === 'type' && !d.mode) e.mode = t.sell.errRequired;
    if (s === 'details') {
      if (d.title.trim().length < 6) e.title = t.sell.errTitle;
      if (!d.category_id) e.category_id = t.sell.errRequired;
      if (!d.item_type.trim()) e.item_type = t.sell.errRequired;
      if (d.description.trim().length < 20) e.description = t.sell.errDesc;
      if (!d.condition) e.condition = t.sell.errRequired;
      if (d.mode === 'sale' && (!/^\d+$/.test(d.price.trim()) || Number(d.price) <= 0)) e.price = t.sell.errPrice;
    }
    if (s === 'specs') {
      for (const k of ['ram', 'storage', 'age'] as const) if (!posInt(d[k])) e[k] = t.sell.errNumber;
    }
    if (s === 'photos' && d.photos.length === 0) e.photos = t.sell.errPhoto;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const go = (delta: number) => {
    if (delta > 0 && !validate(step)) {
      toast(t.sell.errFix, 'coral');
      return;
    }
    setDirSign(delta);
    setStepIdx((i) => Math.max(0, Math.min(steps.length - 1, i + delta)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jump = (s: StepKey) => {
    const target = steps.indexOf(s);
    if (target < stepIdx) {
      setDirSign(-1);
      setStepIdx(target);
    }
  };

  const publish = async () => {
    for (const s of steps.slice(0, -1)) {
      if (!validate(s)) {
        setStepIdx(steps.indexOf(s));
        toast(t.sell.errFix, 'coral');
        return;
      }
    }
    setBusy(true);
    try {
      const num = (v: string) => (v.trim() === '' ? null : Number(v));
      const listing = await listingsApi.create({
        title: d.title.trim(),
        description: d.description.trim(),
        category_id: d.category_id,
        item_type: d.item_type.trim(),
        listing_mode: d.mode!,
        price_amount: d.mode === 'sale' ? Number(d.price) : null,
        currency: d.mode === 'sale' ? 'EGP' : null,
        condition: d.condition as Condition,
        laptop_spec: laptop
          ? {
              cpu: d.cpu.trim() || null,
              ram_gb: num(d.ram),
              gpu: d.gpu.trim() || null,
              storage_type: d.storage_type || null,
              storage_gb: num(d.storage),
              age_months: num(d.age),
              condition_details: d.condition_details.trim() || null,
            }
          : null,
      });
      let failed = 0;
      for (const [i, p] of d.photos.entries()) {
        try {
          await listingsApi.uploadImage(listing.listing_id, p.file, p.dataUrl, i);
        } catch {
          failed++;
        }
      }
      setUploadWarn(failed > 0);
      setDone(await listingsApi.get(listing.listing_id).catch(() => listing));
      window.scrollTo({ top: 0 });
    } catch (e) {
      if (e instanceof ApiError && e.details.length) {
        setErrors(Object.fromEntries(e.details.map((x) => [x.field, x.issue])));
        toast(t.sell.errFix, 'coral');
      } else {
        toast((e as Error).message || t.common.errorGeneric, 'coral');
      }
    } finally {
      setBusy(false);
    }
  };

  if (done) return <Success l={done} warn={uploadWarn} />;

  return (
    <div className="relative min-h-screen pb-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-bg-2 bg-graph" aria-hidden />
      <div className="relative mx-auto max-w-[1400px] px-5 pt-10 md:px-8">
        <Kicker>{t.sell.kicker}</Kicker>
        <h1 className="isolate mt-4 font-display text-[clamp(4rem,13vw,11rem)] font-extrabold leading-display condensed">
          <span className="relative inline-block">
            <motion.span
              className="absolute inset-x-[-0.06em] bottom-[0.06em] top-[0.18em] -z-10 -rotate-1 rounded-[0.1em] border-[3px] border-edge"
              animate={{ backgroundColor: theme?.bg ?? 'var(--color-accent)' }}
              transition={{ duration: 0.4 }}
              aria-hidden
            />
            {t.sell.title}
          </span>
        </h1>

        <div className="mt-12 grid gap-10 lg:grid-cols-[260px_1fr]">
          {/* Step rail */}
          <ol className="flex gap-2 overflow-x-auto no-scrollbar lg:sticky lg:top-28 lg:flex-col lg:self-start" aria-label={f(t.sell.stepOf, { n: stepIdx + 1, total: steps.length })}>
            {steps.map((s, i) => {
              const state = i < stepIdx ? 'done' : i === stepIdx ? 'now' : 'next';
              return (
                <li key={s} className="shrink-0">
                  <button
                    onClick={() => jump(s)}
                    disabled={i >= stepIdx}
                    aria-current={state === 'now' ? 'step' : undefined}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-start transition-all lg:w-full ${
                      state === 'now' ? 'border-edge bg-ink text-bg' : state === 'done' ? 'border-edge bg-surface hover:bg-bg-2' : 'border-line text-muted'
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 font-display font-extrabold ${
                        state === 'now' ? 'border-accent bg-accent text-on-accent' : state === 'done' ? 'border-edge bg-accent text-on-accent' : 'border-current'
                      }`}
                    >
                      {state === 'done' ? <Icon name="check" size={16} weight={3} /> : i + 1}
                    </span>
                    <span className="font-display font-bold">{t.sell.steps[STEP_INDEX[s]]}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Step body */}
          <div className="min-w-0">
            <div className="rounded-[2rem] bg-surface p-5 card sm:p-8 md:p-10">
              <p className="label-mono text-muted">{f(t.sell.stepOf, { n: stepIdx + 1, total: steps.length })}</p>
              <AnimatePresence mode="wait" custom={dirSign}>
                <motion.div
                  key={step}
                  custom={dirSign}
                  initial={{ opacity: 0, x: 40 * dirSign }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 * dirSign }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="mt-3"
                >
                  {step === 'type' && <StepType d={d} up={up} error={errors.mode} />}
                  {step === 'details' && <StepDetails d={d} up={up} errors={errors} />}
                  {step === 'specs' && <StepSpecs d={d} up={up} errors={errors} />}
                  {step === 'photos' && <StepPhotos d={d} setD={setD} error={errors.photos} laptop={laptop} />}
                  {step === 'review' && <StepReview d={d} laptop={laptop} onEdit={jump} />}
                </motion.div>
              </AnimatePresence>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-line pt-6">
                <Button variant="ghost" iconStart="arrow" onClick={() => go(-1)} disabled={stepIdx === 0} className="[&>svg]:rotate-180">
                  {t.common.back}
                </Button>
                {step === 'review' ? (
                  <Button variant="ink" size="lg" icon="bolt" onClick={publish} disabled={busy} magnetic>
                    {busy ? t.sell.publishing : t.sell.publish}
                  </Button>
                ) : (
                  <Button variant="lime" size="lg" icon="arrow" onClick={() => go(1)}>
                    {t.common.next}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Steps ─────────────────────────────────────────────── */
type Up = <K extends keyof Draft>(k: K, v: Draft[K]) => void;

function StepType({ d, up, error }: { d: Draft; up: Up; error?: string }) {
  const { t } = useI18n();
  return (
    <fieldset>
      <legend className="font-display text-3xl font-extrabold leading-tight-x">{t.sell.modeQ}</legend>
      <div className="mt-6 grid gap-4 md:grid-cols-3" role="radiogroup">
        {(['sale', 'exchange', 'donation'] as ListingMode[]).map((m, i) => {
          const active = d.mode === m;
          const th = MODE_THEME[m];
          return (
            <motion.button
              key={m}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => up('mode', m)}
              whileHover={{ rotate: i === 1 ? 1 : -1, y: -4 }}
              className={`relative flex min-h-[13rem] flex-col justify-between rounded-[1.6rem] border-[3px] border-edge p-5 text-start transition-shadow ${
                active ? 'shadow-[calc(var(--dx)*8px)_8px_0_0_var(--color-ink)]' : ''
              }`}
              style={{ background: active ? th.bg : 'var(--color-surface)' }}
            >
              <span className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-edge" style={{ background: th.bg }}>
                  <Icon name={th.icon} size={22} />
                </span>
                <span className={`grid h-7 w-7 place-items-center rounded-full border-2 border-edge ${active ? 'bg-forest text-accent' : ''}`}>
                  {active && <Icon name="check" size={14} weight={3} />}
                </span>
              </span>
              <span>
                <span className="block font-display text-3xl font-extrabold">{t.modesAction[m]}</span>
                <span className="mt-1 block text-ink-2">{t.sell.modeDesc[m]}</span>
              </span>
            </motion.button>
          );
        })}
      </div>
      {error && <p className="mt-3 font-semibold text-danger" role="alert">{error}</p>}
    </fieldset>
  );
}

function StepDetails({ d, up, errors }: { d: Draft; up: Up; errors: Record<string, string> }) {
  const { t } = useI18n();
  const aria = (k: string) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${k}-err` : undefined });
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Field label={t.sell.title_} htmlFor="title" error={errors.title} className="md:col-span-2">
        <input id="title" className="field" dir="auto" value={d.title} placeholder={t.sell.titlePh} onChange={(e) => up('title', e.target.value)} {...aria('title')} />
      </Field>
      <Field label={t.sell.category} htmlFor="category_id" error={errors.category_id}>
        <select id="category_id" className="field" value={d.category_id} onChange={(e) => up('category_id', e.target.value)} {...aria('category_id')}>
          <option value="">{t.sell.choose}</option>
          {CATEGORIES.map((c) => (
            <option key={c.category_id} value={c.category_id}>
              {t.categories[c.category_id]}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t.sell.itemType} htmlFor="item_type" error={errors.item_type}>
        <input id="item_type" className="field" dir="auto" value={d.item_type} placeholder={t.sell.itemTypePh} onChange={(e) => up('item_type', e.target.value)} {...aria('item_type')} />
      </Field>
      <Field label={t.sell.description} htmlFor="description" error={errors.description} className="md:col-span-2">
        <textarea id="description" rows={5} className="field resize-y" dir="auto" value={d.description} placeholder={t.sell.descPh} onChange={(e) => up('description', e.target.value)} {...aria('description')} />
      </Field>
      <fieldset className="md:col-span-2">
        <legend className="font-display font-semibold">{t.sell.condition}</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
          {CONDITIONS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={d.condition === c}
              onClick={() => up('condition', c)}
              className={`rounded-full border-2 border-edge px-4 py-2 font-display font-bold transition-transform ${d.condition === c ? '-rotate-2 bg-forest text-accent' : 'bg-surface hover:bg-bg-2'}`}
            >
              {t.conditions[c]}
            </button>
          ))}
        </div>
        {errors.condition && <p className="mt-2 text-sm font-semibold text-danger" role="alert">{errors.condition}</p>}
      </fieldset>
      {d.mode === 'sale' && (
        <Field label={t.sell.price} htmlFor="price" error={errors.price} hint={t.sell.currencyNote}>
          <div className="relative">
            <input
              id="price"
              inputMode="numeric"
              className="field pe-16 font-display text-xl font-bold"
              value={d.price}
              placeholder={t.sell.pricePh}
              onChange={(e) => up('price', e.target.value.replace(/[^\d]/g, ''))}
              {...aria('price')}
            />
            <span className="label-mono absolute end-4 top-1/2 -translate-y-1/2">{t.sell.currency}</span>
          </div>
        </Field>
      )}
    </div>
  );
}

function StepSpecs({ d, up, errors }: { d: Draft; up: Up; errors: Record<string, string> }) {
  const { t } = useI18n();
  const input = (k: 'cpu' | 'gpu', label: string, ph: string) => (
    <Field label={label} htmlFor={k} optional>
      <input id={k} className="field font-mono" dir="ltr" value={d[k]} placeholder={ph} onChange={(e) => up(k, e.target.value)} />
    </Field>
  );
  const numInput = (k: 'ram' | 'storage' | 'age', label: string) => (
    <Field label={label} htmlFor={k} optional error={errors[k]}>
      <input
        id={k}
        inputMode="numeric"
        className="field font-mono"
        value={d[k]}
        onChange={(e) => up(k, e.target.value.replace(/[^\d]/g, ''))}
        aria-invalid={!!errors[k]}
      />
    </Field>
  );
  return (
    <div>
      <h2 className="font-display text-3xl font-extrabold">{t.sell.specsTitle}</h2>
      <p className="mt-2 flex max-w-2xl items-start gap-2 rounded-2xl border-2 border-edge bg-accent-soft p-3 text-ink-2">
        <Icon name="info" size={18} className="mt-0.5" /> {t.sell.specsIntro}
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {input('cpu', t.sell.cpu, t.sell.cpuPh)}
        {input('gpu', t.sell.gpu, t.sell.gpuPh)}
        {numInput('ram', t.sell.ram)}
        <div className="grid grid-cols-[1fr_1.2fr] gap-3">
          <Field label={t.sell.storageType} htmlFor="storage_type" optional>
            <select id="storage_type" className="field" value={d.storage_type} onChange={(e) => up('storage_type', e.target.value)}>
              <option value="">—</option>
              <option value="SSD">SSD</option>
              <option value="HDD">HDD</option>
              <option value="eMMC">eMMC</option>
            </select>
          </Field>
          {numInput('storage', t.sell.storage)}
        </div>
        {numInput('age', t.sell.age)}
        <Field label={t.sell.conditionDetails} htmlFor="condition_details" optional>
          <input id="condition_details" className="field" dir="auto" value={d.condition_details} placeholder={t.sell.conditionDetailsPh} onChange={(e) => up('condition_details', e.target.value)} />
        </Field>
      </div>
    </div>
  );
}

function StepPhotos({ d, setD, error, laptop }: { d: Draft; setD: React.Dispatch<React.SetStateAction<Draft>>; error?: string; laptop: boolean }) {
  const { t, f } = useI18n();
  const { toast } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [processing, setProcessing] = useState(false);

  const add = async (files: FileList | File[]) => {
    setProcessing(true);
    const list = Array.from(files);
    const next: Photo[] = [];
    for (const file of list) {
      if (d.photos.length + next.length >= MAX_PHOTOS) {
        toast(t.sell.photoMax, 'coral');
        break;
      }
      try {
        const dataUrl = await processImage(file);
        next.push({ id: `${file.name}-${file.size}-${Math.random()}`, file, dataUrl });
      } catch (e) {
        toast(f((e as ImageError) === 'tooBig' ? t.sell.photoTooBig : t.sell.photoInvalid, { name: file.name }), 'coral');
      }
    }
    setD((x) => ({ ...x, photos: [...x.photos, ...next] }));
    setProcessing(false);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) add(e.dataTransfer.files);
  };

  return (
    <div>
      <h2 className="font-display text-3xl font-extrabold">{t.sell.photosTitle}</h2>
      <p className="mt-1 text-muted">{t.sell.photosHint}</p>
      {laptop && (
        <p className="mt-3 flex max-w-2xl items-start gap-2 rounded-2xl border-2 border-edge bg-night-muted p-3">
          <Icon name="scan" size={18} className="mt-0.5" /> {t.sell.photosLaptopHint}
        </p>
      )}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`mt-6 flex flex-col items-center justify-center rounded-[1.6rem] border-[3px] border-dashed p-10 text-center transition-colors ${
          over ? 'border-sage bg-sage-soft' : error ? 'border-danger bg-clay-soft/40' : 'border-edge bg-bg-2 bg-dots'
        }`}
      >
        <motion.span animate={over ? { scale: 1.1 } : { scale: 1 }} className="grid h-16 w-16 place-items-center rounded-2xl border-[3px] border-edge bg-accent text-on-accent">
          <Icon name="camera" size={30} />
        </motion.span>
        <p className="mt-4 font-display text-2xl font-extrabold">{t.sell.drop}</p>
        <button type="button" onClick={() => input.current?.click()} className="mt-1 font-semibold underline decoration-2 underline-offset-4 hover:text-sage">
          {t.sell.browse}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-label={t.sell.photosTitle}
          onChange={(e) => {
            if (e.target.files) add(e.target.files);
            e.target.value = '';
          }}
        />
        {processing && <p className="label-mono mt-3">{t.common.loading}</p>}
      </div>
      {error && <p className="mt-3 font-semibold text-danger" role="alert">{error}</p>}

      {d.photos.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          <AnimatePresence>
            {d.photos.map((p, i) => (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="group relative list-none overflow-hidden rounded-2xl border-[2.5px] border-edge bg-bg-2"
              >
                <img src={p.dataUrl} alt={`${t.sell.photosTitle} ${i + 1}`} className="aspect-square w-full object-cover" />
                {i === 0 && <span className="absolute start-2 top-2 rounded-full bg-accent px-2 py-0.5 label-mono !text-[0.62rem] border-2 border-edge text-on-accent">{t.sell.cover}</span>}
                <div className="absolute inset-x-2 bottom-2 flex justify-between gap-2">
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => setD((x) => ({ ...x, photos: [x.photos[i], ...x.photos.filter((_, j) => j !== i)] }))}
                      className="rounded-full border-2 border-edge bg-surface px-2 py-0.5 text-xs font-bold hover:bg-accent hover:text-on-accent"
                    >
                      {t.sell.cover}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((q) => q.id !== p.id) }))}
                    className="ms-auto grid h-8 w-8 place-items-center rounded-full border-2 border-edge bg-clay hover:scale-110"
                    aria-label={`${t.common.remove} ${i + 1}`}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function StepReview({ d, laptop, onEdit }: { d: Draft; laptop: boolean; onEdit: (s: StepKey) => void }) {
  const { t, f, price } = useI18n();
  const now = new Date().toISOString();
  const previewListing: Listing = {
    listing_id: 'draft',
    seller_id: ME.student_id,
    category_id: d.category_id,
    title: d.title || '—',
    description: d.description,
    item_type: d.item_type,
    listing_mode: d.mode ?? 'sale',
    price_amount: d.mode === 'sale' ? Number(d.price) : null,
    currency: d.mode === 'sale' ? 'EGP' : null,
    condition: (d.condition || 'good') as Condition,
    status: 'active',
    created_at: now,
    updated_at: now,
    images: d.photos.map((p, i) => ({ image_id: p.id, listing_id: 'draft', storage_key_or_url: p.dataUrl, display_order: i, uploaded_at: now })),
    laptop_spec: laptop
      ? {
          listing_id: 'draft',
          cpu: d.cpu || null,
          ram_gb: d.ram ? Number(d.ram) : null,
          gpu: d.gpu || null,
          storage_type: d.storage_type || null,
          storage_gb: d.storage ? Number(d.storage) : null,
          age_months: d.age ? Number(d.age) : null,
          condition_details: d.condition_details || null,
        }
      : null,
  };
  const Row = ({ label, value, step }: { label: string; value: ReactNode; step: StepKey }) => (
    <div className="flex items-start justify-between gap-4 border-b-2 border-dashed border-line py-3">
      <div>
        <dt className="label-mono text-muted">{label}</dt>
        <dd className="mt-0.5 font-semibold" dir="auto">
          {value || '—'}
        </dd>
      </div>
      <button type="button" onClick={() => onEdit(step)} className="text-sm font-bold underline underline-offset-4 hover:text-sage">
        {t.sell.edit}
      </button>
    </div>
  );
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_17rem]">
      <div>
        <h2 className="font-display text-3xl font-extrabold">{t.sell.reviewTitle}</h2>
        <dl className="mt-4">
          <Row label={t.sell.modeQ} value={d.mode ? t.modesAction[d.mode] : ''} step="type" />
          <Row label={t.sell.title_} value={d.title} step="details" />
          <Row label={t.sell.category} value={t.categories[d.category_id]} step="details" />
          <Row label={t.sell.condition} value={d.condition ? t.conditions[d.condition] : ''} step="details" />
          {d.mode === 'sale' && <Row label={t.sell.price} value={price(Number(d.price), 'EGP')} step="details" />}
          {laptop && <Row label={t.sell.specsTitle} value={[d.cpu, d.ram && `${d.ram}GB`, d.gpu, d.storage && `${d.storage}GB ${d.storage_type}`, d.age && f(t.common.monthsLong, { n: d.age })].filter(Boolean).join(' · ')} step="specs" />}
          <Row label={t.sell.photosTitle} value={String(d.photos.length)} step="photos" />
        </dl>
      </div>
      <div className="pointer-events-none">
        <p className="label-mono mb-3 text-muted">{t.sell.cardPreview}</p>
        <div>
          <ProductCard l={previewListing} />
        </div>
      </div>
    </div>
  );
}

function Success({ l, warn }: { l: Listing; warn: boolean }) {
  const { t } = useI18n();
  const laptop = l.category_id === LAPTOP_CATEGORY;
  return (
    <div className="relative overflow-hidden pb-24 pt-16">
      <div className="pointer-events-none absolute inset-0 bg-graph" aria-hidden />
      <div className="glow drift start-1/4 top-0 h-[28rem] w-[28rem] bg-accent" aria-hidden />
      <div className="relative mx-auto max-w-4xl px-5 text-center">
        <motion.span
          className="mx-auto grid h-24 w-24 place-items-center rounded-[1.8rem] bg-accent text-on-accent card"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        >
          <Icon name="check" size={44} weight={2.6} />
        </motion.span>
        <motion.h1
          className="mt-8 font-display text-[clamp(4rem,13vw,10rem)] font-extrabold leading-display condensed"
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.7, ease: EASE }}
        >
          {t.sell.successTitle}
        </motion.h1>
        <p className="mt-4 text-xl text-muted">{t.sell.successBody}</p>
        {warn && <p className="mx-auto mt-3 max-w-lg rounded-2xl border border-line bg-clay-soft p-3 font-semibold text-clay-ink">{t.sell.uploadPartial}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton to={`/listing/${l.listing_id}`} variant="ink" size="lg" icon="arrow">
            {t.sell.successView}
          </LinkButton>
          <Button variant="paper" size="lg" iconStart="plus" onClick={() => window.location.assign(BASE + 'sell')}>
            {t.sell.successAnother}
          </Button>
        </div>
        {laptop && (
          <div className="on-dark mx-auto mt-12 max-w-2xl rounded-[1.8rem] bg-night p-6 text-start text-night-ink">
            <p className="label-mono text-accent">{t.lab.kicker}</p>
            <h2 className="mt-2 font-display text-2xl font-extrabold">{t.sell.successAiTitle}</h2>
            <p className="mt-1 text-night-muted">{t.sell.successAiBody}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton to={`/lab/damage?listing=${l.listing_id}`} variant="limeDark" iconStart="scan">
                {t.listing.aiDamage}
              </LinkButton>
              <Link to={`/lab/price?listing=${l.listing_id}`} className="inline-flex h-11 items-center gap-2 rounded-2xl border-2 border-night-line px-5 font-display font-bold hover:border-accent hover:text-accent">
                <Icon name="tag" size={18} /> {t.listing.aiPrice}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
