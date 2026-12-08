import { motion } from 'motion/react';
import type { PriceExplanationRow } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { EASE } from '../ui/Motion';

/**
 * Diverging bar chart of SHAP contributions returned by the API.
 * Positive = raised this estimate (toward the reading end), negative = lowered it.
 * Bars mirror automatically in RTL via logical positioning.
 */
export function ShapChart({ rows, currency, base, estimate }: { rows: PriceExplanationRow[]; currency: string | null; base?: number | null; estimate?: number | null }) {
  const { t, price, num } = useI18n();
  const sorted = [...rows].sort((a, b) => Math.abs(b.shap_contribution) - Math.abs(a.shap_contribution));
  const max = Math.max(...sorted.map((r) => Math.abs(r.shap_contribution)), 1);
  const amount = (v: number) => (currency ? price(Math.abs(v), currency) : num(Math.abs(v)));
  const signed = (v: number) => `${v >= 0 ? '+' : '−'}${amount(v)}`;
  const Signed = ({ v }: { v: number }) => (
    <>
      {v >= 0 ? '+' : '−'}
      <bdi>{amount(v)}</bdi>
    </>
  );

  return (
    <figure>
      {base != null && (
        <div className="mb-4 flex flex-wrap items-center gap-3 font-mono text-sm">
          <span className="rounded-lg border border-night-line px-2.5 py-1 text-night-muted">
            {t.price.base}: {currency ? price(base, currency) : num(base)}
          </span>
          {estimate != null && (
            <>
              <span className="text-night-muted">→</span>
              <span className="rounded-lg bg-accent px-2.5 py-1 font-bold text-on-accent">
                {t.price.final}: {currency ? price(estimate, currency) : num(estimate)}
              </span>
            </>
          )}
        </div>
      )}
      <ul className="space-y-2.5" role="list">
        {sorted.map((r, i) => {
          const pct = (Math.abs(r.shap_contribution) / max) * 50;
          const up = r.shap_contribution >= 0;
          return (
            <li key={r.feature_name + i} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate font-display font-semibold">{r.feature_name}</p>
                {r.feature_value != null && (
                  <p className="truncate font-mono text-xs text-night-muted" dir="auto">
                    {String(r.feature_value)}
                  </p>
                )}
              </div>
              <div className="relative h-9 rounded-lg bg-surface/[0.04]">
                <span className="absolute inset-y-0 start-1/2 w-px bg-surface/30" aria-hidden />
                <motion.span
                  className={`absolute inset-y-1.5 rounded-md ${up ? 'bg-accent text-on-accent' : 'bg-clay'} text-on-accent`}
                  style={up ? { insetInlineStart: '50%' } : { insetInlineEnd: '50%' }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06, duration: 0.7, ease: EASE }}
                />
                <span
                  className={`absolute top-1/2 -translate-y-1/2 font-mono text-xs font-bold ${up ? 'text-accent' : 'text-clay'}`}
                  style={up ? { insetInlineEnd: '0.5rem' } : { insetInlineStart: '0.5rem' }}
                >
                  <Signed v={r.shap_contribution} />
                </span>
                <span className="sr-only">
                  {r.feature_name} {up ? t.price.raises : t.price.lowers} {signed(r.shap_contribution)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-4 flex flex-wrap gap-4 text-xs text-night-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-accent text-on-accent" /> {t.price.raises}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-5 rounded-sm bg-clay" /> {t.price.lowers}
        </span>
      </figcaption>
    </figure>
  );
}
