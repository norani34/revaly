import type {
  CreateListingPayload,
  ExchangeRequest,
  Listing,
  ListingImage,
  ListingQuery,
  Paginated,
} from './types';
import { SEED_LISTINGS, SEED_MY_EXCHANGE_REQUESTS, ME } from '../data/seed';
import { CATEGORIES } from '../data/categories';
import { ApiError } from './http';

/**
 * PREVIEW ADAPTER — browser-only marketplace store used when no API is connected.
 * It covers marketplace records only (listings, images, exchange requests).
 * It never produces AI output.
 */

const LS = 'ec.preview.v1';

interface Store {
  created: Listing[];
  patches: Record<string, Partial<Listing>>;
  removed: string[];
  exchange: ExchangeRequest[];
  contactRequests: { id: string; listing_id: string; message: string; created_at: string }[];
}

function load(): Store {
  try {
    const raw = localStorage.getItem(LS);
    if (raw) return JSON.parse(raw) as Store;
  } catch {
    /* ignore corrupt state */
  }
  return { created: [], patches: {}, removed: [], exchange: [...SEED_MY_EXCHANGE_REQUESTS], contactRequests: [] };
}

function save(s: Store) {
  try {
    localStorage.setItem(LS, JSON.stringify(s));
  } catch {
    throw new ApiError(413, 'PREVIEW_STORAGE_FULL', 'Browser storage for preview mode is full. Remove a listing or use smaller photos.');
  }
  window.dispatchEvent(new Event('ec:data-changed'));
}

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

function all(): Listing[] {
  const s = load();
  return [...s.created, ...SEED_LISTINGS]
    .filter((l) => !s.removed.includes(l.listing_id))
    .map((l) => (s.patches[l.listing_id] ? { ...l, ...s.patches[l.listing_id] } : l));
}

