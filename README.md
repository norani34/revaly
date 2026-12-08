# ReValy — Student Educational Marketplace (front end)

**Live site:** https://norani34.github.io/revaly/ (preview mode — sample listings, AI tools report "not connected" until the backend API is linked)

Every push to `main` rebuilds and redeploys the site automatically (GitHub Actions → GitHub Pages, see `.github/workflows/deploy.yml`).

**Figma:** the `design/` folder holds full-length designs of every page plus a Figma plugin that builds the complete design file (cover, design system, all screens) in one click — see [`design/README.md`](design/README.md).

Bilingual (English LTR / Arabic RTL) front end for the graduation project *AI-Assisted Educational Marketplace*.
Students buy, sell, swap and donate study gear; an AI lab helps them judge used laptops.

## Run it

```bash
npm install
npm run dev        # http://127.0.0.1:5180
npm run build      # type-check + production build into dist/
```

## Two modes

| Mode | When | What happens |
|---|---|---|
| **Preview** (default) | No API configured | Sample listings (clearly labelled) live in the browser (`localStorage`). Listing creation, status changes, exchange requests and messages work locally. **Every AI capability reports "Model service not connected" — nothing is simulated.** Search falls back to Arabic-aware keyword matching and says so. |
| **API** | `VITE_API_BASE_URL` set at build time, or a URL entered in the nav's *Preview mode → Connection* dialog | All calls go to the endpoints in the Detailed Design spec. AI results are rendered only from real responses. |

During development you can also proxy `/api/*` to a local backend:
`VITE_API_PROXY=http://127.0.0.1:8000 npm run dev`.

## Endpoints used (Detailed Design §3.2)

`GET/POST /api/listings` · `GET/PATCH/DELETE /api/listings/{id}` · `POST /api/listings/{id}/images` (multipart, field `image`) ·
`POST /api/listings/{id}/damage-analysis` → `GET /api/damage-analyses/{id}` (polled until `completed|failed|inconclusive`) ·
`POST /api/listings/{id}/price-estimates` → `GET /api/price-estimates/{id}` ·
`POST /api/laptop-recommendations` · `POST /api/laptop-comparisons` · `GET /api/search/semantic` ·
`POST /api/exchange-requests` · `GET /api/exchange-matches` · `POST /api/exchange-matches/{id}/contact`.
Errors follow the common `{ error: { code, message, details[], request_id } }` shape; field-level `details` are shown next to form fields.
Donations use `listing_mode=donation` (no separate `/api/donations` route, as the spec recommends).

## Assumptions that still need team confirmation

These are visible in code comments (`To Confirm`) and in the UI where relevant:

- **Currency** — UI sends/labels `EGP`; the value is displayed exactly as the API returns it.
- **Condition vocabulary** — `new, like_new, good, fair, for_parts`; **listing modes** `sale, exchange, donation`; **statuses** `active, reserved, completed` (+ `draft, removed`).
- **Bounding-box format** — the renderer accepts `[x1,y1,x2,y2]` (normalised ≤ 1 or pixels), `{x,y,width,height}` or `{x1,y1,x2,y2}`; a string location is listed, not drawn.
- **SHAP output** — expects `explanation[] { feature_name, feature_value, shap_contribution }` in currency units, optional `base_value`. If the explanation is missing the UI says no explanation was produced.
- **Detected damage → price input** — sent as a list of damage types, only when a real analysis exists in the session.
- **Damage-analysis trigger** — offered after publishing and from the listing page; whether buyers may trigger it is open.
- **Seller contact channel** — no listing-contact endpoint exists yet; messages are stored on the device and shown in *My space*.
- **"My exchange requests"** — there is no list endpoint; requests created from this browser are remembered locally.
- **Authentication** — not specified; preview uses a demo student (`stu_me`).
- **Suitability thresholds / matching rules** — computed by the service only; the UI never scores or matches by itself.

## Structure

```
src/
  api/          types (spec entities), http client + errors, services, preview adapter
  i18n/         en.ts (source), ar.ts (typed to match), provider (dir/lang, number & currency formats)
  components/   ui (buttons, motion, modal…), layout, market, ai (lab bits, detections, SHAP chart), home, art
  pages/        Home, Market, ListingDetail, Sell, Compare, Exchange, Donate, Dashboard, lab/*
  styles/       design tokens (Tailwind v4 @theme) + brutalist utilities, textures, keyframes
public/img/     product photography (Unsplash — see CREDITS.md)
```

Design system ("Soft campus"): cream `#F3EFE6`, forest ink `#1E261C`, sage `#6E7D48`, chartreuse accent `#D7F25C`, clay `#B5603C` (only for "lowers"/remove). Semantic tokens in `src/styles/index.css` flip for dark mode (`<html data-theme="dark">`).
Features: saved items + recently viewed (stored on the device), quick search (Ctrl+K or /), share to WhatsApp / copy link, light/dark mode.
Fonts: Bricolage Grotesque (EN), Alexandria + IBM Plex Sans Arabic (AR), JetBrains Mono (data/AI labels), all self-hosted.
Motion respects `prefers-reduced-motion`.
