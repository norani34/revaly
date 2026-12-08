import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ListingMode } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { Icon, type IconName } from './Icon';
import { EASE } from './Motion';

/* ── Mode badge: same shape for all modes, told apart by icon + label + tint ── */
const MODE_STYLE: Record<ListingMode, string> = {
  sale: 'bg-accent text-on-accent',
  exchange: 'bg-sage-soft text-sage-ink',
  donation: 'bg-ink text-bg',
};
const MODE_ICON: Record<ListingMode, IconName> = { sale: 'tag', exchange: 'swap', donation: 'gift' };

export function ModeBadge({ mode, className = '' }: { mode: ListingMode; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-[0.75rem] font-bold shadow-sm ${MODE_STYLE[mode]} ${className}`}>
      <Icon name={MODE_ICON[mode]} size={13} weight={2.4} />
      {t.modes[mode]}
    </span>
  );
}

export function Kicker({ children, className = '', dark = false }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <p className={`label-mono flex items-center gap-2 ${dark ? 'text-accent' : 'text-sage-ink'} ${className}`}>
      <span className={`inline-block h-1.5 w-5 rounded-full ${dark ? 'bg-accent' : 'bg-sage'}`} aria-hidden />
      {children}
    </p>
  );
}

/** Consistent section header used across pages — keeps the rhythm organized. */
export function SectionHead({
  kicker,
  title,
  sub,
  action,
  dark = false,
  id,
}: {
  kicker?: string;
  title: ReactNode;
  sub?: string;
  action?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-3xl">
        {kicker && <Kicker dark={dark}>{kicker}</Kicker>}
        <h2 id={id} className="mt-3 h-section">
          {title}
        </h2>
        {sub && <p className={`mt-3 max-w-xl text-lg ${dark ? 'text-night-muted' : 'text-muted'}`}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-5 w-5 animate-spin rounded-full border-[3px] border-current border-t-transparent ${className}`} aria-hidden />;
}

/* ── Form field wrapper with accessible label + error ── */
export function Field({
  label,
  hint,
  error,
  children,
  optional,
  className = '',
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  optional?: boolean;
  className?: string;
  htmlFor: string;
}) {
  const { t } = useI18n();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="flex items-baseline gap-2 font-display text-[0.95rem] font-semibold">
        {label}
        {optional && <span className="label-mono !text-[0.6rem] text-muted">{t.common.optional}</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="text-sm text-muted" id={`${htmlFor}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-danger" id={`${htmlFor}-err`} role="alert">
          <Icon name="alert" size={15} /> {error}
        </p>
      )}
    </div>
  );
}

/* ── Empty state ── */
export function EmptyState({ title, body, action, icon = 'search' }: { title: string; body: string; action?: ReactNode; icon?: IconName; tone?: string }) {
  return (
    <div className="relative mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-3xl bg-sage-soft text-sage-ink">
        <Icon name={icon} size={34} />
      </span>
      <h3 className="mt-6 font-display text-3xl font-extrabold leading-tight-x">{title}</h3>
      {body && <p className="mt-3 text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ── Marquee band ── */
export function Marquee({ items, className = '', speed = 34, separator = '✦' }: { items: string[]; className?: string; speed?: number; separator?: string }) {
  // Short words (e.g. Arabic) would leave a gap: repeat until one row is wider than any screen.
  const filled = Array.from({ length: 4 }, () => items).flat();
  const row = (key: string) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={key === 'b'}>
      {filled.map((it, i) => (
        <span key={i} className="flex items-center">
          <span className="px-6 md:px-10">{it}</span>
          <span className="opacity-60">{separator}</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`marquee overflow-hidden whitespace-nowrap ${className}`}>
      <div className="marquee-track" style={{ ['--marquee-speed' as string]: `${speed}s` }}>
        {row('a')}
        {row('b')}
      </div>
    </div>
  );
}

/* ── Modal (portal, focus management, Esc to close) ── */
export function Modal({
  open,
  onClose,
  title,
  children,
  tone = 'paper',
  align = 'center',
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  tone?: 'paper' | 'night';
  align?: 'center' | 'top';
  wide?: boolean;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement as HTMLElement;
    const t = window.setTimeout(() => {
      if (panel.current?.contains(document.activeElement)) return; // something inside already has focus
      const first =
        panel.current?.querySelector<HTMLElement>('[data-autofocus]') ??
        panel.current?.querySelector<HTMLElement>('input, textarea, select, button, a[href]');
      first?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('input, textarea, select, button, a[href], [tabindex="0"]');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      restore.current?.focus?.();
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 z-[100] flex justify-center p-3 sm:p-6 ${align === 'top' ? 'items-start pt-[10vh]' : 'items-end sm:items-center'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-night/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            className={`relative w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-[1.6rem] card p-6 sm:p-8 ${
              tone === 'night' ? 'on-dark bg-night-2 text-night-ink [--bc:var(--color-night-line)]' : 'bg-surface text-ink'
            }`}
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 id={id} className="font-display text-2xl font-extrabold leading-tight-x">
                {title}
              </h2>
              <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[1.5px] border-edge hover:bg-accent hover:text-on-accent" aria-label="Close">
                <Icon name="close" size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ── Toasts ── */
export function Toasts() {
  const { toasts, dismiss } = useApp();
  const tones: Record<string, string> = {
    ink: 'bg-ink text-bg [--ps:var(--color-accent)]',
    lime: 'bg-accent text-on-accent',
    coral: 'bg-clay-soft text-clay-ink [--bc:var(--color-clay)]',
    purple: 'bg-sage-soft text-sage-ink',
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[110] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.3, ease: EASE }}
            className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl card px-4 py-3 font-display font-semibold ${tones[t.tone]}`}
          >
            <Icon name={t.tone === 'coral' ? 'alert' : 'check'} size={18} />
            <span>{t.text}</span>
            <button onClick={() => dismiss(t.id)} className="ms-2 opacity-70 hover:opacity-100" aria-label="Dismiss">
              <Icon name="close" size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
