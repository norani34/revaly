import { Link } from 'react-router-dom';
import type { Listing } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { useApp } from '../../state/AppState';
import { CATEGORY_ART, LAPTOP_CATEGORY } from '../../data/categories';
import { ModeBadge } from '../ui/Bits';
import { Icon } from '../ui/Icon';

export function isLaptop(l: Listing) {
  return l.category_id === LAPTOP_CATEGORY && !!l.laptop_spec;
}

export function specLine(l: Listing) {
  const s = l.laptop_spec;
  if (!s) return null;
  const parts = [
    s.ram_gb ? `${s.ram_gb}GB RAM` : null,
    s.storage_gb ? `${s.storage_gb >= 1000 ? `${Math.round(s.storage_gb / 1024)}TB` : `${s.storage_gb}GB`} ${s.storage_type ?? ''}`.trim() : null,
    s.cpu ? s.cpu.replace(/^(Intel|AMD|Apple)\s+/i, '').replace(/Core\s+/i, '') : null,
  ].filter(Boolean);
  return parts.join(' · ');
}

export function ListingPrice({ l, className = '' }: { l: Listing; className?: string }) {
  const { t, price } = useI18n();
  if (l.listing_mode === 'donation') return <span className={`font-display font-extrabold text-sage-ink ${className}`}>{t.common.free}</span>;
  if (l.listing_mode === 'exchange') return <span className={`font-display font-extrabold text-sage-ink ${className}`}>{t.common.swap}</span>;
  return <span className={`font-display font-extrabold tracking-tight ${className}`}>{price(l.price_amount, l.currency)}</span>;
}

/** Heart toggle — used on cards and the listing page. */
export function SaveButton({ l, className = '', withLabel = false }: { l: Listing; className?: string; withLabel?: boolean }) {
  const { t } = useI18n();
  const { saved, toggleSaved, toast } = useApp();
  const on = saved.includes(l.listing_id);
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        const now = toggleSaved(l.listing_id);
        toast(now ? t.common.savedToast : t.common.unsavedToast, now ? 'lime' : 'ink');
      }}
      aria-pressed={on}
      aria-label={`${on ? t.common.savedItem : t.common.save}: ${l.title}`}
      title={on ? t.common.savedItem : t.common.save}
      className={`grid place-items-center rounded-full transition-all active:scale-90 ${
        on ? 'bg-accent text-on-accent' : 'bg-surface/95 text-ink hover:bg-accent hover:text-on-accent'
      } ${withLabel ? 'h-auto' : ''} ${className}`}
    >
      <span className="flex items-center gap-2">
        <Icon name="heart" size={17} filled={on} />
        {withLabel && <span className="font-display font-bold">{on ? t.common.savedItem : t.common.save}</span>}
      </span>
    </button>
  );
}

export function ProductCard({ l, priority = false }: { l: Listing; priority?: boolean }) {
  const { t, ago } = useI18n();
  const { compare, toggleCompare } = useApp();
  const img = l.images?.[0]?.storage_key_or_url;
  const art = CATEGORY_ART[l.category_id];
  const laptop = isLaptop(l);
  const inCompare = compare.includes(l.listing_id);
  const spec = specLine(l);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.4rem] bg-surface card lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-bg-2">
        {img ? (
          <img
            src={img}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-snap)] group-hover:scale-[1.05]"
          />
        ) : (
          <div className="label-mono grid h-full place-items-center bg-dots text-muted">{t.listing.noPhoto}</div>
        )}
        <div className="absolute start-3 top-3">
          <ModeBadge mode={l.listing_mode} />
        </div>
        {l.status === 'reserved' && <div className="label-mono absolute inset-x-0 bottom-0 bg-forest/90 py-1.5 text-center text-accent">{t.statuses.reserved}</div>}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="flex items-center gap-1.5 text-[0.78rem] font-semibold text-muted">
          {art && <Icon name={art.icon} size={14} />}
          {t.categoriesShort[l.category_id] ?? l.item_type}
        </p>
        <h3 className="clamp-2 min-h-[2.6em] font-display text-[1.08rem] font-bold leading-snug" dir="auto">
          <Link to={`/listing/${l.listing_id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {l.title}
          </Link>
        </h3>
        <p className="min-h-[1.1em] truncate font-mono text-[0.7rem] text-muted" dir="ltr" style={{ textAlign: 'start' }}>
          {spec ?? ''}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-line pt-3">
          <ListingPrice l={l} className="text-xl" />
          <span className="text-end text-xs text-muted">
            {t.conditions[l.condition]} · {ago(l.created_at)}
          </span>
        </div>
      </div>

      <div className="absolute end-3 top-3 z-10 flex gap-2">
        {laptop && (
          <button
            onClick={() => toggleCompare(l.listing_id)}
            aria-pressed={inCompare}
            aria-label={`${inCompare ? t.common.inCompare : t.common.addToCompare}: ${l.title}`}
            title={inCompare ? t.common.inCompare : t.common.addToCompare}
            className={`grid h-9 w-9 place-items-center rounded-full shadow-sm transition-colors ${
              inCompare ? 'bg-forest text-accent' : 'bg-surface/95 text-ink hover:bg-forest hover:text-accent'
            }`}
          >
            <Icon name={inCompare ? 'check' : 'compare'} size={16} />
          </button>
        )}
        <SaveButton l={l} className="h-9 w-9 shadow-sm" />
      </div>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[1.4rem] border border-line">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-5 w-5/6 rounded" />
        <div className="skeleton h-5 w-2/5 rounded" />
      </div>
    </div>
  );
}
