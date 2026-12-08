import { getDb } from '../recorder/db.js';

/**
 * Realized-outcome backfill — self-referential method.
 *
 * ORIGINAL approach (removed): fetch each coin's price at T+24h / T+7d from
 * `/v2/cryptocurrency/ohlcv/historical`. That endpoint is NOT available on the
 * hackathon key — it returns no `data.quotes` for every id, including BTC (1),
 * ETH (1027) and USDT (825). The old code treated the empty response as "no data,
 * skip", so the job exited 0 while inserting ZERO rows for two weeks. A textbook
 * silent failure. See API-NOTES.md §6.
 *
 * CURRENT approach: we already snapshot the full price of every listed coin every
 * ~6h. So a coin's forward price is sitting in a later snapshot of our OWN DB.
 * For each appearance at time t0 with entry price p0, we find that coin's price in
 * the snapshot nearest to t0 + horizon (within tolerance) and compute the realized
 * return. No external call, no paid endpoint — the git-committed DB IS the source.
 *
 * TRADEOFF (disclosed, not hidden): this only yields an outcome for coins that
 * STAYED in the top lists long enough to be re-measured. Coins that crash out of
 * the gainer list leave no forward price — so gainer-cohort coverage is low and
 * the surviving sample is biased UPWARD (the worst losers are missing). We record
 * the matched snapshot + time delta in `source_call` so every number is auditable.
 */

export type Horizon = 'T24h' | 'T7d';

const HORIZON_OFFSET_MS: Record<Horizon, number> = {
  T24h: 24 * 60 * 60 * 1000,
  T7d: 7 * 24 * 60 * 60 * 1000,
};

// How far the nearest snapshot may be from the exact horizon target and still count.
// Snapshots land ~6h apart, so these allow the closest 1 (T24h) / ~2 (T7d) snapshots.
const HORIZON_TOLERANCE_MS: Record<Horizon, number> = {
  T24h: 5 * 60 * 60 * 1000,
  T7d: 14 * 60 * 60 * 1000,
};

interface PricePoint { t: number; price: number; capturedAt: string; }

export async function backfillOutcomes(): Promise<void> {
  const db = getDb();
  const now = Date.now();

  // Build a per-coin, time-sorted price series from every priced appearance.
  const priced = db.prepare(`
    SELECT a.cmc_id, a.price_usd, s.captured_at
    FROM appearances a
    JOIN snapshots s ON s.id = a.snapshot_id
    WHERE a.price_usd IS NOT NULL
  `).all() as Array<{ cmc_id: number; price_usd: number; captured_at: string }>;

  const series = new Map<number, PricePoint[]>();
  for (const row of priced) {
    const arr = series.get(row.cmc_id) ?? [];
    arr.push({ t: Date.parse(row.captured_at), price: row.price_usd, capturedAt: row.captured_at });
    if (!series.has(row.cmc_id)) series.set(row.cmc_id, arr);
  }
  for (const arr of series.values()) arr.sort((a, b) => a.t - b.t);

  function nearestForward(cmcId: number, target: number, tol: number): PricePoint | null {
    const arr = series.get(cmcId);
    if (!arr) return null;
    let best: PricePoint | null = null;
    let bestDelta = Infinity;
    for (const pt of arr) {
      const d = Math.abs(pt.t - target);
      if (d < bestDelta) { bestDelta = d; best = pt; }
    }
    return best && bestDelta <= tol ? best : null;
  }

  const insertOutcome = db.prepare(`
    INSERT INTO outcomes (appearance_id, horizon, price_usd, pct_change, fetched_at, source_call)
    VALUES (:appearance_id, :horizon, :price_usd, :pct_change, :fetched_at, :source_call)
  `);

  type AppRow = { id: number; cmc_id: number; price_usd: number | null; captured_at: string };

  function run(horizon: Horizon): number {
    const offset = HORIZON_OFFSET_MS[horizon];
    const tol = HORIZON_TOLERANCE_MS[horizon];

    // Appearances old enough to HAVE this horizon, with a price, missing an outcome row.
    const rows = db.prepare(`
      SELECT a.id, a.cmc_id, a.price_usd, s.captured_at
      FROM appearances a
      JOIN snapshots s ON s.id = a.snapshot_id
      WHERE a.price_usd IS NOT NULL
        AND a.id NOT IN (SELECT appearance_id FROM outcomes WHERE horizon = ?)
        AND (? - (unixepoch(s.captured_at) * 1000)) > ?
    `).all(horizon, now, offset) as AppRow[];

    let inserted = 0;
    for (const row of rows) {
      const entryTime = Date.parse(row.captured_at);
      const match = nearestForward(row.cmc_id, entryTime + offset, tol);
      if (!match || row.price_usd == null) continue;

      const pctChange = ((match.price - row.price_usd) / row.price_usd) * 100;
      const deltaH = ((match.t - (entryTime + offset)) / 3_600_000).toFixed(1);

      insertOutcome.run({
        appearance_id: row.id,
        horizon,
        price_usd: match.price,
        pct_change: pctChange,
        fetched_at: new Date().toISOString(),
        source_call: `self-ref: snapshot ${match.capturedAt} (Δ${deltaH}h from ${horizon} target)`,
      } as unknown as Record<string, unknown>);
      inserted++;
    }
    console.log(`[outcomes] ${horizon}: ${inserted} realized from ${rows.length} eligible appearances`);
    return inserted;
  }

  const t24 = run('T24h');
  const t7 = run('T7d');
  console.log(`[outcomes] done — ${t24 + t7} outcomes backfilled (self-referential, no external call)`);
}
