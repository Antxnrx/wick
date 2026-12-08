# Wick — Findings

> Every number here is reproducible from the git-committed SQLite DB. Run
> `npm run outcomes && npm run export-json && npm run dev` from a fresh clone, or
> read the [evidence ledger](https://web-zeta-two-28.vercel.app/evidence).

**Dataset:** 36 windows, 2026-11-24 → 2026-12-08 UTC, recorded every ~6h.
Fear & Greed Index **2–11 ("extreme fear") in every window** — this is a single-regime study.
1,840 coin-window classifications.

---

## The question

CoinMarketCap exposes two independent ranked lists: top **gainers** (`percent_change_24h ↓`)
and **most-visited** (`volume_24h ↓`). We classify every coin by which it appears in:

- **Signal** — appears in *both*: price momentum **and** organic volume at once
- **Noise** — gainers only: price pumping with no volume behind it
- **Organic** — most-visited only: attention without a price move
- **Trending** — 1h momentum only

The original hypothesis was that **Signal** coins would outperform **Noise** at T+7d.
That hypothesis turned out to be **untestable** — and *why* it's untestable is the finding.

---

## Finding 1 — The signal cohort barely exists (robust)

Across **1,840 coin-window classifications over 14 days, exactly one coin** ever
appeared in both lists at once: **EVAA Protocol**, for three consecutive windows
(~19 hours, Nov 29–30). That's **3 / 1,840 = 0.16%** overlap.

| Cohort | Coin-window classifications | Share |
|---|---|---|
| **Signal** (both lists) | 3 | 0.16% |
| **Noise** (gainers only) | 637 | 34.6% |
| **Organic** (most-visited only) | 637 | 34.6% |
| **Trending** (1h only) | 563 | 30.6% |

**CMC's two ranking systems are near-disjoint.** Price momentum and organic volume
decouple almost completely in an extreme-fear regime. The "signal" a trader would
actually want — a pump *backed* by real attention — essentially does not occur.
With n = 1 coin, the original predictive hypothesis cannot be evaluated, and we do
not pretend otherwise.

---

## Finding 2 — Realized forward returns (self-referential, survivorship-aware)

CMC's historical-price endpoint is not on the hackathon plan (see
[API-NOTES §6](./API-NOTES.md)), so outcomes are reconstructed from our **own**
snapshots: each coin's price ~24h / ~7d later is read from the nearest subsequent
snapshot in our DB. No external call; the committed DB is the only source.

| Cohort | Median T+24h | Median T+7d | % negative T+7d | T+7d coverage |
|---|---|---|---|---|
| **Noise** (gainers) | +35.3% ⚠ | **−8.7%** | **69%** | 61/400 (15%) |
| **Organic** (most-visited) | +0.0% | **−0.1%** | 60% | 329/400 (**82%**) |
| **Trending** | +34.5% ⚠ | −0.0% | 52% | 43/400 (11%) |
| **Signal** | — | — | — | 0/3 |

**Read this carefully — coverage changes everything:**

- **Organic is reliable (82% coverage).** Most-visited coins are persistent large
  caps (BTC, ETH, stables), so almost all are re-measurable. Verdict: **flat-to-down,
  ~−0.1% median at 7 days, 60% underwater** through the fortnight of extreme fear.

- **Noise is survivorship-biased, and still loses.** Only **15%** of gainers can be
  re-measured at T+7d — the other 85% **crashed off the rankings** and left no forward
  price. The survivors are the coins that *kept working*, yet their median T+7d is still
  **−8.7%, with 69% negative.** The **95% bootstrap CI is [−14.1%, −0.1%] — entirely
  below zero**, so even this survivor-only sample is a statistically real loss; the true
  cohort is worse, because we can only see the winners. ⚠ The **+35% T+24h** figure is the
  bias made visible — survivors are, by definition, the ones still pumping a day later
  (RALLY +124%, ANT +81%). It is **not** a return you could have captured; it is the
  fingerprint of the coins that vanished.

The honest conclusion: **chasing CMC's top gainers was a losing trade even in the
best case**, while organic-interest coins went nowhere. The pump-and-dump structure is
legible directly in who disappears from the data.

---

## Market regime (context, not a caveat to hide)

Every window was recorded in **extreme fear** (F&G **2–11**, deepening through December).
In this regime, pump dynamics concentrate in micro-caps while volume concentrates in
large-cap safety flows — which is exactly why the two lists don't intersect. These
findings describe *this* regime; the disjointness may soften in a bull or neutral market.

---

## What a skeptic should check

1. **Survivorship** — stated above, with coverage % on every cohort. We publish the
   denominator, not just the median.
2. **n = 1 signal coin** — we do not claim signal > noise. We claim the signal is absent.
3. **Self-referential outcomes** — every outcome row records the exact matched snapshot
   and time delta in `source_call`; see the [evidence ledger](https://web-zeta-two-28.vercel.app/evidence).
4. **No model** — every figure is arithmetic on CMC API fields committed to git. The
   history IS the audit trail.

---

*Final version: Dec 9, 2026. Submission via DoraHacks — Data & Visualisation track.*
