/**
 * Types mirror the "Student Educational Marketplace — Detailed Design Specification"
 * (Section 2.1 Entity Catalogue + Section 3.2 Endpoint Catalogue).
 *
 * Field names are kept exactly as specified. Anything the spec marks "To Confirm"
 * is typed loosely and commented so the UI never assumes an unapproved format.
 */

export type ID = string;

/** listing_mode — exact values To Confirm (spec: sale / exchange / donation). */
export type ListingMode = 'sale' | 'exchange' | 'donation';

/** status lifecycle — To Confirm (spec examples: draft, active, reserved, completed, removed). */
export type ListingStatus = 'draft' | 'active' | 'reserved' | 'completed' | 'removed';

/** condition vocabulary — To Confirm. These are UI defaults until the team approves a list. */
export type Condition = 'new' | 'like_new' | 'good' | 'fair' | 'for_parts';

export type Purpose = 'programming' | 'studying' | 'gaming' | 'general_use';

export interface Student {
  student_id: ID;
  display_name: string;
  created_at?: string;
  account_status?: string;
}

export interface Category {
  category_id: ID;
  name: string;
  parent_category_id: ID | null;
}

export interface ListingImage {
  image_id: ID;
  listing_id: ID;
  storage_key_or_url: string;
  display_order: number;
  uploaded_at: string;
}

export interface LaptopSpecification {
  listing_id: ID;
  cpu: string | null;
  ram_gb: number | null;
  gpu: string | null;
  storage_type: string | null;
  storage_gb: number | null;
  age_months: number | null;
  condition_details: string | null;
}

export interface Listing {
  listing_id: ID;
  seller_id: ID;
  category_id: ID;
  title: string;
  description: string;
  item_type: string;
  listing_mode: ListingMode;
  price_amount: number | null;
  /** Currency is To Confirm in the spec; displayed exactly as returned. */
  currency: string | null;
  condition: Condition;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
  images?: ListingImage[];
  laptop_spec?: LaptopSpecification | null;
  /** To Confirm: whether listing responses embed the seller's public display name. */
  seller?: Pick<Student, 'student_id' | 'display_name'>;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface ListingQuery {
  query?: string;
  category_id?: ID;
  listing_mode?: ListingMode;
  condition?: Condition;
  min_price?: number;
  max_price?: number;
  page?: number;
  page_size?: number;
  /** UI-only sort; sent as-is if the API supports it (To Confirm). */
  sort?: 'newest' | 'price_asc' | 'price_desc';
  seller_id?: ID;
}

export interface CreateListingPayload {
  title: string;
  description: string;
  category_id: ID;
  item_type: string;
  listing_mode: ListingMode;
  price_amount: number | null;
  currency: string | null;
  condition: Condition;
  laptop_spec?: Omit<LaptopSpecification, 'listing_id'> | null;
}

/* ── AI: visible damage (YOLO11s) ───────────────────────────
   Output contract (spec 4.2): analysis_id, status, model_version,
   detections[] each with image_id, damage_type, location_or_bbox, confidence.
   Bounding-box format & confidence threshold are To Confirm, so the
   renderer accepts several shapes and falls back to a text location. */
export type BBox =
  | [number, number, number, number]
  | { x: number; y: number; width: number; height: number }
  | { x1: number; y1: number; x2: number; y2: number };

export interface DamageDetection {
  detection_id?: ID;
  image_id: ID;
  damage_type: string;
  location_or_bbox: BBox | string;
  confidence: number;
}

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'inconclusive';

export interface DamageAnalysis {
  analysis_id: ID;
  listing_id?: ID;
  status: AnalysisStatus;
  model_version?: string;
  detections?: DamageDetection[];
  created_at?: string;
}

/* ── AI: price (XGBoost) + explanation (SHAP / TreeExplainer) ── */
export interface PriceExplanationRow {
  explanation_id?: ID;
  feature_name: string;
  feature_value: string | number | null;
  /** Contribution in the same currency as the estimate (spec: convert from log units before display). */
  shap_contribution: number;
}

export interface PriceEstimate {
  estimate_id: ID;
  listing_id?: ID;
  model_version?: string;
  estimated_price: number | null;
  currency: string | null;
  status: AnalysisStatus;
  created_at?: string;
  /** Expected model output (SHAP base value) — only shown if returned. */
  base_value?: number | null;
  explanation?: PriceExplanationRow[] | null;
  /** If the explanation step failed, the UI must not imply one exists (spec §7). */
  explanation_status?: AnalysisStatus | null;
}

export interface PriceFeatures {
  cpu: string | null;
  ram_gb: number | null;
  gpu: string | null;
  storage_type: string | null;
  storage_gb: number | null;
  age_months: number | null;
  condition: Condition | null;
  /** detected damage summary — format To Confirm; passed through only if a real analysis exists. */
  detected_damage?: string[] | null;
}

/* ── Suitability recommendation & comparison ───────────────── */
export interface RecommendationItem {
  listing_id: ID;
  suitability_score?: number | null;
  suitability_label?: string | null;
  reasons: string[];
  listing?: Listing;
}
export interface RecommendationResult {
  purpose: Purpose;
  items: RecommendationItem[];
}

export interface ComparisonAttribute {
  name: string;
  a: string | number | null;
  b: string | number | null;
  note?: string | null;
}
export interface ComparisonResult {
  listing_id_a: ID;
  listing_id_b: ID;
  purpose: Purpose;
  attributes?: ComparisonAttribute[];
  summary: string;
}

/* ── Semantic search ───────────────────────────────────────── */
export interface SemanticHit {
  listing: Listing;
  /** Relevance score — only displayed if the team approves showing it (spec §4.4 step 23). */
  relevance_score?: number | null;
}

/* ── Exchange ──────────────────────────────────────────────── */
export interface ExchangeRequest {
  exchange_request_id: ID;
  student_id: ID;
  offered_item_description: string;
  needed_item_description: string;
  category_id: ID | null;
  condition: Condition | null;
  status: 'active' | 'matched' | 'closed';
  created_at: string;
}

export interface ExchangeMatch {
  exchange_match_id: ID;
  request_a_id: ID;
  request_b_id: ID;
  match_score: number | null;
  match_status: string;
  created_at: string;
  /** To Confirm: whether the counterpart request is embedded. */
  counterpart?: ExchangeRequest;
}

/* ── Errors (spec §3.3 common error structure) ─────────────── */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: { field: string; issue: string }[];
    request_id?: string;
  };
}
