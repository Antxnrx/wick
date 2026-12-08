import { getLatestSnapshot, getSnapshotHistory, getCohortStats } from '../lib/db';
import { LandingClient, type LandingData } from './LandingClient';

export default function LandingPage() {
  const snap    = getLatestSnapshot();
  const history = getSnapshotHistory();
  const stats   = getCohortStats();

  const dataWindows       = history.filter(h => h.total_coins > 0);
  const zeroSignalWindows = dataWindows.filter(h => (h.signal ?? 0) === 0).length;

  const totalClass   = stats.reduce((sum, s) => sum + s.count, 0);
  const signalClass  = stats.find(s => s.cohort === 'both')?.count ?? 0;
  const noise        = stats.find(s => s.cohort === 'gainers_only');
  const organic      = stats.find(s => s.cohort === 'most_visited_only');

  const noiseCoins   = (snap?.coins ?? [])
    .filter(c => c.cohort === 'gainers_only')
    .sort((a, b) => (b.pct_change_24h ?? 0) - (a.pct_change_24h ?? 0))
    .slice(0, 5)
    .map(c => ({ symbol: c.symbol, pct_change_24h: c.pct_change_24h, volume_24h: c.volume_24h }));

  const organicCoins = (snap?.coins ?? [])
    .filter(c => c.cohort === 'most_visited_only')
    .sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0))
    .slice(0, 5)
    .map(c => ({ symbol: c.symbol, pct_change_24h: c.pct_change_24h, volume_24h: c.volume_24h }));

  const data: LandingData = {
    windowCount:        snap?.window_count ?? history.length,
    dataWindowCount:    dataWindows.length,
    zeroSignalWindows,
    totalClassifications: totalClass,
    signalClassifications: signalClass,
    noiseMedianT7d:     noise?.median_T7d ?? null,
    noiseNegPct:        noise?.pct_negative_T7d ?? null,
    noiseMeasured:      noise?.n_T7d ?? 0,
    noiseCiLow:         noise?.ci_low_T7d ?? null,
    noiseCiHigh:        noise?.ci_high_T7d ?? null,
    organicMedianT7d:   organic?.median_T7d ?? null,
    topGainerSymbol:    noiseCoins[0]?.symbol ?? null,
    topGainerPct:       noiseCoins[0]?.pct_change_24h ?? null,
    capturedAt:         snap?.captured_at ?? null,
    coinCount:          snap?.coins.length ?? 0,
    fearGreed:          snap?.coins[0]?.fear_greed ?? null,
    noiseCoins,
    organicCoins,
  };

  return <LandingClient {...data} />;
}