/* ── Arabic-aware keyword matching (fallback when semantic search is offline) ── */
export function normalizeText(input: string) {
  return input
    .toLowerCase()
    .replace(/[ً-ْٰ]/g, '') // tashkeel
    .replace(/ـ/g, '') // tatweel
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP = new Set([
  'a', 'an', 'the', 'for', 'and', 'or', 'with', 'of', 'to', 'in', 'on', 'my', 'i', 'need', 'want', 'looking', 'under', 'below', 'cheap',
  'في', 'من', 'علي', 'الي', 'عن', 'مع', 'و', 'او', 'انا', 'عايز', 'محتاج', 'ابغي', 'اريد', 'حاجه', 'ل',
]);

const CATEGORY_AR: Record<string, string> = {
  cat_laptops: 'لابتوب لابتوبات كمبيوتر حاسب',
  cat_books: 'كتب كتاب مراجع',
  cat_calculators: 'اله حاسبه الات حاسبه',
  cat_lab: 'معمل ادوات معمل مختبر',
  cat_engineering: 'هندسه ادوات هندسيه',
  cat_supplies: 'ادوات مكتبيه مستلزمات دراسه',
  cat_accessories: 'اكسسوارات ملحقات',
};

function haystack(l: Listing) {
  const cat = CATEGORIES.find((c) => c.category_id === l.category_id);
  const spec = l.laptop_spec;
  return normalizeText(
    [
      l.title,
      l.description,
      l.item_type,
      cat?.name ?? '',
      CATEGORY_AR[l.category_id] ?? '',
      spec ? [spec.cpu, spec.gpu, spec.storage_type, spec.ram_gb ? `${spec.ram_gb}gb ${spec.ram_gb} gb ram` : ''].join(' ') : '',
    ].join(' '),
  );
}

export function keywordScore(l: Listing, query: string) {
  const tokens = normalizeText(query)
    .split(' ')
    .filter((t) => t.length > 1 && !STOP.has(t));
  if (tokens.length === 0) return 1;
  const h = haystack(l);
  let hits = 0;
  for (const t of tokens) {
    // light Arabic prefix/suffix tolerance: ال... / ...ات
    const stem = t.replace(/^ال/, '').replace(/(ات|ين|ون)$/, '');
    if (h.includes(t) || (stem.length > 2 && h.includes(stem))) hits++;
  }
  return hits / tokens.length;
}

export const preview = {
  list(q: ListingQuery): Paginated<Listing> {
    let items = all().filter((l) => l.status !== 'removed');
    if (q.seller_id) items = items.filter((l) => l.seller_id === q.seller_id);
    else items = items.filter((l) => l.status === 'active' || l.status === 'reserved');
    if (q.category_id) items = items.filter((l) => l.category_id === q.category_id);
    if (q.listing_mode) items = items.filter((l) => l.listing_mode === q.listing_mode);
    if (q.condition) items = items.filter((l) => l.condition === q.condition);
    if (q.min_price != null) items = items.filter((l) => l.price_amount != null && l.price_amount >= q.min_price!);
    if (q.max_price != null) items = items.filter((l) => l.price_amount == null || l.price_amount <= q.max_price!);

    let scored = items.map((l) => ({ l, s: q.query ? keywordScore(l, q.query) : 1 }));
    if (q.query) scored = scored.filter((x) => x.s >= 0.5).sort((a, b) => b.s - a.s);

    const sort = q.sort ?? 'newest';
    if (!q.query || sort !== 'newest') {
      scored.sort((a, b) => {
        if (sort === 'price_asc') return (a.l.price_amount ?? 0) - (b.l.price_amount ?? 0);
        if (sort === 'price_desc') return (b.l.price_amount ?? 0) - (a.l.price_amount ?? 0);
        return +new Date(b.l.created_at) - +new Date(a.l.created_at);
      });
    }
    const page = q.page ?? 1;
    const size = q.page_size ?? 24;
    return {
      items: scored.slice((page - 1) * size, page * size).map((x) => x.l),
      total: scored.length,
      page,
      page_size: size,
    };
  },

  get(id: string): Listing {
    const l = all().find((x) => x.listing_id === id);
    if (!l) throw new ApiError(404, 'NOT_FOUND', 'Listing not found');
    return l;
  },

  create(p: CreateListingPayload): Listing {
    const s = load();
    const id = uid('lst');
    const now = new Date().toISOString();
    const listing: Listing = {
      listing_id: id,
      seller_id: ME.student_id,
      category_id: p.category_id,
      title: p.title,
      description: p.description,
      item_type: p.item_type,
      listing_mode: p.listing_mode,
      price_amount: p.price_amount,
      currency: p.currency,
      condition: p.condition,
      status: 'active',
      created_at: now,
      updated_at: now,
      images: [],
      laptop_spec: p.laptop_spec ? { listing_id: id, ...p.laptop_spec } : null,
      seller: { student_id: ME.student_id, display_name: ME.display_name },
    };
    s.created.unshift(listing);
    save(s);
    return listing;
  },

  update(id: string, patch: Partial<Listing>): Listing {
    const s = load();
    const created = s.created.find((l) => l.listing_id === id);
    if (created) Object.assign(created, patch, { updated_at: new Date().toISOString() });
    else s.patches[id] = { ...(s.patches[id] ?? {}), ...patch, updated_at: new Date().toISOString() };
    save(s);
    return preview.get(id);
  },

  remove(id: string) {
    const s = load();
    s.created = s.created.filter((l) => l.listing_id !== id);
    if (!s.removed.includes(id)) s.removed.push(id);
    save(s);
  },

  addImage(listingId: string, dataUrl: string): ListingImage {
    const s = load();
    const l = s.created.find((x) => x.listing_id === listingId);
    const img: ListingImage = {
      image_id: uid('img'),
      listing_id: listingId,
      storage_key_or_url: dataUrl,
      display_order: l?.images?.length ?? 0,
      uploaded_at: new Date().toISOString(),
    };
    if (l) {
      l.images = [...(l.images ?? []), img];
    } else {
      const base = preview.get(listingId);
      s.patches[listingId] = { ...(s.patches[listingId] ?? {}), images: [...(base.images ?? []), img] };
    }
    save(s);
    return img;
  },

  exchange: {
    mine(): ExchangeRequest[] {
      return load().exchange;
    },
    create(p: Omit<ExchangeRequest, 'exchange_request_id' | 'student_id' | 'status' | 'created_at'>): ExchangeRequest {
      const s = load();
      const r: ExchangeRequest = {
        ...p,
        exchange_request_id: uid('xr'),
        student_id: ME.student_id,
        status: 'active',
        created_at: new Date().toISOString(),
      };
      s.exchange.unshift(r);
      save(s);
      return r;
    },
    close(id: string) {
      const s = load();
      const r = s.exchange.find((x) => x.exchange_request_id === id);
      if (r) r.status = 'closed';
      save(s);
    },
  },

  contact: {
    list() {
      return load().contactRequests;
    },
    add(listing_id: string, message: string) {
      const s = load();
      s.contactRequests.unshift({ id: uid('msg'), listing_id, message, created_at: new Date().toISOString() });
      save(s);
    },
  },

  reset() {
    localStorage.removeItem(LS);
    window.dispatchEvent(new Event('ec:data-changed'));
  },
};
