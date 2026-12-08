import { http, isPreviewMode, ServiceUnavailableError } from './http';
import { preview } from './preview';
import type {
  ComparisonResult,
  CreateListingPayload,
  DamageAnalysis,
  ExchangeMatch,
  ExchangeRequest,
  Listing,
  ListingImage,
  ListingQuery,
  Paginated,
  PriceEstimate,
  PriceFeatures,
  Purpose,
  RecommendationResult,
  SemanticHit,
} from './types';

/** Capability ids used for status messages. */
export type Capability =
  | 'marketplace'
  | 'damage'
  | 'price'
  | 'suitability'
  | 'comparison'
  | 'semantic'
  | 'matching';

function requireService(cap: Capability) {
  if (isPreviewMode()) throw new ServiceUnavailableError(cap, 'not_connected');
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

/** Normalise list responses: spec says "items[], total/count, pagination". */
function normalizePage<T>(raw: unknown, q: { page?: number; page_size?: number }): Paginated<T> {
  const r = raw as Record<string, unknown>;
  const items = (Array.isArray(raw) ? raw : (r.items as T[]) ?? []) as T[];
  return {
    items,
    total: (r?.total as number) ?? (r?.count as number) ?? items.length,
    page: (r?.page as number) ?? q.page ?? 1,
    page_size: (r?.page_size as number) ?? q.page_size ?? items.length,
  };
}

/* ── Marketplace (works in preview) ───────────────────────── */
export const listingsApi = {
  async list(q: ListingQuery = {}): Promise<Paginated<Listing>> {
    if (isPreviewMode()) return preview.list(q);
    const raw = await http<unknown>('marketplace', 'GET', '/api/listings', { query: q as Record<string, string | number | undefined> });
    return normalizePage<Listing>(raw, q);
  },
  async get(id: string): Promise<Listing> {
    if (isPreviewMode()) return preview.get(id);
    return http<Listing>('marketplace', 'GET', `/api/listings/${encodeURIComponent(id)}`);
  },
  async create(p: CreateListingPayload): Promise<Listing> {
    if (isPreviewMode()) return preview.create(p);
    const res = await http<{ listing_id: string; status: string; created_at: string }>('marketplace', 'POST', '/api/listings', { body: p });
    return listingsApi.get(res.listing_id);
  },
  async update(id: string, patch: Partial<Listing>): Promise<Listing> {
    if (isPreviewMode()) return preview.update(id, patch);
    return http<Listing>('marketplace', 'PATCH', `/api/listings/${encodeURIComponent(id)}`, { body: patch });
  },
  async remove(id: string): Promise<void> {
    if (isPreviewMode()) return preview.remove(id);
    await http<void>('marketplace', 'DELETE', `/api/listings/${encodeURIComponent(id)}`);
  },
  async uploadImage(listingId: string, file: File, dataUrl: string, displayOrder: number): Promise<ListingImage> {
    if (isPreviewMode()) return preview.addImage(listingId, dataUrl);
    const form = new FormData();
    form.append('image', file);
    form.append('display_order', String(displayOrder));
    const res = await http<{ image_id: string; storage_key_or_url?: string; image_reference?: string }>(
      'marketplace',
      'POST',
      `/api/listings/${encodeURIComponent(listingId)}/images`,
      { form },
    );
    return {
      image_id: res.image_id,
      listing_id: listingId,
      storage_key_or_url: res.storage_key_or_url ?? res.image_reference ?? dataUrl,
      display_order: displayOrder,
      uploaded_at: new Date().toISOString(),
    };
  },
};

/* ── Semantic search (Sentence Transformer) ───────────────── */
export const searchApi = {
  async semantic(q: string, query: ListingQuery, signal?: AbortSignal): Promise<{ hits: SemanticHit[]; total: number }> {
    requireService('semantic');
    const raw = await http<unknown>('semantic', 'GET', '/api/search/semantic', {
      query: { q, ...(query as Record<string, string | number | undefined>), query: undefined },
      signal,
    });
    const page = normalizePage<unknown>(raw, query);
    const hits = page.items.map((it) => {
      const o = it as Record<string, unknown>;
      return o.listing ? (o as unknown as SemanticHit) : { listing: o as unknown as Listing, relevance_score: (o.relevance_score as number) ?? null };
    });
    return { hits, total: page.total };
  },
};

/* ── AI capabilities — never simulated ────────────────────── */
const TERMINAL = new Set(['completed', 'failed', 'inconclusive']);

export const aiApi = {
  async requestDamageAnalysis(listingId: string, imageIds: string[]): Promise<DamageAnalysis> {
    requireService('damage');
    if (imageIds.length < 1 || imageIds.length > 5) throw new Error('Select between 1 and 5 images.');
    return http<DamageAnalysis>('damage', 'POST', `/api/listings/${encodeURIComponent(listingId)}/damage-analysis`, {
      body: { image_ids: imageIds },
    });
  },
  async getDamageAnalysis(analysisId: string, signal?: AbortSignal): Promise<DamageAnalysis> {
    requireService('damage');
    return http<DamageAnalysis>('damage', 'GET', `/api/damage-analyses/${encodeURIComponent(analysisId)}`, { signal });
  },
  /** Supports both synchronous findings and async job/status endpoints (spec 3.1, To Confirm). */
  async runDamageAnalysis(listingId: string, imageIds: string[], signal?: AbortSignal): Promise<DamageAnalysis> {
    let a = await aiApi.requestDamageAnalysis(listingId, imageIds);
    const started = Date.now();
    while (!TERMINAL.has(a.status) && Date.now() - started < 90_000) {
      await sleep(1500, signal);
      a = await aiApi.getDamageAnalysis(a.analysis_id, signal);
    }
    return a;
  },

  async requestPriceEstimate(listingId: string, features?: PriceFeatures): Promise<PriceEstimate> {
    requireService('price');
    return http<PriceEstimate>('price', 'POST', `/api/listings/${encodeURIComponent(listingId)}/price-estimates`, {
      body: features ?? {},
    });
  },
  async getPriceEstimate(estimateId: string, signal?: AbortSignal): Promise<PriceEstimate> {
    requireService('price');
    return http<PriceEstimate>('price', 'GET', `/api/price-estimates/${encodeURIComponent(estimateId)}`, { signal });
  },
  async runPriceEstimate(listingId: string, features?: PriceFeatures, signal?: AbortSignal): Promise<PriceEstimate> {
    const first = await aiApi.requestPriceEstimate(listingId, features);
    let e = first;
    const started = Date.now();
    while (!TERMINAL.has(e.status) && Date.now() - started < 60_000) {
      await sleep(1200, signal);
      e = await aiApi.getPriceEstimate(first.estimate_id, signal);
    }
    // The explanation (SHAP contributions) is served by GET /api/price-estimates/{id}.
    if (e.status === 'completed' && e.explanation === undefined) {
      e = await aiApi.getPriceEstimate(first.estimate_id, signal);
    }
    return e;
  },

  async recommend(purpose: Purpose, constraints: { max_price?: number | null }): Promise<RecommendationResult> {
    requireService('suitability');
    return http<RecommendationResult>('suitability', 'POST', '/api/laptop-recommendations', {
      body: { purpose, ...constraints },
    });
  },

  async compare(a: string, b: string, purpose: Purpose): Promise<ComparisonResult> {
    requireService('comparison');
    return http<ComparisonResult>('comparison', 'POST', '/api/laptop-comparisons', {
      body: { listing_id_a: a, listing_id_b: b, purpose },
    });
  },
};

/* ── Exchange ─────────────────────────────────────────────── */
type NewExchange = Pick<ExchangeRequest, 'offered_item_description' | 'needed_item_description' | 'category_id' | 'condition'>;

/**
 * NOTE (To Confirm): the endpoint catalogue has no "list my exchange requests" route,
 * so requests created from this browser are also remembered locally.
 */
const LS_MY_XR = 'ec.myExchangeRequests';
const rememberLocal = (r: ExchangeRequest) => {
  const list = JSON.parse(localStorage.getItem(LS_MY_XR) ?? '[]') as ExchangeRequest[];
  localStorage.setItem(LS_MY_XR, JSON.stringify([r, ...list]));
};

export const exchangeApi = {
  async create(p: NewExchange): Promise<ExchangeRequest> {
    if (isPreviewMode()) return preview.exchange.create(p);
    const res = await http<{ exchange_request_id: string; status: ExchangeRequest['status'] }>('marketplace', 'POST', '/api/exchange-requests', {
      body: p,
    });
    const r: ExchangeRequest = {
      ...p,
      exchange_request_id: res.exchange_request_id,
      status: res.status,
      student_id: 'me',
      created_at: new Date().toISOString(),
    };
    rememberLocal(r);
    window.dispatchEvent(new Event('ec:data-changed'));
    return r;
  },
  mine(): ExchangeRequest[] {
    if (isPreviewMode()) return preview.exchange.mine();
    return JSON.parse(localStorage.getItem(LS_MY_XR) ?? '[]') as ExchangeRequest[];
  },
  close(id: string) {
    if (isPreviewMode()) return preview.exchange.close(id);
    const list = exchangeApi.mine().map((r) => (r.exchange_request_id === id ? { ...r, status: 'closed' as const } : r));
    localStorage.setItem(LS_MY_XR, JSON.stringify(list));
    window.dispatchEvent(new Event('ec:data-changed'));
  },
  async matches(requestId?: string): Promise<ExchangeMatch[]> {
    requireService('matching');
    const raw = await http<unknown>('matching', 'GET', '/api/exchange-matches', { query: { request_id: requestId } });
    return normalizePage<ExchangeMatch>(raw, {}).items;
  },
  async contact(matchId: string): Promise<unknown> {
    requireService('matching');
    return http('matching', 'POST', `/api/exchange-matches/${encodeURIComponent(matchId)}/contact`, { body: {} });
  },
};

/* ── Seller contact (mechanism To Confirm: in-app / email / phone) ── */
export const contactApi = {
  /** No contact endpoint for listings exists in the catalogue yet; interest is kept locally. */
  saveInterest(listingId: string, message: string) {
    preview.contact.add(listingId, message);
  },
  list() {
    return preview.contact.list();
  },
};
