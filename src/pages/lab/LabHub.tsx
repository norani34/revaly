import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LabShell } from '../../components/ai/LabShell';
import { Kicker } from '../../components/ui/Bits';
import { Icon } from '../../components/ui/Icon';
import { EASE, Reveal, SplitWords } from '../../components/ui/Motion';
import { ScanCorners } from '../../components/art/Doodles';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { asset } from '../../lib/asset';

export default function LabHub() {
  const { t } = useI18n();
  const { preview, setConnectionOpen } = useApp();
  const m = t.lab.modules;

  const tools: { key: string; to: string; name: string; method: string; out: string; visual: ReactNode; span: string }[] = [
    { key: 'damage', to: '/lab/damage', ...m.damage, visual: <DamageVisual />, span: 'lg:col-span-7' },
    { key: 'price', to: '/lab/price', ...m.price, visual: <PriceVisual />, span: 'lg:col-span-5' },
    { key: 'shap', to: '/lab/price', ...m.shap, visual: <ShapVisual />, span: 'lg:col-span-4' },
    { key: 'suit', to: '/lab/suitability', ...m.suit, visual: <SuitVisual />, span: 'lg:col-span-4' },
    { key: 'compare', to: '/compare', ...m.compare, visual: <CompareVisual />, span: 'lg:col-span-4' },
    { key: 'search', to: '/market', ...m.search, visual: <SearchVisual />, span: 'lg:col-span-12' },
  ];

  return (
    <LabShell>
      <header className="grid gap-10 pt-6 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <Kicker dark>{t.lab.kicker}</Kicker>
          <h1 className="mt-5 font-display text-[clamp(5rem,18vw,15rem)] font-extrabold leading-display text-accent condensed">
            <SplitWords text={t.lab.title} />
          </h1>
          <p className="mt-4 max-w-2xl text-xl text-night-muted">{t.lab.sub}</p>
        </div>
        <div className="rounded-[1.8rem] border-2 border-night-line bg-night-2/80 p-5 backdrop-blur">
          <div className="flex items-center justify-between">
            <p className="label-mono text-accent">{t.lab.statusTitle}</p>
            <button onClick={() => setConnectionOpen(true)} className="label-mono text-night-muted underline underline-offset-4 hover:text-accent">
              {t.status.open}
            </button>
          </div>
          <ul className="mt-4 space-y-2">
            {[m.damage, m.price, m.shap, m.suit, m.compare, m.search].map((x) => (
              <li key={x.name} className="flex items-center justify-between gap-3 rounded-xl bg-surface/[0.04] px-3 py-2">
                <span className="font-display font-semibold">{x.name}</span>
                <span className={`flex items-center gap-2 font-mono text-xs ${preview ? 'text-clay' : 'text-accent'}`}>
                  <span className={`h-2 w-2 rounded-full ${preview ? 'bg-clay' : 'bg-accent blink text-on-accent'} text-on-accent`} />
                  {preview ? t.lab.notConnected : t.lab.connected}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </header>

      <ul className="mt-12 flex flex-wrap gap-3">
        {t.lab.principles.map((p, i) => (
          <motion.li
            key={p}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.1, ease: EASE }}
            className="flex items-center gap-2 rounded-full border-2 border-accent/40 px-4 py-2 font-display font-semibold"
          >
            <Icon name="check" size={16} className="text-accent" weight={3} /> {p}
          </motion.li>
        ))}
      </ul>

      {/* Pipeline */}
      <section className="mt-20" aria-labelledby="pipe-title">
        <h2 id="pipe-title" className="font-display text-3xl font-extrabold">
          {t.lab.pipelineTitle}
        </h2>
        <ol className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {t.lab.pipeline.map((step, i) => (
            <motion.li
              key={step}
              className="relative list-none"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5, ease: EASE }}
            >
              <div className={`flex h-full min-h-[6.5rem] flex-col justify-between rounded-2xl border-2 p-4 ${i === t.lab.pipeline.length - 1 ? 'border-accent bg-accent text-on-accent' : 'border-night-line bg-night-2'}`}>
                <span className="font-mono text-xs opacity-60">0{i + 1}</span>
                <span className="font-display text-lg font-bold" dir="auto">{step}</span>
              </div>
              {i < t.lab.pipeline.length - 1 && (
                <span className="absolute -end-3 top-1/2 z-10 hidden -translate-y-1/2 text-accent lg:block" aria-hidden>
                  <Icon name="chevron" size={22} weight={3} />
                </span>
              )}
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Tools */}
      <section className="mt-20 grid gap-5 lg:grid-cols-12">
        {tools.map((tool, i) => (
          <Reveal key={tool.key} delay={(i % 3) * 0.06} className={tool.span}>
            <Link
              to={tool.to}
              className="group relative flex h-full min-h-[20rem] flex-col overflow-hidden rounded-[2rem] border-2 border-night-line bg-night-2/80 p-6 transition-colors hover:border-accent"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-sm text-night-muted">0{i + 1}</span>
                  <h3 className="mt-2 font-display text-[clamp(1.8rem,3vw,2.6rem)] font-extrabold leading-tight-x">{tool.name}</h3>
                  <p className="mt-1 font-mono text-[0.8rem] text-accent">{tool.method}</p>
                </div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-night-line transition-all group-hover:rotate-[-30deg] group-hover:border-accent group-hover:bg-accent group-hover:text-on-accent">
                  <Icon name="arrowUpRight" size={20} />
                </span>
              </div>
              <div className="my-6 flex-1">{tool.visual}</div>
              <p className="max-w-lg text-night-muted">{tool.out}</p>
            </Link>
          </Reveal>
        ))}
      </section>
    </LabShell>
  );
}

/* ── Explanatory visuals: they illustrate the METHOD, never an output value ── */

function DamageVisual() {
  return (
    <div className="relative h-56 overflow-hidden rounded-2xl">
      <img src={asset('/img/laptop-glow.jpg')} alt="" className="h-full w-full object-cover opacity-70" loading="lazy" />
      <ScanCorners className="m-4" />
      <div className="scanline" />
      <div className="absolute bottom-3 start-3 flex flex-wrap gap-1.5 font-mono text-[0.7rem]" dir="ltr">
        {['scratch', 'crack', 'dent', 'screen'].map((c) => (
          <span key={c} className="rounded-md border border-accent/50 bg-night/80 px-2 py-0.5 text-accent">
            class:{c}
          </span>
        ))}
      </div>
    </div>
  );
}

function PriceVisual() {
  const feats = ['cpu', 'ram', 'gpu', 'storage', 'age', 'condition', 'damage'];
  return (
    <div className="flex h-56 flex-col justify-center gap-3 font-mono text-sm" dir="ltr">
      <div className="flex flex-wrap gap-1.5">
        {feats.map((f, i) => (
          <motion.span
            key={f}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.07 }}
            className="rounded-lg border border-night-line px-2.5 py-1 text-night-ink"
          >
            {f}
          </motion.span>
        ))}
      </div>
      <div className="flex items-center gap-3 text-accent">
        <span className="h-px flex-1 bg-accent/40" /> XGBRegressor.predict() <span className="h-px flex-1 bg-accent/40" />
      </div>
      <div className="self-start rounded-xl border-2 border-dashed border-accent/60 px-4 py-2 text-accent">estimated_price = ?</div>
    </div>
  );
}

