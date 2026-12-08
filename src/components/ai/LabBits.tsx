import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, ServiceUnavailableError } from '../../api/http';
import type { AnalysisStatus } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { Icon } from '../ui/Icon';
import { EASE } from '../ui/Motion';
import { ScanCorners } from '../art/Doodles';

/**
 * Honest state panel for AI capabilities (System Design §7):
 * unavailable / unreachable / failed / inconclusive — never a fabricated result.
 */
export function ServiceState({ error, status, tool }: { error?: unknown; status?: AnalysisStatus; tool: string }) {
  const { t, f } = useI18n();
  const { setConnectionOpen } = useApp();

  let title = t.state.failedTitle;
  let body = t.state.failedBody;
  let extra: ReactNode = null;
  let icon: 'alert' | 'link' | 'info' = 'alert';

  if (error instanceof ServiceUnavailableError) {
    if (error.reason === 'not_connected') {
      icon = 'link';
      title = t.state.notConnectedTitle;
      body = f(t.state.notConnectedBody, { tool });
      extra = (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => setConnectionOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-accent px-4 py-2 font-display font-bold text-accent hover:bg-accent hover:text-on-accent"
          >
            <Icon name="settings" size={17} /> {t.state.openConnection}
          </button>
          <span className="text-sm text-night-muted">{t.state.notConnectedHow}</span>
        </div>
      );
    } else if (error.reason === 'unreachable') {
      title = t.state.unreachableTitle;
      body = t.state.unreachableBody;
    } else {
      title = t.state.serverTitle;
      body = t.state.serverBody;
    }
  } else if (error instanceof ApiError) {
    title = t.state.errorTitle;
    body = error.message;
    if (error.details.length)
      extra = (
        <ul className="mt-3 space-y-1 font-mono text-sm text-clay-soft">
          {error.details.map((d, i) => (
            <li key={i}>
              {d.field}: {d.issue}
            </li>
          ))}
        </ul>
      );
  } else if (status === 'inconclusive') {
    icon = 'info';
    title = t.state.inconclusiveTitle;
    body = t.state.inconclusiveBody;
  } else if (error) {
    body = (error as Error).message || t.common.errorGeneric;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="relative overflow-hidden rounded-3xl border-2 border-dashed border-night-line bg-surface/[0.03] p-6"
      role="status"
    >
      <div className="flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay text-ink">
          <Icon name={icon} size={24} />
        </span>
        <div>
          <h3 className="font-display text-xl font-extrabold text-night-ink">{title}</h3>
          <p className="mt-1.5 max-w-prose text-night-muted">{body}</p>
          {extra}
        </div>
      </div>
    </motion.div>
  );
}

/** Shows the output contract fields (names only) — documentation, not data. */
export function ContractCard({ fields }: { fields: string[] }) {
  const { t } = useI18n();
  return (
    <div className="rounded-3xl border border-night-line bg-night-3/60 p-5">
      <p className="label-mono text-accent">{t.lab.contract}</p>
      <p className="mt-1 text-sm text-night-muted">{t.lab.contractNote}</p>
      <div className="mt-4 space-y-2 font-mono text-[0.85rem]" dir="ltr">
        <div className="text-night-muted">{'{'}</div>
        {fields.map((fld) => (
          <div key={fld} className="flex items-center gap-3 ps-5">
            <span className="text-night-muted">{fld}</span>
            <span className="text-night-muted">:</span>
            <span className="h-3 w-24 rounded-full bg-surface/10" aria-label="no value yet" />
          </div>
        ))}
        <div className="text-night-muted">{'}'}</div>
      </div>
    </div>
  );
}

/** Idle "attract" frame — decorative only; never draws findings. */
export function IdleScanner({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-3xl bg-night-3/50 bg-graph-dark">
      <ScanCorners className="m-4" />
      <div className="scanline" />
      <div className="relative z-10 text-center">
        {children}
        <p className="label-mono mt-3 text-accent/80">
          <span className="blink">▮</span> {label}
        </p>
      </div>
    </div>
  );
}

/** Lab page header used by every tool. */
export function LabHeader({ title, method, what, accent = 'lime' }: { title: string; method: string; what: string; accent?: 'lime' | 'purple' }) {
  const { t } = useI18n();
  return (
    <header className="relative pb-10 pt-6">
      <Link to="/lab" className="label-mono inline-flex items-center gap-2 text-night-muted hover:text-accent">
        <Icon name="arrow" size={14} className="rotate-180" /> {t.lab.back}
      </Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <h1 className="font-display text-[clamp(3rem,9vw,7.5rem)] font-extrabold leading-display text-night-ink">{title}</h1>
        <span
          className={`mb-3 inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 font-mono text-sm ${
            accent === 'lime' ? 'border-accent text-accent' : 'border-night-muted text-night-muted'
          }`}
        >
          <Icon name="cpu" size={16} /> {method}
        </span>
      </div>
      <p className="mt-5 max-w-3xl text-lg text-night-muted">{what}</p>
    </header>
  );
}
