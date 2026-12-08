import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { contactApi, listingsApi } from '../api/services';
import type { Listing, ListingStatus } from '../api/types';
import { isLaptop, ListingPrice, ProductCard, SaveButton } from '../components/market/ProductCard';
import { ShareButton } from '../components/market/Share';
import { EmptyState, Field, ModeBadge, Modal } from '../components/ui/Bits';
import { Button, LinkButton } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { EASE, Reveal } from '../components/ui/Motion';
import { ScanCorners } from '../components/art/Doodles';
import { CATEGORY_ART } from '../data/categories';
import { ME } from '../data/seed';
import { useI18n } from '../i18n/I18nProvider';
import { useApp, useAsync } from '../state/AppState';
import { aiSession } from '../state/aiSession';

export default function ListingDetail() {
  const { id = '' } = useParams();
  const { t } = useI18n();
  const { data: l, loading, error } = useAsync(() => listingsApi.get(id), [id]);

  if (loading && !l)
    return (
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-16 md:px-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="skeleton aspect-[4/3] rounded-[2rem]" />
        <div className="space-y-4">
          <div className="skeleton h-8 w-1/3 rounded" />
          <div className="skeleton h-16 w-full rounded" />
          <div className="skeleton h-40 w-full rounded" />
        </div>
      </div>
    );
  if (error || !l)
    return (
      <EmptyState
        title={t.listing.notFound}
        body=""
        tone="coral"
        action={
          <LinkButton to="/market" variant="ink" icon="arrow">
            {t.listing.back}
          </LinkButton>
        }
      />
    );
  return <Detail l={l} />;
}

