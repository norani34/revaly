import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { contactApi, exchangeApi, listingsApi } from '../api/services';
import { preview } from '../api/preview';
import type { Listing, ListingStatus } from '../api/types';
import { CardSkeleton, isLaptop, ListingPrice, ProductCard } from '../components/market/ProductCard';
import { EmptyState, Kicker, ModeBadge, Modal } from '../components/ui/Bits';
import { Button, LinkButton } from '../components/ui/Button';
import { Icon, type IconName } from '../components/ui/Icon';
import { EASE } from '../components/ui/Motion';
import { ME } from '../data/seed';
import { useI18n } from '../i18n/I18nProvider';
import { useApp, useAsync } from '../state/AppState';
import { RequestCard } from './Exchange';

type Tab = 'listings' | 'saved' | 'recent' | 'exchange' | 'messages' | 'settings';
const TABS: Tab[] = ['listings', 'saved', 'recent', 'exchange', 'messages', 'settings'];

export default function Dashboard() {
  const { t, f } = useI18n();
  const { saved } = useApp();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'listings';
  const setTab = (k: Tab) => setParams(k === 'listings' ? {} : { tab: k }, { replace: true });
  const { data } = useAsync(() => listingsApi.list({ seller_id: ME.student_id, page_size: 100 }), []);
  const mine = data?.items ?? [];
  const swaps = exchangeApi.mine().filter((r) => r.status === 'active');
  const stats: { k: string; n: number; icon: IconName }[] = [
    { k: t.dashboard.stats.active, n: mine.filter((l) => l.status === 'active').length, icon: 'tag' },
    { k: t.dashboard.stats.reserved, n: mine.filter((l) => l.status === 'reserved').length, icon: 'clock' },
    { k: t.dashboard.stats.swaps, n: swaps.length, icon: 'swap' },
    { k: t.nav.saved, n: saved.length, icon: 'heart' },
  ];

  return (
    <div className="pb-24">
      <section className="on-dark relative -mt-[76px] overflow-hidden bg-night pb-20 pt-[120px] text-night-ink">
        <div className="pointer-events-none absolute inset-0 bg-graph-dark" aria-hidden />
        <div className="glow -top-24 end-0 h-[26rem] w-[26rem] bg-sage opacity-30" aria-hidden />
        <div className="relative mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-8 px-5 md:px-8">
          <div>
            <Kicker dark>{t.dashboard.kicker}</Kicker>
            <h1 className="mt-4 font-display text-[clamp(2.8rem,8vw,6.5rem)] font-extrabold leading-display condensed">{f(t.dashboard.hello, { name: ME.display_name })}</h1>
            <p className="mt-4 text-lg text-night-muted">{t.dashboard.sub}</p>
          </div>
          <span className="grid h-24 w-24 place-items-center rounded-[1.8rem] bg-accent font-display text-5xl font-extrabold text-on-accent" aria-hidden>
            {ME.display_name.slice(0, 1)}
          </span>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <div className="relative z-10 -mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.k}
              className="flex items-center justify-between gap-3 rounded-[1.4rem] bg-surface p-5 card"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 + i * 0.06, ease: EASE }}
            >
              <div>
                <p className="font-display text-4xl font-extrabold">{s.n}</p>
                <p className="mt-1 text-sm font-semibold text-muted">{s.k}</p>
              </div>
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${i === 0 ? 'bg-accent text-on-accent' : 'bg-sage-soft text-sage-ink'}`}>
                <Icon name={s.icon} size={19} />
              </span>
            </motion.div>
          ))}
        </div>

        <LayoutGroup id="dash-tabs">
          <div className="no-scrollbar mt-12 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
            {TABS.map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                aria-controls={`panel-${k}`}
                id={`tab-${k}`}
                onClick={() => setTab(k)}
                className={`relative shrink-0 px-4 pb-3 pt-2 font-display text-[1.05rem] font-bold ${tab === k ? '' : 'text-muted hover:text-ink'}`}
              >
                {t.dashboard.tabs[k]}
                {k === 'saved' && saved.length > 0 && <span className="ms-1.5 rounded-full bg-accent px-1.5 font-mono text-[0.7rem] text-on-accent">{saved.length}</span>}
                {tab === k && <motion.span layoutId="dash-tab" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-ink" />}
              </button>
            ))}
          </div>
        </LayoutGroup>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="pt-8"
          >
            {tab === 'listings' && <MyListings items={mine} />}
            {tab === 'saved' && <SavedGrid />}
            {tab === 'recent' && <RecentGrid />}
            {tab === 'exchange' && <MySwaps />}
            {tab === 'messages' && <Messages />}
            {tab === 'settings' && <Settings />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Loads listings by id (saved / recently viewed). Missing ones (removed) are skipped. */
function useListingsById(ids: string[]) {
  return useAsync(async () => (await Promise.all(ids.map((id) => listingsApi.get(id).catch(() => null)))).filter(Boolean) as Listing[], [ids.join(',')]);
}

function ListingGrid({ ids, empty, icon }: { ids: string[]; empty: string; icon: IconName }) {
  const { t } = useI18n();
  const { data, loading } = useListingsById(ids);
  if (ids.length === 0)
    return (
      <EmptyState
        title={empty}
        body=""
        icon={icon}
        action={
          <LinkButton to="/market" icon="arrow">
            {t.home.ctaBrowse}
          </LinkButton>
        }
      />
    );
  return (
    <div className="grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {loading && !data ? ids.slice(0, 4).map((id) => <CardSkeleton key={id} />) : data?.map((l) => <ProductCard key={l.listing_id} l={l} />)}
    </div>
  );
}

function SavedGrid() {
  const { t } = useI18n();
  const { saved } = useApp();
  return <ListingGrid ids={saved} empty={t.dashboard.savedEmpty} icon="heart" />;
}

function RecentGrid() {
  const { t } = useI18n();
  const { recent, clearRecent } = useApp();
  return (
    <div>
      {recent.length > 0 && (
        <div className="mb-5 flex justify-end">
          <Button variant="ghost" size="sm" iconStart="trash" onClick={clearRecent}>
            {t.dashboard.clearRecent}
          </Button>
        </div>
      )}
      <ListingGrid ids={recent} empty={t.dashboard.recentEmpty} icon="clock" />
    </div>
  );
}

function MyListings({ items }: { items: Listing[] }) {
  const { t, ago } = useI18n();
  const { toast } = useApp();
  const [removing, setRemoving] = useState<Listing | null>(null);
  const setStatus = async (l: Listing, status: ListingStatus) => {
    await listingsApi.update(l.listing_id, { status });
    toast(t.listing.updated, 'lime');
  };
  if (items.length === 0)
    return (
      <div className="rounded-[2rem] border-[3px] border-dashed border-line p-10 text-center">
        <p className="font-display text-2xl font-bold">{t.dashboard.listingsEmpty}</p>
        <LinkButton to="/sell" className="mt-5" iconStart="plus">
          {t.dashboard.newListing}
        </LinkButton>
      </div>
    );
  return (
    <div>
      <div className="mb-5 flex justify-end">
        <LinkButton to="/sell" iconStart="plus" size="sm">
          {t.dashboard.newListing}
        </LinkButton>
      </div>
      <ul className="space-y-3">
        {items.map((l) => (
          <li key={l.listing_id} className="grid items-center gap-4 rounded-[1.6rem] border-[2.5px] border-edge bg-surface p-3 sm:grid-cols-[auto_1fr_auto]">
            <Link to={`/listing/${l.listing_id}`} className="block h-24 w-full overflow-hidden rounded-xl border-2 border-edge bg-bg-2 sm:w-32">
              {l.images?.[0] && <img src={l.images[0].storage_key_or_url} alt="" className="h-full w-full object-cover" />}
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <ModeBadge mode={l.listing_mode} />
                <span className={`rounded-full border-2 border-edge px-2.5 py-0.5 text-xs font-bold ${l.status === 'active' ? 'bg-accent text-on-accent' : l.status === 'reserved' ? 'bg-accent text-on-accent' : 'bg-bg-2'} text-on-accent`}>
                  {t.statuses[l.status]}
                </span>
                <span className="text-xs text-muted">{ago(l.created_at)}</span>
              </div>
              <Link to={`/listing/${l.listing_id}`} className="mt-1.5 block truncate font-display text-lg font-bold hover:text-sage" dir="auto">
                {l.title}
              </Link>
              <ListingPrice l={l} className="text-lg" />
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <label className="sr-only" htmlFor={`st-${l.listing_id}`}>
                {t.listing.status}
              </label>
              <select id={`st-${l.listing_id}`} className="field !w-auto !py-2 text-sm" value={l.status} onChange={(e) => setStatus(l, e.target.value as ListingStatus)}>
                {(['active', 'reserved', 'completed'] as ListingStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {t.statuses[s]}
                  </option>
                ))}
              </select>
              {isLaptop(l) && (
                <LinkButton to={`/lab/damage?listing=${l.listing_id}`} size="sm" variant="purple" iconStart="sparkle">
                  {t.dashboard.runAi}
                </LinkButton>
              )}
              <button onClick={() => setRemoving(l)} className="grid h-9 w-9 place-items-center rounded-xl border-2 border-edge hover:bg-clay" aria-label={`${t.common.remove}: ${l.title}`}>
                <Icon name="trash" size={16} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Modal open={!!removing} onClose={() => setRemoving(null)} title={t.listing.remove}>
        <p>{t.listing.confirmRemove}</p>
        <p className="mt-2 font-display font-bold" dir="auto">
          {removing?.title}
        </p>
        <div className="mt-6 flex gap-3">
          <Button
            variant="coral"
            iconStart="trash"
            onClick={async () => {
              if (removing) await listingsApi.remove(removing.listing_id);
              setRemoving(null);
              toast(t.listing.removed, 'coral');
            }}
          >
            {t.common.remove}
          </Button>
          <Button variant="ghost" onClick={() => setRemoving(null)}>
            {t.common.cancel}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function MySwaps() {
  const { t, ago } = useI18n();
  const { dataVersion } = useApp();
  void dataVersion;
  const mine = exchangeApi.mine();
  return mine.length === 0 ? (
    <div className="rounded-[2rem] border-[3px] border-dashed border-line p-10 text-center">
      <p className="font-display text-2xl font-bold">{t.exchange.mineEmpty}</p>
      <LinkButton to="/exchange" variant="coral" className="mt-5" icon="arrow">
        {t.home.exchangeCta}
      </LinkButton>
    </div>
  ) : (
    <ul className="space-y-4">
      {mine.map((r) => (
        <li key={r.exchange_request_id}>
          <RequestCard r={r} ago={ago(r.created_at)} />
        </li>
      ))}
    </ul>
  );
}

function Messages() {
  const { t, f, ago } = useI18n();
  const { dataVersion } = useApp();
  void dataVersion;
  const msgs = contactApi.list();
  const { data } = useAsync(() => Promise.all(msgs.map((m) => listingsApi.get(m.listing_id).catch(() => null))), [msgs.length]);
  return (
    <div>
      <p className="mb-5 flex items-center gap-2 rounded-2xl bg-accent-soft p-3 text-sm font-semibold">
        <Icon name="info" size={16} /> {t.dashboard.messagesNote}
      </p>
      {msgs.length === 0 ? (
        <p className="rounded-[2rem] border-[3px] border-dashed border-line p-10 text-center font-display text-2xl font-bold">{t.dashboard.messagesEmpty}</p>
      ) : (
        <ul className="space-y-3">
          {msgs.map((m, i) => (
            <li key={m.id} className="rounded-[1.6rem] border-[2.5px] border-edge bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to={`/listing/${m.listing_id}`} className="font-display font-bold hover:text-sage" dir="auto">
                  {f(t.dashboard.about, { title: data?.[i]?.title ?? m.listing_id })}
                </Link>
                <span className="text-sm text-muted">{ago(m.created_at)}</span>
              </div>
              <p className="mt-2 rounded-2xl rounded-ss-none bg-accent-soft p-3" dir="auto">
                {m.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Settings() {
  const { t, lang, setLang } = useI18n();
  const { apiBase, setConnectionOpen, toast, theme, toggleTheme } = useApp();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="rounded-[1.8rem] bg-surface p-6 card">
        <h2 className="font-display text-2xl font-extrabold">{t.dashboard.language}</h2>
        <div className="mt-4 flex gap-2" role="radiogroup">
          {(['en', 'ar'] as const).map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={lang === l}
              onClick={() => setLang(l)}
              lang={l}
              className={`flex-1 rounded-2xl border-2 border-edge py-3 font-display text-lg font-bold ${lang === l ? 'bg-forest text-accent' : 'hover:bg-bg-2'}`}
            >
              {l === 'en' ? 'English' : 'العربية'}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-[1.8rem] bg-surface p-6 card">
        <h2 className="font-display text-2xl font-extrabold">{t.dashboard.theme}</h2>
        <div className="mt-4 flex gap-2" role="radiogroup">
          {(['light', 'dark'] as const).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={theme === m}
              onClick={() => theme !== m && toggleTheme()}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-edge py-3 font-display text-lg font-bold ${theme === m ? 'bg-ink text-bg' : 'hover:bg-bg-2'}`}
            >
              <Icon name={m === 'dark' ? 'moon' : 'sun'} size={18} /> {m === 'dark' ? t.dashboard.dark : t.dashboard.light}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-[1.8rem] bg-surface p-6 card">
        <h2 className="font-display text-2xl font-extrabold">{t.dashboard.connection}</h2>
        <p className="mt-2 font-mono text-sm text-muted" dir="ltr">
          {apiBase ?? t.status.preview}
        </p>
        <Button className="mt-4" variant="cobalt" iconStart="link" onClick={() => setConnectionOpen(true)}>
          {t.status.open}
        </Button>
      </div>
      <div className="rounded-[1.8rem] border-[2.5px] border-dashed border-edge p-6 md:col-span-2">
        <p className="flex items-start gap-2 text-ink-2">
          <Icon name="info" size={18} className="mt-0.5" /> {t.dashboard.authNote}
        </p>
        <Button className="mt-4" variant="ghost" iconStart="refresh" onClick={() => setConfirm(true)}>
          {t.dashboard.reset}
        </Button>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={t.dashboard.reset}>
        <p>{t.dashboard.resetConfirm}</p>
        <div className="mt-6 flex gap-3">
          <Button
            variant="coral"
            onClick={() => {
              preview.reset();
              setConfirm(false);
              toast(t.connection.resetDone, 'lime');
            }}
          >
            {t.dashboard.reset}
          </Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            {t.common.cancel}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
