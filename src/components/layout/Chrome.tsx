import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { setApiBase } from '../../api/http';
import { preview } from '../../api/preview';
import { listingsApi } from '../../api/services';
import type { Listing } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { Button, LinkButton } from '../ui/Button';
import { Modal } from '../ui/Bits';
import { Icon } from '../ui/Icon';
import { EASE } from '../ui/Motion';
import { Logo } from './Nav';

export function ConnectionDialog() {
  const { t } = useI18n();
  const { connectionOpen, setConnectionOpen, apiBase, toast } = useApp();
  const [value, setValue] = useState(apiBase ?? '');
  useEffect(() => setValue(apiBase ?? ''), [apiBase, connectionOpen]);

  return (
    <Modal open={connectionOpen} onClose={() => setConnectionOpen(false)} title={t.connection.title}>
      <p className="text-muted">{t.connection.body}</p>
      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setApiBase(value.trim() || null);
          setConnectionOpen(false);
        }}
      >
        <label htmlFor="api-base" className="font-display font-semibold">
          {t.connection.label}
        </label>
        <input
          id="api-base"
          className="field font-mono text-sm"
          dir="ltr"
          value={value}
          placeholder={t.connection.placeholder}
          onChange={(e) => setValue(e.target.value)}
          inputMode="url"
        />
        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit" variant="cobalt" icon="link">
            {t.connection.save}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setApiBase(null);
              setConnectionOpen(false);
            }}
          >
            {t.connection.disconnect}
          </Button>
        </div>
      </form>
      <div className="mt-6 flex items-center justify-between gap-3 border-t-2 border-dashed border-line pt-4">
        <span className="label-mono text-muted">
          {t.connection.current}: {apiBase ?? t.status.preview}
        </span>
        <button
          className="text-sm font-semibold underline decoration-2 underline-offset-4 hover:text-sage"
          onClick={() => {
            preview.reset();
            toast(t.connection.resetDone, 'lime');
          }}
        >
          {t.connection.resetPreview}
        </button>
      </div>
    </Modal>
  );
}

/** Floating compare tray — appears once at least one laptop is selected. */
export function CompareTray() {
  const { t, f } = useI18n();
  const { compare, removeCompare } = useApp();
  const loc = useLocation();
  const [items, setItems] = useState<Listing[]>([]);

  useEffect(() => {
    let alive = true;
    Promise.all(compare.map((id) => listingsApi.get(id).catch(() => null))).then((r) => alive && setItems(r.filter(Boolean) as Listing[]));
    return () => {
      alive = false;
    };
  }, [compare]);

  const hidden = loc.pathname.startsWith('/compare') || compare.length === 0;
  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ y: 120 }}
          animate={{ y: 0 }}
          exit={{ y: 140 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="fixed bottom-4 end-4 z-[65] flex items-center gap-3 rounded-2xl bg-forest p-2.5 pe-3 text-night-ink card [--bc:var(--color-forest)] [--ps:var(--color-accent)]"
        >
          <div className="flex -space-x-3 rtl:space-x-reverse">
            {items.map((l) => (
              <button
                key={l.listing_id}
                onClick={() => removeCompare(l.listing_id)}
                className="group relative h-12 w-12 overflow-hidden rounded-xl border-2 border-edge bg-surface"
                aria-label={`${t.common.remove}: ${l.title}`}
                title={l.title}
              >
                {l.images?.[0] && <img src={l.images[0].storage_key_or_url} alt="" className="h-full w-full object-cover" />}
                <span className="absolute inset-0 hidden place-items-center bg-night/70 group-hover:grid">
                  <Icon name="close" size={16} />
                </span>
              </button>
            ))}
            {compare.length < 2 && (
              <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-dashed border-white/70 font-display font-bold">
                +1
              </span>
            )}
          </div>
          <div className="hidden flex-col leading-tight sm:flex">
            <span className="label-mono text-night-muted">{f(t.compare.tray, { n: compare.length })}</span>
          </div>
          <LinkButton to="/compare" size="sm" variant="lime" icon="arrow">
            {t.common.compareNow}
          </LinkButton>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Footer() {
  const { t, toggle } = useI18n();
  return (
    <footer className="on-dark relative mt-0 overflow-hidden bg-night text-night-ink">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 pb-10 pt-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-sm font-display text-2xl font-bold leading-tight-x">{t.footer.tagline}</p>
          <p className="mt-4 max-w-md text-sm text-night-muted">{t.footer.disclaimer}</p>
        </div>
        <div>
          <p className="label-mono text-accent">{t.footer.explore}</p>
          <ul className="mt-4 space-y-2 font-display text-lg font-semibold">
            {[
              ['/market', t.nav.market],
              ['/sell', t.nav.sell],
              ['/exchange', t.nav.exchange],
              ['/donate', t.nav.donate],
              ['/dashboard', t.nav.dashboard],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="hover:text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-mono text-accent">{t.footer.lab}</p>
          <ul className="mt-4 space-y-2 font-display text-lg font-semibold">
            {[
              ['/lab/damage', t.lab.modules.damage.name],
              ['/lab/price', t.lab.modules.price.name],
              ['/lab/suitability', t.lab.modules.suit.name],
              ['/compare', t.lab.modules.compare.name],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="hover:text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <button onClick={toggle} className="mt-6 inline-flex items-center gap-2 rounded-xl border border-night-line px-4 py-2 font-display font-bold hover:border-accent hover:text-accent">
            <Icon name="globe" size={18} /> {t.nav.language}
          </button>
        </div>
      </div>
      <div className="border-t border-night-line">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-xs text-night-muted md:px-8">
          <span>{t.footer.project}</span>
          <span>{t.footer.credits}</span>
        </div>
      </div>
    </footer>
  );
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}
