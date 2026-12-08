# Wick — CMC Trending Audit

> A candlestick wick is a price that spiked then came back. That's what noise coins do — CMC's own data proves it.

**🏆 Build with CMC: API Hackathon** · Track: Data & Visualisation · Deadline Dec 10, 2026

**[→ Live Demo](https://web-zeta-two-28.vercel.app)** · **[→ Real API Call (code + response)](https://web-zeta-two-28.vercel.app/api-call)** · **[→ Evidence Ledger](https://web-zeta-two-28.vercel.app/evidence)** · **[→ API Field Notes](https://web-zeta-two-28.vercel.app/api-notes)**

---

## CoinMarketCap API — endpoints used

The whole project runs on a single hackathon key. Endpoints, named explicitly:

| Endpoint | How Wick uses it | Credits |
|---|---|---|
| `GET /v1/cryptocurrency/listings/latest` | Called **3× per snapshot** with different `sort` keys — `percent_change_24h` (gainers), `volume_24h` (most-visited), `percent_change_1h` (short-term movers). One endpoint, three independent market views. | 1 / call |
| `GET /v3/fear-and-greed/latest` | Market regime (0–100) stamped onto every coin row for context. | free |

**Real call — code and response:** [`/api-call`](https://web-zeta-two-28.vercel.app/api-call) shows an actual request and its actual response, pulled straight from the committed snapshot DB. Example request:

```bash
curl -s "https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?sort=percent_change_24h&sort_dir=desc&limit=20&convert=USD" \
  -H "X-CMC_PRO_API_KEY: $CMC_API_KEY" \
  -H "Accept: application/json"
# → 200, status.error_code 0, credit_count 1, data[].quote.USD.{price, volume_24h, percent_change_24h, ...}
```

Every snapshot's full raw response is committed in `data/wick.db` (`snapshots.raw_json`), so any number here is replayable offline.

**What the API made possible:** two independent signals (price + volume) from one endpoint — the entire cross-reference finding depends on having both; a free regime signal; and pricing cheap enough (1 credit/call) to run a 36-snapshot, 14-day time series on the hackathon key.

**Where it got in the way:** the dedicated `/v3/trending/*` and `/v2/ohlcv/historical` routes aren't on the hackathon tier, so we rebuilt the same signals from `listings/latest` and reconstructed outcomes from our own snapshots (more auditable anyway). A denied call returns HTTP 200 with `error_code` in the body and `credit_count: 0` — check the body, not just the status. A plan flag in `/key/info` would let a client know which endpoints it can reach before calling. Full notes: [`/api-notes`](https://web-zeta-two-28.vercel.app/api-notes).

---

## The Finding

CMC runs two independent ranking systems. Cross-referencing them classifies every trending coin over **36 windows / 14 days** (Nov 24 – Dec 8 2026, extreme fear throughout):

| Cohort | Definition | Classifications | Median T+7d | Coverage |
|---|---|---|---|---|
| **Signal** | In both Gainers + Most-Visited | **3** (one coin, EVAA) | — | 0/3 |
| **Noise** | Gainers only — price, no volume | 637 | **−8.7%** (69% red) | 15% ⚠ |
| **Organic** | Most-Visited only — volume, no pump | 637 | **−0.1%** (flat) | 82% |
| **Trending** | 1h momentum only | 563 | ~0% | 11% |

**Two findings, both honest:**

1. **The signal barely exists.** Across 1,840 coin-window classifications, exactly **one coin** (EVAA Protocol, ~19h) ever appeared in both lists. CMC's two ranking systems are near-disjoint — momentum and organic volume decouple in extreme fear. The original "signal outperforms noise" hypothesis is **untestable at n=1**, and we say so.
2. **The noise cohort loses.** Even restricting to the 15% of gainers still trackable a week later (a sample biased *toward* winners — the rest crashed off the rankings), the median T+7d was **−8.7%, 69% underwater**. Organic coins were flat. Chasing CMC's top gainers was a losing trade even in the best case.

> ⚠ Outcomes are reconstructed from our own later snapshots because CMC's historical-price endpoint isn't on the hackathon plan (see [API-NOTES §6](./API-NOTES.md)). Coverage % is published on every cohort — survivorship is disclosed, not hidden.

---

## How It Works

```
CMC API (every 6h)
  │
  ├── /v1/listings/latest?sort=percent_change_24h  → gainers (top 20)
  ├── /v1/listings/latest?sort=volume_24h          → most_visited (top 20)
  └── /v1/listings/latest?sort=percent_change_1h   → trending (top 20)
         │
         ▼ classify each coin
  signal = gainers ∩ most_visited   (double-confirmed)
  noise  = gainers \ most_visited   (price pump, no volume)
  organic= most_visited \ gainers   (volume, no pump)
  trending = trending \ (gainers ∪ most_visited)
         │
         ▼ after 24h / 7d
  backfill T+24h and T+7d outcomes from our OWN later snapshots
  (CMC historical endpoint is plan-restricted — see API-NOTES §6)
         │
         ▼
  SQLite → export JSON → commit to repo → Vercel static pages
```

---

## Hypothesis

> Coins where CMC's two independent systems agree (signal) outperform coins where only one fires (noise), measured at median T+7d return.

**This hypothesis did not survive the data** — and that's the honest result. Over 14 days the signal cohort was a single coin (n=1), so "signal beats noise" cannot be tested. What the data *does* show: the lists are near-disjoint, and the gainers-only (noise) cohort is a losing trade (−8.7% median T+7d among survivors). The finding is the decoupling plus the realized loss, not the original comparison.

---

## Stack

| Layer | Tech |
|---|---|
| Recorder | TypeScript, `node:sqlite` (Node 22 built-in), no native deps |
| Analysis | TypeScript, deterministic — no model produces a price |
| CI | GitHub Actions cron 00:00/06:00/12:00/18:00 UTC |
| Web | Next.js 15 App Router + Tailwind, Vercel |
| Data | SQLite → JSON → committed to repo (git history = audit trail) |

---

## Interesting API Behaviors

Documented in [`API-NOTES.md`](./API-NOTES.md) and the [live API Notes page](https://web-zeta-two-28.vercel.app/api-notes):

1. **HTTP 200 with `error_code: "500"`** — CMC returns success HTTP status for errors; `credit_count: 0` is the real tell
2. **Trending endpoints plan-restricted** — All `/v3/trending/*` return error with zero credits on the hackathon key; pivoted to `listings/latest` with sort params
3. **Inconsistent response shapes** — `gainers-losers` wraps in `data.gainers`; other trending endpoints return `data` directly
4. **Structural disjoint** — `percent_change_24h` and `volume_24h` sort keys select near non-overlapping market segments (3/1,840 overlap) during extreme fear
5. **Silent failure on `ohlcv/historical`** — the historical-price endpoint is plan-restricted too, but returns an *empty* body (not an error code). The outcome job treated "empty" as "skip this coin" and ran green for two weeks inserting zero rows. Pivoted to self-referential outcomes from our own snapshots. This is the most important bug we found — and the hardest to see.

---

## Repo Layout

```
recorder/     snapshot + DB write (CMC API → SQLite)
analysis/     outcomes backfill (retroactive T+24h, T+7d prices)
scripts/      export-json (SQLite → web/public/data/*.json)
web/          Next.js frontend (landing / live / dashboard / evidence / api-notes)
data/         wick.db — growing snapshot database (committed, every CI run)
FINDINGS.md   specific numbers and interpretation
API-NOTES.md  undocumented CMC behaviors with raw JSON evidence
```

---

## Running Locally

```bash
export CMC_API_KEY=your_key_here

npm run record        # take a snapshot (CMC API → SQLite)
npm run outcomes      # backfill T+24h/T+7d from our own later snapshots (no external call)
npm run export-json   # export SQLite → web/public/data/*.json
npm run dev           # start Next.js dev server
```

---

## Submission Checklist (DoraHacks requirements)

- [x] **Public GitHub repo** with full history (every 6h snapshot is a verifiable commit)
- [x] **Working deployed demo**: https://web-zeta-two-28.vercel.app
- [x] **CMC endpoints named explicitly** — see "CoinMarketCap API — endpoints used" above
- [x] **Visible evidence of a real API call (code + response)** — [`/api-call`](https://web-zeta-two-28.vercel.app/api-call)
- [x] **Note on what the API made possible / where it got in the way** — above + [`/api-call`](https://web-zeta-two-28.vercel.app/api-call)
- [x] **One track selected** — Data & Visualisation
- [x] Evidence ledger — every number traceable to its source call; medians carry 95% bootstrap CIs
- [ ] **X/Twitter post** with demo video link + `#BuildwithCMC` (positive on CMC-API) → paste URL into form
- [ ] Demo video / screen recording
- [ ] DoraHacks submission form

---

Built for [Build with CMC: API Hackathon](https://dorahacks.io/hackathon/coinmarketcap-api-202611/build) by [@whereizanton](https://x.com/whereizanton)