function ShapVisual() {
  // Schematic: arrows only, no magnitudes.
  const { t } = useI18n();
  return (
    <div className="flex h-44 flex-col justify-center gap-2.5 font-mono text-xs" dir="ltr">
      {[
        ['feature_a', 'up'],
        ['feature_b', 'down'],
        ['feature_c', 'up'],
      ].map(([f, d]) => (
        <div key={f} className="flex items-center gap-3">
          <span className="w-20 text-night-muted">{f}</span>
          <span className={`flex h-6 flex-1 items-center rounded-md border border-dashed ${d === 'up' ? 'justify-end border-accent/50 text-accent' : 'justify-start border-clay/60 text-clay'} px-2`}>
            {d === 'up' ? `→ ${t.price.raises}` : `← ${t.price.lowers}`}
          </span>
        </div>
      ))}
    </div>
  );
}

function SuitVisual() {
  const { t } = useI18n();
  const icons = { programming: 'cpu', studying: 'message', gaming: 'bolt', general_use: 'globe' } as const;
  return (
    <div className="grid h-44 grid-cols-2 gap-2">
      {(Object.keys(icons) as (keyof typeof icons)[]).map((p) => (
        <div key={p} className="flex items-center gap-2 rounded-xl border border-night-line px-3 font-display font-semibold">
          <Icon name={icons[p]} size={16} className="text-accent" /> {t.purposes[p]}
        </div>
      ))}
    </div>
  );
}

function CompareVisual() {
  return (
    <div className="flex h-44 items-center justify-center gap-4">
      <div className="grid h-28 w-24 place-items-center rounded-2xl border-2 border-night-line font-display text-4xl font-extrabold">A</div>
      <span className="font-mono text-accent">vs</span>
      <div className="grid h-28 w-24 place-items-center rounded-2xl border-2 border-accent bg-accent font-display text-4xl font-extrabold text-on-accent">B</div>
    </div>
  );
}

function SearchVisual() {
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
      <div className="rounded-2xl border border-night-line bg-night-3/60 p-4">
        <p className="label-mono text-night-muted">query · ar</p>
        <p className="mt-1 font-display text-2xl font-bold" lang="ar" dir="rtl">
          لابتوب كويس للبرمجة
        </p>
      </div>
      <div className="flex flex-col items-center gap-1 font-mono text-xs text-accent" dir="ltr">
        <span>embed → cosine similarity</span>
        <Icon name="swap" size={22} />
      </div>
      <div className="rounded-2xl border border-night-line bg-night-3/60 p-4">
        <p className="label-mono text-night-muted">query · en</p>
        <p className="mt-1 font-display text-2xl font-bold" lang="en" dir="ltr">
          a good laptop for coding
        </p>
      </div>
    </div>
  );
}
