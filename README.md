# Wick — what CoinMarketCap's own data says about chasing gainers

> CoinMarketCap's #1 gainer is **+50,352%**. One tab over, its 24-hour volume is **~$386K** — almost nobody is actually trading it. Both numbers come from the same API. Only one of them should change your mind.

**[▶ Live demo](https://web-zeta-two-28.vercel.app)** · **[Real API call — code + response](https://web-zeta-two-28.vercel.app/api-call)** · **[Dashboard](https://web-zeta-two-28.vercel.app/dashboard)** · **[Evidence ledger](https://web-zeta-two-28.vercel.app/evidence)** · **[Repo](https://github.com/Antxnrx/wick)**

**Build with CMC: API Hackathon** · Track: **Data & Visualisation** · Built on the CoinMarketCap API

---

## Who it's for

The retail trader who opens CoinMarketCap's **Trending / Gainers** tab to find the next thing to buy. That view is one of CMC's most prominent default surfaces, and every major exchange ships an equivalent "top gainers" screener — which is exactly why scanning it for entries is mainstream behavior.

The trap is that a gainers list is sorted by **one** signal: `percent_change_24h`. A coin can be up 50,352% on $386K of volume — a price move with almost no one behind it. The same API exposes the second signal (`volume_24h`) one call away. Almost nobody cross-references them. We did, for two weeks, and measured what happens next.

---

## Why now

Two things made a one-person, two-week market audit buildable for ~$0:

- **The CMC API returns both signals from one endpoint.** `listings/latest` returns the full `quote.USD` object — price *and* volume — so two independent market views (momentum vs. real attention) come from the same call. That breadth is the entire basis of the cross-reference.
- **The regime sharpened the finding.** Every window we recorded (Nov 24 – Dec 8 2026) sat in **Extreme Fear** (Fear & Greed 2–11). That's precisely when pump dynamics concentrate in micro-caps while volume concentrates in large-cap safety flows — so the decoupling is maximally visible right now.

Pair that with free 6-hourly GitHub Actions runners and the whole longitudinal system costs nothing to operate.

---

## Evidence, stated plainly

No real users — Wick was built for this hackathon, and the git history starts Nov 24 2026. **Our original hypothesis also failed**, and we left the failure in rather than hide it: we expected coins appearing in *both* the gainers and most-visited lists ("signal") to outperform. Across 1,840 classifications over 14 days, that cohort turned out to be **exactly one coin** (EVAA Protocol, ~19 hours). n=1 — untestable. So we report what the data *does* support instead.

What we have, each rerunnable from the repo:

- **36 six-hourly snapshots** of CMC data (Nov 24 – Dec 8 2026), every one committed to git — the database *is* the audit trail.
- **981 realized outcomes** reconstructed from our own later snapshots (no modelled or synthetic numbers).
- A **real API request + response** on the site and in the DB (`snapshots.raw_json`), replayable offline.
- Bootstrap **confidence intervals** on every headline number.

```bash
npm run outcomes && npm run export-json   # regenerate every number from the committed DB
```

---

## Results

All outcomes are realized forward returns: for each coin on a list at time *t*, we read its price in our own nearest snapshot at *t+24h* / *t+7d*. Deterministic, no external call.

**Chasing gainers was a losing trade.** The gainers-only cohort's median 7-day return was **−8.7%**, with **69% negative** (n=61). The **95% bootstrap CI is [−14.1%, −0.1%] — entirely below zero**, so the loss is statistically real even on this sample. (CI computed with a seeded resampler so it reproduces byte-for-byte: `scripts/export-json.ts`.)

**Organic-interest coins were flat.** The most-visited cohort (BTC, ETH, stables — persistent, so **82% measurable**) had a median 7-day return of **−0.1%**. Price momentum and real volume decouple: using the volume signal would have kept you out of the losing bucket.

**Break test — we tried to break our own measurement, and did.** Our first outcome pipeline fetched forward prices from `/v2/cryptocurrency/ohlcv/historical`. On the hackathon key that endpoint returns an **empty body** for every id — including BTC (1) and ETH (1027) — and our code treated "empty" as "skip this coin." The job **exited 0 ("success") while inserting zero rows for two weeks**; CI stayed green and every median sat at `null`. We caught it, documented it ([`/api-notes` §6](https://web-zeta-two-28.vercel.app/api-notes)), and rebuilt outcomes from our own snapshots.

**Survivorship, measured on ourselves.** The self-referential method only yields an outcome for a coin that *stayed on a list* long enough to be re-measured. We publish the coverage: only **15% of gainers** are measurable at 7d — the other 85% crashed off the rankings and left no forward price. So the −8.7% is the **survivor-biased, best-case** number; the true cohort is worse. We say this in-product on the [dashboard](https://web-zeta-two-28.vercel.app/dashboard), not in a footnote.

---

## Demand evidence (the problem is real, independent of us)

- **The behavior is a default surface.** "Trending / Gainers" is one of CoinMarketCap's headline views, and Binance, Coinbase, OKX and every major screener ship the same "top gainers" list — proof that scanning gainers for entries is mainstream, not a niche we invented.
- **The structure is the textbook pump setup.** The gainers we recorded carried **$386K–$2M** of 24h volume against **+1,000% to +50,000%** moves — the low-liquidity, high-move profile that is widely documented as pump-and-dump territory. CMC's data makes it legible; our audit quantifies the cost.

---

## What it does

**For a trader (no jargon):** You're about to buy the top gainer. Wick's live grid shows that coin next to the most-visited list, side by side. Zero overlap, every snapshot — the thing you're about to buy on its price move has none of the volume that the coins people actually trade have. The dashboard shows you what that cohort did next: down a median 8.7% in a week.

**For the Data & Visualisation track (the mechanism):** A GitHub Actions cron calls `listings/latest` three times per snapshot — sorted by `percent_change_24h`, `volume_24h`, and `percent_change_1h` — plus `fear-and-greed/latest` for regime context (`recorder/index.ts`). Each coin is classified by which lists it appears in (`analysis/classify.ts`). Outcomes are reconstructed from later snapshots (`analysis/outcomes.ts`). Everything exports to static JSON (`scripts/export-json.ts`) and renders as five views — live grid, cohort dashboard with CIs, dated evidence ledger, real API-call page, and API field notes.

---

## The differentiator

| Capability | CMC Gainers tab | Generic price dashboards | DEX screeners | **Wick** |
|---|---|---|---|---|
| Shows the gainers list | ✅ | ✅ | ✅ | ✅ |
| Cross-references price **and** volume signals | ❌ | ❌ | ⚠️ partial | ✅ |
| Measures what the list did **next** (realized return) | ❌ | ❌ | ❌ | ✅ |
| Publishes coverage + survivorship, not just a median | ❌ | ❌ | ❌ | ✅ |
| Every number replayable from a committed audit trail | ❌ | ❌ | ❌ | ✅ |

Screeners are strong at real-time discovery; they don't tell you what the list you're looking at historically did to the people who bought it. That retrospective, honestly-caveated layer is the gap Wick fills.

---

## Track alignment — Data & Visualisation

- **Real data, at depth:** 36 longitudinal snapshots of live CMC data, not a one-shot pull; 1,840 classifications; 981 realized outcomes.
- **Visualisation of a non-obvious insight:** the disjoint hero grid, the coverage-aware cohort dashboard, and the Fear & Greed regime timeline turn a statistical finding into something you can see.
- **Rigor:** confidence intervals on every headline number; coverage and survivorship disclosed in-product.
- **Sponsor integration is the product:** remove the CMC API and there is no project — see below.

---

## How it uses the CoinMarketCap API

| Endpoint | Use in Wick | Credits |
|---|---|---|
| `GET /v1/cryptocurrency/listings/latest` | Called **3× per snapshot** with different `sort` keys — `percent_change_24h` (gainers), `volume_24h` (most-visited), `percent_change_1h` (short-term movers). One endpoint → three independent market views. (`recorder/index.ts`) | 1 / call |
| `GET /v3/fear-and-greed/latest` | Market regime (0–100) stamped onto every coin row for context. (`recorder/index.ts`) | free |

The non-obvious use case: `listings/latest` is usually a one-shot "give me the top coins" call. We use its `sort` parameter to extract **multiple independent rankings** from a single endpoint, then cross-reference them — turning one list endpoint into a two-signal classifier. A real request and its real response are shown at [`/api-call`](https://web-zeta-two-28.vercel.app/api-call), pulled straight from `snapshots.raw_json`.

**Notes for the CMC team** *(feature requests from building on it for two weeks)*
- **Expose a plan/entitlement flag in `/v1/key/info`.** We only learned `/v3/trending/*` and `/v2/ohlcv/historical` were off-tier by calling them and parsing errors. A capability list would let a client route before it calls.
- **Make the historical endpoint fail loudly when gated.** `ohlcv/historical` returned an empty `data.quotes` instead of an auth error, which is indistinguishable from "no data for this coin" — the exact shape that let our job fail silently.
- **Surface `error_code` in the HTTP status, or document the `credit_count: 0` convention prominently.** A denied call returns HTTP 200 with the error in the body; `credit_count: 0` is the only reliable tell.

---

## Architecture

```
GitHub Actions cron (every 6h)
  └─ recorder/index.ts  → listings/latest ×3 (sort by %24h / vol / %1h) + fear-and-greed
        └─ node:sqlite (data/wick.db, committed every run = audit trail)
              └─ analysis/outcomes.ts  → realized T+24h / T+7d from later snapshots
              └─ scripts/export-json.ts → stats (with bootstrap CIs) + evidence + api-sample → JSON
                    └─ Next.js static pages on Vercel
```

**Stack:** TypeScript · `node:sqlite` (Node 22 built-in, zero native deps) · Next.js 15 App Router + Tailwind · GitHub Actions (6h cron) · Vercel. No model produces any number — every figure is arithmetic on CMC API fields committed to git.

---

## Use cases

**The retail trader, mid-impulse**
> Scenario: top gainer is +50,352%, finger over Buy.
> With Wick: sees it has $386K volume and zero overlap with what people actually trade, and that the cohort it belongs to was −8.7% a week later.
> Before this existed: you'd see the +50,352% and nothing else, and find out about the −9% a week later — if the coin were even still on the list to check.

**The quant / researcher**
> Scenario: wants a reproducible dataset of CMC trending-list structure in a specific regime.
> With Wick: clones the repo, gets 36 git-committed snapshots and a one-command pipeline that regenerates every number, CIs included.
> Before this existed: scraping CMC yourself for two weeks and hoping you logged enough to be credible.

**The builder on the CMC API**
> Scenario: starting a project on the CMC API, doesn't know its gotchas.
> With Wick: reads [`/api-notes`](https://web-zeta-two-28.vercel.app/api-notes) — six documented behaviors (HTTP-200-on-error, tiered endpoints, the silent-failure trap) with raw responses.
> Before this existed: hitting each one in production and debugging blind.

---

## Built during the hackathon

All of Wick's own code was written during the event; the git history starts **Nov 24 2026** and every snapshot since is its own commit. `node:sqlite` and Next.js are pre-existing open source. All data is live CoinMarketCap API output captured during the build window.

---

## Check it yourself

| Resource | Link |
|---|---|
| Live demo | [web-zeta-two-28.vercel.app](https://web-zeta-two-28.vercel.app) — running on the committed snapshot data |
| Real API call (code + response) | [/api-call](https://web-zeta-two-28.vercel.app/api-call) — real request + real `raw_json` |
| Cohort dashboard (CIs, coverage) | [/dashboard](https://web-zeta-two-28.vercel.app/dashboard) |
| Evidence ledger | [/evidence](https://web-zeta-two-28.vercel.app/evidence) — dated receipt per appearance |
| API field notes | [/api-notes](https://web-zeta-two-28.vercel.app/api-notes) — 6 documented behaviors |
| Code | [github.com/Antxnrx/wick](https://github.com/Antxnrx/wick) — regenerate: `npm run outcomes && npm run export-json` |
| Methodology + numbers | [FINDINGS.md](./FINDINGS.md) · [API-NOTES.md](./API-NOTES.md) |

---

## What doesn't work yet

- **The signal cohort is untestable (n=1).** Our original "signal beats noise" hypothesis cannot be evaluated — only one coin ever hit both lists in 14 days. We report the decoupling instead, and say so.
- **Gainer outcomes are survivor-biased.** Only 15% of gainers are measurable at 7d; the −8.7% is the best-case survivor number, so the real cohort loss is worse. Coverage is published per cohort on the dashboard.
- **Single regime.** Every window was Extreme Fear (F&G 2–11). The decoupling may soften in a bull or neutral market — this is a dataset study of one regime, not a universal law.
- **No historical prices.** `ohlcv/historical` is off-tier, so outcomes rely on our own snapshot cadence (±5h at T24h, ±14h at T7d) rather than exact-timestamp prices.
- **The cron is at the mercy of GitHub's scheduler.** Scheduled Actions runs can be delayed or skipped under load; data has gaps where that happened.

---

## Team

| Name | Role | Contact |
|---|---|---|
| Anton Raj Singh | Build, data, design | [@Antxnrx](https://github.com/Antxnrx) · [@whereizanton](https://x.com/whereizanton) |

Built for the [Build with CMC: API Hackathon](https://dorahacks.io/hackathon/coinmarketcap-api-202611/build).
