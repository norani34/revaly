import type { ReactNode } from 'react';
import { listingsApi } from '../../api/services';
import type { Listing } from '../../api/types';
import { LAPTOP_CATEGORY } from '../../data/categories';
import { ME } from '../../data/seed';
import { useI18n } from '../../i18n/I18nProvider';
import { useAsync } from '../../state/AppState';

/** Dark "laboratory" environment shared by every AI page. */
export function LabShell({ children }: { children: ReactNode }) {
  return (
    <div className="on-dark relative -mt-[76px] min-h-screen overflow-hidden bg-night pb-28 pt-[96px] text-night-ink">
      <div className="pointer-events-none absolute inset-0 bg-graph-dark" aria-hidden />
      <div
        className="pointer-events-none absolute -top-56 end-[-10%] h-[42rem] w-[42rem] rounded-full opacity-50 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(110,125,72,.55), transparent 65%)' }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 start-[-10%] h-[30rem] w-[30rem] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(215,242,92,.35), transparent 65%)' }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-8">{children}</div>
    </div>
  );
}

/** Laptop listings available to lab tools: the student's own first, then the market. */
export function useLaptopListings() {
  return useAsync(async () => {
    const [mine, market] = await Promise.all([
      listingsApi.list({ seller_id: ME.student_id, category_id: LAPTOP_CATEGORY, page_size: 100 }),
      listingsApi.list({ category_id: LAPTOP_CATEGORY, page_size: 100 }),
    ]);
    const seen = new Set<string>();
    const all: Listing[] = [];
    for (const l of [...mine.items, ...market.items]) {
      if (!l.laptop_spec || seen.has(l.listing_id) || l.status === 'removed') continue;
      seen.add(l.listing_id);
      all.push(l);
    }
    return { mine: all.filter((l) => l.seller_id === ME.student_id), others: all.filter((l) => l.seller_id !== ME.student_id), all };
  }, []);
}

export function LaptopSelect({
  id,
  value,
  onChange,
  data,
  label,
  placeholder,
  labelClass = 'text-accent',
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  data: { mine: Listing[]; others: Listing[] } | null;
  label: string;
  placeholder?: string;
  labelClass?: string;
}) {
  const { t } = useI18n();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className={`label-mono ${labelClass}`}>
        {label}
      </label>
      <select id={id} className="field min-w-0 truncate" value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {data?.mine.length ? (
          <optgroup label={t.nav.dashboard}>
            {data.mine.map((l) => (
              <option key={l.listing_id} value={l.listing_id}>
                {l.title}
              </option>
            ))}
          </optgroup>
        ) : null}
        {data?.others.length ? (
          <optgroup label={t.nav.market}>
            {data.others.map((l) => (
              <option key={l.listing_id} value={l.listing_id}>
                {l.title}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
    </div>
  );
}
