import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { Icon } from '../ui/Icon';
import { LinkButton } from '../ui/Button';
import { EASE } from '../ui/Motion';
import { RevalyMark, RevalyWordmark } from '../art/Brand';

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="ReValy — home">
      <span className="transition-transform duration-300 group-hover:-rotate-6">
        <RevalyMark size={40} tone={dark ? 'accent' : 'auto'} />
      </span>
      <RevalyWordmark dark={dark} className="text-[1.35rem] leading-none max-[379px]:hidden sm:text-[1.6rem]" />
    </Link>
  );
}

/** Always-visible honesty marker: sample data vs live API. */
function StatusChip() {
  const { t } = useI18n();
  const { preview, apiBase, setConnectionOpen } = useApp();
  return (
    <button
      onClick={() => setConnectionOpen(true)}
      className="flex h-9 min-w-9 items-center justify-center gap-2 rounded-full border border-line px-2.5 text-[0.78rem] font-semibold text-muted hover:border-edge hover:text-ink"
      aria-label={`${preview ? t.status.preview : t.status.live} — ${t.status.open}`}
      title={preview ? t.status.previewDetail : `${t.status.liveDetail} ${apiBase}`}
    >
      <span className="relative grid h-2.5 w-2.5 place-items-center">
        <span className={`pulse-ring absolute h-2.5 w-2.5 rounded-full ${preview ? 'bg-clay' : 'bg-sage'}`} />
        <span className={`relative h-2.5 w-2.5 rounded-full ${preview ? 'bg-clay' : 'bg-sage'}`} />
      </span>
      <span className="hidden whitespace-nowrap xl:inline">{preview ? t.status.preview : t.status.live}</span>
    </button>
  );
}

const iconBtn = 'grid h-10 w-10 place-items-center rounded-xl border border-line text-ink transition-colors hover:border-edge hover:bg-bg-2';

export function Nav() {
  const { t, toggle } = useI18n();
  const { compare, saved, theme, toggleTheme, setPaletteOpen } = useApp();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.3 });

  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const links = [
    { to: '/market', label: t.nav.market, icon: 'search' as const },
    { to: '/lab', label: t.nav.lab, icon: 'sparkle' as const },
    { to: '/exchange', label: t.nav.exchange, icon: 'swap' as const },
    { to: '/donate', label: t.nav.donate, icon: 'gift' as const },
  ];
  const themeLabel = theme === 'dark' ? t.nav.themeToLight : t.nav.themeToDark;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[200] focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:font-bold focus:text-on-accent">
        {t.nav.skip}
      </a>
      <motion.div className="fixed inset-x-0 top-0 z-[80] h-[3px] origin-left bg-sage rtl:origin-right" style={{ scaleX: progress }} aria-hidden />
      <header className="sticky top-0 z-[70] px-3 pt-3 sm:px-5">
        <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 rounded-2xl bg-surface/90 px-3 card backdrop-blur-md sm:px-4" aria-label="Main">
          <div className="flex items-center gap-2 sm:gap-3">
            <Logo />
            <StatusChip />
          </div>

          <ul className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3.5 py-2 font-display font-semibold transition-colors ${isActive ? 'bg-ink text-bg' : 'text-ink-2 hover:bg-bg-2 hover:text-ink'}`
                  }
                >
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="flex h-10 items-center gap-2 rounded-xl border border-line px-2.5 text-muted transition-colors hover:border-edge hover:text-ink"
              aria-label={t.palette.open}
              title={`${t.palette.open} (Ctrl K)`}
            >
              <Icon name="search" size={18} />
              <kbd className="hidden rounded-md bg-bg-2 px-1.5 py-0.5 font-mono text-[0.68rem] text-muted xl:inline" dir="ltr">
                Ctrl K
              </kbd>
            </button>
            {compare.length > 0 && (
              <Link to="/compare" className="hidden h-10 items-center gap-1.5 rounded-xl bg-forest px-3 font-display text-sm font-bold text-accent xl:flex" title={t.nav.compare}>
                <Icon name="compare" size={16} /> {compare.length}/2
              </Link>
            )}
            <button onClick={toggleTheme} className={`${iconBtn} hidden sm:grid`} aria-label={themeLabel} title={themeLabel}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
                </motion.span>
              </AnimatePresence>
            </button>
            <button onClick={toggle} className={`${iconBtn} hidden px-2 font-display font-extrabold sm:grid`} aria-label={t.nav.languageLabel} title={t.nav.language}>
              <span lang={t.nav.languageShort === 'ع' ? 'ar' : 'en'}>{t.nav.languageShort}</span>
            </button>
            <Link to="/dashboard?tab=saved" className={`${iconBtn} relative hidden md:grid`} aria-label={`${t.nav.saved} (${saved.length})`} title={t.nav.saved}>
              <Icon name="heart" size={18} />
              {saved.length > 0 && (
                <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 font-mono text-[0.65rem] font-bold text-on-accent">{saved.length}</span>
              )}
            </Link>
            <NavLink
              to="/dashboard"
              end
              className={({ isActive }) => `${iconBtn} hidden md:grid ${isActive ? '!border-ink !bg-ink !text-bg' : ''}`}
              aria-label={t.nav.dashboard}
              title={t.nav.dashboard}
            >
              <Icon name="user" size={18} />
            </NavLink>
            <LinkButton to="/sell" size="sm" iconStart="plus" className="!h-10 !px-2.5 sm:!px-3.5" aria-label={t.nav.sell}>
              <span className="hidden sm:inline">{t.nav.sell}</span>
            </LinkButton>
            <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-bg lg:hidden" aria-label={t.nav.menu} aria-expanded={open}>
              <Icon name="menu" size={20} />
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="on-dark fixed inset-0 z-[120] flex flex-col bg-night text-night-ink"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35, ease: EASE }}
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
          >
            <div className="flex items-center justify-between p-4">
              <Logo dark />
              <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-xl border border-night-line text-accent" aria-label={t.nav.close} autoFocus>
                <Icon name="close" size={22} />
              </button>
            </div>
            <ul className="flex flex-1 flex-col justify-center gap-1 px-6">
              {[...links, { to: '/dashboard', label: t.nav.dashboard, icon: 'user' as const }, { to: '/compare', label: t.nav.compare, icon: 'compare' as const }].map((l, i) => (
                <motion.li key={l.to} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.4, ease: EASE }}>
                  <NavLink
                    to={l.to}
                    className={({ isActive }) =>
                      `flex items-center gap-4 border-b border-night-line py-3 font-display text-[clamp(1.9rem,8vw,3.2rem)] font-extrabold leading-tight-x ${isActive ? 'text-accent' : 'hover:text-accent'}`
                    }
                  >
                    <Icon name={l.icon} size={22} className="text-night-muted" />
                    {l.label}
                  </NavLink>
                </motion.li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-3 p-6">
              <button onClick={toggleTheme} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-night-line font-display font-bold">
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} /> {theme === 'dark' ? t.dashboard.light : t.dashboard.dark}
              </button>
              <button onClick={toggle} className="h-12 rounded-xl border border-night-line font-display font-bold">
                {t.nav.language}
              </button>
              <LinkButton to="/sell" variant="accentDark" size="lg" iconStart="plus" className="col-span-2">
                {t.nav.sell}
              </LinkButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
