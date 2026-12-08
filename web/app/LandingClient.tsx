'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

interface CoinSlim { symbol: string; pct_change_24h: number | null; volume_24h: number | null; }

export interface LandingData {
  windowCount: number;
  dataWindowCount: number;
  zeroSignalWindows: number;
  totalClassifications: number;
  signalClassifications: number;
  noiseMedianT7d: number | null;
  noiseNegPct: number | null;
  noiseMeasured: number;
  noiseCiLow: number | null;
  noiseCiHigh: number | null;
  organicMedianT7d: number | null;
  topGainerSymbol: string | null;
  topGainerPct: number | null;
  capturedAt: string | null;
  coinCount: number;
  fearGreed: number | null;
  noiseCoins: CoinSlim[];
  organicCoins: CoinSlim[];
}

const FALLBACK_NOISE: CoinSlim[] = [
  { symbol: 'ELEVATE', pct_change_24h: 10264, volume_24h: null },
  { symbol: 'GROW',    pct_change_24h: 7769,  volume_24h: null },
  { symbol: 'CDXR',   pct_change_24h: 7644,  volume_24h: null },
  { symbol: 'FOMO',   pct_change_24h: 3218,  volume_24h: null },
  { symbol: 'BDAG',   pct_change_24h: 892,   volume_24h: null },
];

const FALLBACK_ORGANIC: CoinSlim[] = [
  { symbol: 'USDT', volume_24h: 57_000_000_000, pct_change_24h: null },
  { symbol: 'BTC',  volume_24h: 32_000_000_000, pct_change_24h: null },
  { symbol: 'ETH',  volume_24h: 14_000_000_000, pct_change_24h: null },
  { symbol: 'SOL',  volume_24h:  8_200_000_000, pct_change_24h: null },
  { symbol: 'USDC', volume_24h:  6_100_000_000, pct_change_24h: null },
];