function Detail({ l }: { l: Listing }) {
  const { t, f, ago, num } = useI18n();
  const { compare, toggleCompare, toast, addRecent } = useApp();
  const nav = useNavigate();
  const [idx, setIdx] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const images = l.images ?? [];
  const art = CATEGORY_ART[l.category_id];
  const laptop = isLaptop(l);
  const mine = l.seller_id === ME.student_id;
  const spec = l.laptop_spec;
  const damage = aiSession.getDamage(l.listing_id);
  const sellerName = l.seller?.display_name ?? '—';

  useEffect(() => addRecent(l.listing_id), [l.listing_id, addRecent]);
  const { data: more } = useAsync(() => listingsApi.list({ category_id: l.category_id, page_size: 5 }), [l.category_id]);

  const setStatus = async (status: ListingStatus) => {
    await listingsApi.update(l.listing_id, { status });
    toast(t.listing.updated, 'lime');
  };

  return (
    <div className="pb-24">
      <div className="mx-auto max-w-[1400px] px-5 pt-6 md:px-8">
        <Link to="/market" className="label-mono inline-flex items-center gap-2 text-muted hover:text-ink">
          <Icon name="arrow" size={14} className="rotate-180" /> {t.listing.back}
        </Link>
      </div>

      <div className="mx-auto mt-6 grid max-w-[1400px] gap-10 px-5 md:px-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-[2rem] bg-bg-2 card">
            <div className="relative aspect-[4/3]">
              <AnimatePresence mode="popLayout" initial={false}>
                {images[idx] ? (
                  <motion.img
                    key={images[idx].image_id}
                    src={images[idx].storage_key_or_url}
                    alt={f(t.listing.photos, { n: idx + 1, total: images.length })}
                    className="absolute inset-0 h-full w-full object-cover"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: EASE }}
                  />
                ) : (
                  <div className="grid h-full place-items-center bg-dots label-mono">{t.listing.noPhoto}</div>
                )}
              </AnimatePresence>
            </div>
            <div className="absolute start-4 top-4 flex gap-2">
              <ModeBadge mode={l.listing_mode} />
              {l.status !== 'active' && <span className="rounded-full border-2 border-edge bg-ink px-2.5 py-1 label-mono !text-[0.68rem] text-accent">{t.statuses[l.status]}</span>}
            </div>
            {images.length > 1 && (
              <span className="absolute bottom-4 end-4 rounded-full border-2 border-edge bg-surface px-3 py-1 font-mono text-xs">
                {idx + 1} / {images.length}
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {images.map((im, i) => (
                <button
                  key={im.image_id}
                  onClick={() => setIdx(i)}
                  aria-label={f(t.listing.photos, { n: i + 1, total: images.length })}
                  aria-current={i === idx}
                  className={`h-20 w-24 overflow-hidden rounded-xl border-[2.5px] transition-transform ${
                    i === idx ? 'border-edge -rotate-3 scale-105' : 'border-line hover:border-edge'
                  }`}
                >
                  <img src={im.storage_key_or_url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

        </div>

        {/* Info panel */}
        <aside className="lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted">
            {art && <Icon name={art.icon} size={15} />}
            {t.categories[l.category_id] ?? l.item_type} · <span dir="auto">{l.item_type}</span>
          </p>
          <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] font-extrabold leading-tight-x" dir="auto">
            {l.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <ListingPrice l={l} className="text-4xl" />
            <span className="rounded-full border-2 border-edge px-3 py-1 font-display font-semibold">{t.conditions[l.condition]}</span>
          </div>
          {l.listing_mode !== 'sale' && (
            <p className="mt-3 text-muted">{l.listing_mode === 'exchange' ? t.listing.swapNote : t.listing.freeNote}</p>
          )}

          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-bg-2 p-3">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-forest font-display text-lg font-extrabold text-accent">
              {sellerName.slice(0, 1)}
            </span>
            <div className="leading-tight">
              <p className="label-mono text-muted">{t.listing.seller}</p>
              <p className="font-display text-lg font-bold">{mine ? `${sellerName} (${t.common.you})` : sellerName}</p>
            </div>
            <span className="ms-auto text-sm text-muted">{f(t.listing.listed, { time: ago(l.created_at) })}</span>
          </div>

          {mine ? (
            <div className="mt-6 rounded-2xl border-2 border-dashed border-edge p-4">
              <p className="font-display font-bold">{t.listing.owner}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {l.status !== 'reserved' && (
                  <Button size="sm" variant="sun" onClick={() => setStatus('reserved')}>
                    {t.listing.markReserved}
                  </Button>
                )}
                {l.status !== 'active' && (
                  <Button size="sm" variant="lime" onClick={() => setStatus('active')}>
                    {t.listing.markActive}
                  </Button>
                )}
                {l.status !== 'completed' && (
                  <Button size="sm" variant="paper" onClick={() => setStatus('completed')}>
                    {t.listing.markCompleted}
                  </Button>
                )}
                <Button size="sm" variant="ghost" iconStart="trash" onClick={() => setConfirmRemove(true)}>
                  {t.listing.remove}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="ink" size="lg" iconStart="message" onClick={() => setContactOpen(true)} className="flex-1">
                {t.listing.contact}
              </Button>
              {laptop && (
                <Button variant={compare.includes(l.listing_id) ? 'cobalt' : 'paper'} size="lg" iconStart={compare.includes(l.listing_id) ? 'check' : 'compare'} onClick={() => toggleCompare(l.listing_id)} aria-pressed={compare.includes(l.listing_id)}>
                  {compare.includes(l.listing_id) ? t.common.inCompare : t.common.addToCompare}
                </Button>
              )}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            <SaveButton l={l} withLabel className="h-13 flex-1 rounded-2xl border-[1.5px] border-edge px-5" />
            <ShareButton l={l} className="flex-1" />
          </div>

          {/* AI panel */}
          <div className="on-dark relative mt-8 overflow-hidden rounded-[1.8rem] bg-night p-6 text-night-ink">
            <div className="pointer-events-none absolute inset-0 bg-graph-dark opacity-70" aria-hidden />
            <div className="relative">
              <p className="label-mono flex items-center gap-2 text-accent">
                <Icon name="sparkle" size={14} /> {t.lab.kicker}
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold">{t.listing.aiTitle}</h2>
              {laptop ? (
                <>
                  <p className="mt-1.5 text-night-muted">{t.listing.aiBody}</p>
                  <div className="mt-5 grid gap-2.5">
                    {[
                      { to: `/lab/damage?listing=${l.listing_id}`, label: t.listing.aiDamage, icon: 'scan' as const, tag: 'YOLO11s' },
                      { to: `/lab/price?listing=${l.listing_id}`, label: t.listing.aiPrice, icon: 'tag' as const, tag: 'XGBoost · SHAP' },
                      { to: `/lab/suitability`, label: t.listing.aiSuit, icon: 'cpu' as const, tag: t.lab.modules.suit.method },
                    ].map((a) => (
                      <Link
                        key={a.to}
                        to={a.to}
                        className="group flex items-center gap-3 rounded-2xl border-2 border-night-line bg-night-2 p-3 transition-colors hover:border-accent"
                      >
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-sage">
                          <Icon name={a.icon} size={18} />
                        </span>
                        <span className="flex-1">
                          <span className="block font-display font-bold">{a.label}</span>
                          <span className="block font-mono text-[0.7rem] text-accent/80">{a.tag}</span>
                        </span>
                        <Icon name="arrow" size={18} className="text-night-muted group-hover:text-accent" />
                      </Link>
                    ))}
                  </div>
                  {damage?.status === 'completed' && (
                    <p className="mt-4 text-sm text-night-muted">
                      <ScanCornersInline /> {t.damage.findings}: {f(t.damage.findingsCount, { n: damage.detections?.length ?? 0 })}
                    </p>
                  )}
                  <p className="mt-4 text-xs text-night-muted">{t.home.honesty}</p>
                </>
              ) : (
                <p className="mt-2 text-night-muted">{t.listing.notLaptop}</p>
              )}
            </div>
          </div>
        </aside>

        <div className="lg:col-start-1 lg:row-start-2">
          {/* Description + specs */}
          <Reveal className="mt-10">
            <h2 className="font-display text-2xl font-extrabold">{t.sell.description}</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line text-lg leading-relaxed text-ink-2" dir="auto">
              {l.description}
            </p>
          </Reveal>

          {spec && (
            <Reveal className="mt-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-extrabold">{t.listing.specs}</h2>
                <span className="label-mono text-muted">{t.listing.specsNote}</span>
              </div>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  [t.listing.cpu, spec.cpu, 'cpu'],
                  [t.listing.ram, spec.ram_gb != null ? f(t.common.gb, { n: spec.ram_gb }) : null, 'chip'],
                  [t.listing.gpu, spec.gpu, 'image'],
                  [t.listing.storage, spec.storage_gb != null ? `${f(t.common.gb, { n: num(spec.storage_gb) })} ${spec.storage_type ?? ''}` : null, 'tag'],
                  [t.listing.age, spec.age_months != null ? f(t.common.monthsLong, { n: spec.age_months }) : null, 'refresh'],
                  [t.listing.conditionDetails, spec.condition_details, 'info'],
                ].map(([label, value, icon]) => (
                  <div key={label as string} className="rounded-2xl border-2 border-edge bg-surface p-4">
                    <dt className="label-mono flex items-center gap-2 text-muted">
                      <Icon name={icon as 'cpu'} size={14} /> {label}
                    </dt>
                    <dd className="mt-1.5 font-mono text-[0.95rem] font-medium" dir="auto">
                      {value ?? <span className="text-muted">{t.common.notProvided}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          )}
        </div>
      </div>

      {more && more.items.filter((x) => x.listing_id !== l.listing_id).length > 0 && (
        <section className="mx-auto mt-24 max-w-[1400px] px-5 md:px-8">
          <h2 className="font-display text-[clamp(2rem,5vw,3.6rem)] font-extrabold condensed">{t.listing.more}</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 xs:grid-cols-2 lg:grid-cols-4">
            {more.items
              .filter((x) => x.listing_id !== l.listing_id)
              .slice(0, 4)
              .map((x) => (
                <ProductCard key={x.listing_id} l={x} />
              ))}
          </div>
        </section>
      )}

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} l={l} />
      <Modal open={confirmRemove} onClose={() => setConfirmRemove(false)} title={t.listing.remove}>
        <p>{t.listing.confirmRemove}</p>
        <div className="mt-6 flex gap-3">
          <Button
            variant="coral"
            iconStart="trash"
            onClick={async () => {
              await listingsApi.remove(l.listing_id);
              toast(t.listing.removed, 'coral');
              nav('/dashboard');
            }}
          >
            {t.common.remove}
          </Button>
          <Button variant="ghost" onClick={() => setConfirmRemove(false)}>
            {t.common.cancel}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ScanCornersInline() {
  return (
    <span className="relative me-1 inline-block h-4 w-4 align-[-2px]">
      <ScanCorners className="scale-50" />
    </span>
  );
}

function ContactModal({ open, onClose, l }: { open: boolean; onClose: () => void; l: Listing }) {
  const { t, f } = useI18n();
  const { toast } = useApp();
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal open={open} onClose={onClose} title={f(t.listing.contactTitle, { name: l.seller?.display_name ?? '' })}>
      <p className="text-muted">{t.listing.contactBody}</p>
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (msg.trim().length < 10) return setErr(t.listing.contactShort);
          contactApi.saveInterest(l.listing_id, msg.trim());
          toast(t.listing.contactSaved, 'lime');
          setMsg('');
          setErr(null);
          onClose();
        }}
      >
        <Field label={t.listing.contact} htmlFor="contact-msg" error={err}>
          <textarea
            id="contact-msg"
            rows={4}
            dir="auto"
            className="field resize-none"
            placeholder={t.listing.contactPh}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            aria-invalid={!!err}
            aria-describedby={err ? 'contact-msg-err' : undefined}
          />
        </Field>
        <div className="mt-5 flex gap-3">
          <Button type="submit" variant="ink" iconStart="message">
            {t.listing.contactSend}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