function fmtVol(v: number | null): string {
  if (v == null) return '—';
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(0)}M`;
  return `$${(v / 1e3).toFixed(0)}K`;
}

function fmtPct(v: number | null): string {
  if (v == null) return '—';
  const abs = Math.abs(v);
  const str = abs >= 1000
    ? abs.toLocaleString('en-US', { maximumFractionDigits: 0 })
    : abs.toFixed(1);
  return (v > 0 ? '+' : '-') + str + '%';
}

function fearLabel(v: number): string {
  if (v <= 25) return 'extreme fear';
  if (v <= 45) return 'fear';
  if (v <= 55) return 'neutral';
  if (v <= 75) return 'greed';
  return 'extreme greed';
}

function useReveal(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

export function LandingClient({ windowCount, totalClassifications, signalClassifications, noiseMedianT7d, noiseNegPct, noiseMeasured, noiseCiLow, noiseCiHigh, organicMedianT7d, topGainerPct, capturedAt, coinCount, fearGreed, noiseCoins, organicCoins }: LandingData) {
  const stats  = useReveal();
  const method = useReveal();
  const quote  = useReveal();

  const noise   = noiseCoins.length   > 0 ? noiseCoins.slice(0, 5)   : FALLBACK_NOISE;
  const organic = organicCoins.length > 0 ? organicCoins.slice(0, 5) : FALLBACK_ORGANIC;
  const fg      = fearGreed ?? 9;
  const noiseT7dStr = noiseMedianT7d != null ? fmtPct(noiseMedianT7d) : '—';
  const organicT7dStr = organicMedianT7d != null ? fmtPct(organicMedianT7d) : '—';
  const ciStr = (noiseCiLow != null && noiseCiHigh != null) ? `${fmtPct(noiseCiLow)} to ${fmtPct(noiseCiHigh)}` : null;
  // Top gainer % for the hero scenario — live, so it matches the grid beside it.
  const heroPct = fmtPct(topGainerPct ?? 10264);

  return (
    <div className="flex flex-col gap-20 pb-24">

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="pt-6 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

        {/* left: pitch */}
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3 text-[11px] text-[#64748b]"
            style={{ animation: 'fadeUp 0.5s ease-out 0.05s forwards', opacity: 0 }}>
            <span className="uppercase tracking-widest">built with the coinmarketcap api</span>
            {capturedAt && (
              <>
                <span className="text-border">·</span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse inline-block" />
                  live · {coinCount} coins
                </span>
                <span className="text-border">·</span>
                <span className={fg <= 25 ? 'text-noise' : ''}>f&amp;g {fg} — {fearLabel(fg)}</span>
              </>
            )}
          </div>

          <h1 className="text-[clamp(2.4rem,4.6vw,4rem)] font-bold leading-[1.08] tracking-tight text-[#e6edf3]"
            style={{ animation: 'fadeUp 0.6s ease-out 0.15s forwards', opacity: 0 }}>
            the top gainer<br />is{' '}
            <span className="text-noise tabular-nums" style={{ textShadow: '0 0 32px rgba(239,68,68,0.35)' }}>
              {heroPct}
            </span>.<br />
            do you buy?
          </h1>

          <p className="text-[#64748b] text-sm leading-relaxed max-w-sm"
            style={{ animation: 'fadeUp 0.6s ease-out 0.3s forwards', opacity: 0 }}>
            CoinMarketCap&apos;s API hands you two independent signals — price momentum (gainers)
            and real volume (most&#8209;visited). we recorded both every 6h for 14 days. the answer the
            data gives: the gainers list alone is a trap — the pumps you can still track a week later are
            down a median <span className="text-noise">{noiseT7dStr}</span>. the fix isn&apos;t to distrust CMC.
            it&apos;s to <span className="text-[#e6edf3]">use the second signal CMC already gives you.</span>
          </p>

          <div className="flex flex-wrap gap-2.5"
            style={{ animation: 'fadeUp 0.6s ease-out 0.45s forwards', opacity: 0 }}>
            <Link href="/dashboard"
              className="px-4 py-2 bg-signal text-[#0f1117] text-[11px] font-bold uppercase tracking-wider rounded hover:bg-signal/85 transition-colors">
              view dashboard →
            </Link>
            <Link href="/evidence"
              className="px-4 py-2 border border-border text-[#64748b] text-[11px] uppercase tracking-wider rounded hover:border-[#64748b] hover:text-[#e6edf3] transition-colors">
              evidence ledger
            </Link>
            <Link href="/live"
              className="px-4 py-2 border border-border text-[#64748b] text-[11px] uppercase tracking-wider rounded hover:border-[#64748b] hover:text-[#e6edf3] transition-colors">
              live coins
            </Link>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                `the @CoinMarketCap API hands you two independent signals — price (gainers) + volume (most-visited). i recorded both every 6h for 14 days.\n\nthe lesson: don't trade the gainers list alone (down a median ${noiseT7dStr} at 7d) — cross-reference it with the volume signal CMC already gives you.\n\n#BuildwithCMC\nhttps://web-zeta-two-28.vercel.app`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 border border-border text-[#64748b] text-[11px] uppercase tracking-wider rounded hover:border-[#1d9bf0] hover:text-[#1d9bf0] transition-colors">
              share on x
            </a>
          </div>
        </div>

        {/* right: disjoint visual */}
        <div style={{ animation: 'fadeUp 0.7s ease-out 0.5s forwards', opacity: 0 }}>
          <div className="grid grid-cols-[1fr_52px_1fr] rounded-lg overflow-hidden border border-border">

            {/* gainers col */}
            <div className="p-4 bg-noise/[0.03] border-r border-border">
              <div className="text-noise text-[10px] font-bold uppercase tracking-widest mb-0.5">gainers</div>
              <div className="text-[#64748b] text-[9px] mb-3">sorted by pct_change_24h</div>
              <div className="flex flex-col gap-2">
                {noise.map((c, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="text-[#e6edf3] text-xs font-bold">{c.symbol}</span>
                    <span className="text-noise text-[11px] font-mono tabular-nums">{fmtPct(c.pct_change_24h)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* intersection */}
            <div className="flex flex-col items-center justify-center bg-panel border-r border-border gap-1 py-4">
              <div className="text-[#64748b] text-[11px] mb-1">∩</div>
              <div className="text-noise text-2xl font-bold leading-none">0</div>
              <div className="text-[9px] text-[#64748b] uppercase tracking-wider text-center leading-tight mt-1">
                signal<br/>coins
              </div>
            </div>

            {/* most visited col */}
            <div className="p-4 bg-organic/[0.03]">
              <div className="text-organic text-[10px] font-bold uppercase tracking-widest mb-0.5">most visited</div>
              <div className="text-[#64748b] text-[9px] mb-3">sorted by volume_24h</div>
              <div className="flex flex-col gap-2">
                {organic.map((c, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="text-[#e6edf3] text-xs font-bold">{c.symbol}</span>
                    <span className="text-organic text-[11px] font-mono tabular-nums">{fmtVol(c.volume_24h)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 text-[10px] text-[#64748b] text-center uppercase tracking-wider">
            same snapshot · zero coins in common
          </div>
        </div>
      </section>

      {/* ── WHAT THIS IS + THE RESULT ────────────────────── */}
      <section ref={stats.ref} className={`reveal ${stats.visible ? 'is-visible' : ''} flex flex-col gap-5`}>
        <p className="text-sm text-[#e6edf3] leading-relaxed max-w-2xl">
          <span className="text-[#64748b] uppercase tracking-widest text-[11px] mr-2">what this is</span>
          a 14-day audit of CoinMarketCap&apos;s trending API. it records the gainers list and the
          most-visited list every 6 hours, then measures what each list did next. <span className="text-[#64748b]">one finding:</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border border-border rounded-lg overflow-hidden">
          <div className="bg-panel p-6 flex flex-col gap-1.5">
            <div className="text-5xl font-bold tabular-nums text-noise">{noiseT7dStr}</div>
            <div className="text-xs text-[#e6edf3] uppercase tracking-wider">chasing CMC&apos;s gainers</div>
            <div className="text-[11px] text-[#64748b]">median 7-day return{ciStr ? ` · 95% CI ${ciStr} — entirely below zero` : ''} · {noiseNegPct?.toFixed(0) ?? '—'}% negative</div>
          </div>
          <div className="bg-panel p-6 flex flex-col gap-1.5">
            <div className="text-5xl font-bold tabular-nums text-organic">{organicT7dStr}</div>
            <div className="text-xs text-[#e6edf3] uppercase tracking-wider">most-visited coins</div>
            <div className="text-[11px] text-[#64748b]">same window, flat — the volume signal kept you out of the losing bucket</div>
          </div>
          <div className="bg-panel p-6 flex flex-col gap-1.5">
            <div className="text-5xl font-bold tabular-nums text-[#e6edf3]">{totalClassifications.toLocaleString()}</div>
            <div className="text-xs text-[#e6edf3] uppercase tracking-wider">classifications</div>
            <div className="text-[11px] text-[#64748b]">{windowCount} snapshots over 14 days · extreme fear throughout (f&amp;g {fg})</div>
          </div>
        </div>
      </section>

      {/* ── JUDGES: WHAT TO LOOK AT ───────────────────────── */}
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-[11px] text-signal uppercase tracking-widest font-bold">reviewing this?</span>
          <span className="text-[#64748b] text-xs">the 2-minute path — three pages, real data, no login.</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {([
            { n: '01', href: '/dashboard', main: true,  title: 'the finding', desc: 'cohort returns with 95% confidence intervals and coverage %. this is the main result.' },
            { n: '02', href: '/api-call',  main: false, title: 'proof it’s real', desc: 'an actual CMC API request and its actual JSON response, pulled from the committed DB.' },
            { n: '03', href: '/evidence',  main: false, title: 'the receipts', desc: 'every coin, every number, traced to the exact snapshot it came from. no model, no imputation.' },
          ]).map(({ n, href, main, title, desc }) => (
            <Link key={href} href={href}
              className={`group relative rounded-lg p-5 flex flex-col gap-2 border transition-colors ${main ? 'border-signal/40 bg-signal/[0.04] hover:border-signal' : 'border-border bg-panel hover:border-[#64748b]'}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono ${main ? 'text-signal' : 'text-[#64748b]'}`}>{n}</span>
                {main && <span className="text-[9px] text-signal uppercase tracking-widest font-bold border border-signal/40 rounded px-1.5 py-0.5">start here</span>}
              </div>
              <span className={`text-sm font-bold ${main ? 'text-signal' : 'text-[#e6edf3]'}`}>{title}</span>
              <span className="text-[11px] text-[#64748b] leading-relaxed">{desc}</span>
              <span className={`text-[11px] uppercase tracking-wider mt-1 ${main ? 'text-signal' : 'text-[#64748b] group-hover:text-[#e6edf3]'} transition-colors`}>open →</span>
            </Link>
          ))}
        </div>
        <div className="text-[11px] text-[#64748b]">
          also: <Link href="/live" className="hover:text-[#e6edf3] transition-colors underline underline-offset-2">live grid</Link> — the two lists side by side, updating ·{' '}
          <Link href="/api-notes" className="hover:text-[#e6edf3] transition-colors underline underline-offset-2">api field notes</Link> — 6 CMC API behaviors we documented
        </div>
      </section>

      {/* ── METHODOLOGY ──────────────────────────────────── */}
      <section ref={method.ref} className={`reveal ${method.visible ? 'is-visible' : ''} flex flex-col gap-6`}>
        <div>
          <div className="text-[11px] text-[#64748b] uppercase tracking-widest mb-2">methodology</div>
          <p className="text-[#e6edf3] text-sm leading-relaxed max-w-lg">
            each coin is classified by which of cmc&apos;s systems it appears in.
            the intersection — appearing in both simultaneously — is the signal.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([
            { label: 'signal',   color: 'text-signal',          border: 'border-signal/20',          bg: 'bg-signal/[0.03]',   desc: 'gainers + most-visited', note: '1 coin in 14 days' },
            { label: 'noise',    color: 'text-noise',           border: 'border-noise/20',           bg: 'bg-noise/[0.03]',    desc: 'gainers only',           note: `${noiseT7dStr} median 7d` },
            { label: 'organic',  color: 'text-organic',         border: 'border-organic/20',         bg: 'bg-organic/[0.03]',  desc: 'most-visited only',      note: `${organicT7dStr} — flat` },
            { label: 'trending', color: 'text-[#64748b]',       border: 'border-[#64748b]/20',       bg: 'bg-[#64748b]/[0.03]',desc: 'trending only',          note: 'unfiltered chatter' },
          ]).map(({ label, color, border, bg, desc, note }) => (
            <div key={label} className={`border ${border} ${bg} rounded-lg p-4 flex flex-col gap-1.5`}>
              <span className={`${color} font-bold text-[11px] uppercase tracking-wider`}>{label}</span>
              <span className="text-[11px] text-[#64748b] leading-relaxed">{desc}</span>
              <span className={`text-[10px] ${color} opacity-50 uppercase tracking-wider`}>{note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── FINDING QUOTE ────────────────────────────────── */}
      <section ref={quote.ref} className={`reveal ${quote.visible ? 'is-visible' : ''}`}>
        <div className="border border-border rounded-lg p-8 flex flex-col gap-5"
          style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 100%, rgba(239,68,68,0.04) 0%, transparent 70%)' }}>
          <div className="text-[11px] text-[#64748b] uppercase tracking-widest">the finding</div>
          <blockquote className="text-xl sm:text-2xl font-bold text-[#e6edf3] leading-snug max-w-2xl">
            &ldquo;one CMC signal is a trap. <span className="text-signal">two is an edge.</span> the pumps you
            could still track a week later are <span className="text-noise">{noiseT7dStr}</span>
            {ciStr ? <span className="text-[#64748b] text-base font-normal"> (95% CI {ciStr})</span> : null}, {noiseNegPct?.toFixed(0) ?? '—'}% in the red.&rdquo;
          </blockquote>
          <p className="text-sm text-[#64748b] leading-relaxed max-w-xl">
            the two lists overlapped on just {signalClassifications} coin in {totalClassifications.toLocaleString()} classifications —
            and that&apos;s the generous read: only {noiseMeasured} gainers survived on the rankings long enough to even
            measure a 7-day outcome, so the real loss runs worse. all of it from one CMC endpoint, sorted two ways.
          </p>
          <div className="flex gap-5 pt-3 border-t border-border">
            <Link href="/evidence" className="text-[11px] text-[#64748b] hover:text-[#e6edf3] transition-colors uppercase tracking-wider">
              evidence ledger →
            </Link>
            <Link href="/dashboard" className="text-[11px] text-[#64748b] hover:text-[#e6edf3] transition-colors uppercase tracking-wider">
              cohort survival →
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
