import type { Metadata } from 'next';
import { getApiMeta } from '../../lib/db';

export const metadata: Metadata = {
  title: 'Real API Call',
  description: 'A real CoinMarketCap API request and its response, pulled straight from the committed snapshot DB — the exact endpoints Wick runs on, with code and live response.',
};

export default function ApiCallPage() {
  const meta = getApiMeta();
  const sample = meta?.samples?.[0] ?? null;

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-base font-bold text-[#e6edf3]">real api call</h1>
        <p className="text-[#64748b] text-xs mt-1 max-w-2xl leading-relaxed">
          Everything on this site is math on CoinMarketCap API fields — nothing is modelled or synthetic.
          Below is an <span className="text-[#e6edf3]">actual request and the actual response</span>, pulled
          straight from the snapshot committed to git{sample ? ` on ${sample.captured_at.slice(0, 16).replace('T', ' ')} UTC` : ''}.
        </p>
      </div>

      {/* endpoints used */}
      <div className="bg-panel border border-border rounded p-5">
        <div className="text-xs text-[#64748b] mb-3 uppercase tracking-wider">endpoints used</div>
        <div className="flex flex-col gap-3">
          {(meta?.endpoints ?? []).map(e => (
            <div key={e.name} className="border border-border rounded p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <code className="text-signal text-xs font-mono">{e.name}</code>
                <span className="text-[10px] text-[#64748b] uppercase tracking-wider">{e.credits}</span>
              </div>
              <span className="text-[11px] text-[#64748b] leading-relaxed">{e.why}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-[#64748b] leading-relaxed border-t border-border pt-3">
          One endpoint, three calls per snapshot. <code className="bg-[#0d1117] px-1 py-0.5 rounded">listings/latest</code>{' '}
          with different <code className="bg-[#0d1117] px-1 py-0.5 rounded">sort</code> keys gives three independent
          views of the market from a single, all-plans-accessible endpoint — that breadth is what makes the
          cross-reference analysis possible.
        </p>
      </div>

      {sample && (
        <div className="bg-panel border border-border rounded p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-[#64748b] uppercase tracking-wider">the request · {sample.label}</div>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-signal/10 text-signal border border-signal/20">HTTP {sample.status_code}</span>
              {sample.credits_left != null && (
                <span className="px-1.5 py-0.5 rounded bg-[#0d1117] text-[#64748b] border border-border">{sample.credits_left.toLocaleString()} credits left</span>
              )}
            </div>
          </div>
          <pre className="bg-[#0d1117] border border-border rounded p-4 text-[11px] text-[#e6edf3] font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap">{sample.request_code}</pre>

          <div className="text-xs text-[#64748b] uppercase tracking-wider mt-1">the response (excerpt — first 2 of 20 coins)</div>
          <pre className="bg-[#0d1117] border border-border rounded p-4 text-[11px] text-[#e6edf3] font-mono overflow-x-auto leading-relaxed whitespace-pre max-h-[520px]">{sample.response}</pre>
          <p className="text-[11px] text-[#64748b] leading-relaxed">
            <code className="bg-[#0d1117] px-1 py-0.5 rounded">status.error_code: 0</code> and{' '}
            <code className="bg-[#0d1117] px-1 py-0.5 rounded">credit_count: 1</code> confirm a clean, charged call.
            The full 20-coin body for this exact call lives in <code className="bg-[#0d1117] px-1 py-0.5 rounded">data/wick.db</code>{' '}
            (<code className="bg-[#0d1117] px-1 py-0.5 rounded">snapshots.raw_json</code>) — committed, so you can replay it offline.
          </p>
        </div>
      )}

      {/* what the API made possible / where it got in the way */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-signal/25 bg-signal/[0.03] rounded p-5 flex flex-col gap-2">
          <div className="text-signal text-[11px] font-bold uppercase tracking-wider">what the api made possible</div>
          <ul className="text-[11px] text-[#64748b] leading-relaxed flex flex-col gap-2 mt-1">
            <li>— <span className="text-[#e6edf3]">Two independent signals from one API.</span> Sorting <code className="bg-[#0d1117] px-1 py-0.5 rounded">listings/latest</code> by price-change vs volume gives momentum and real-attention rankings — the entire cross-reference finding rests on having both.</li>
            <li>— <span className="text-[#e6edf3]">A free regime signal.</span> <code className="bg-[#0d1117] px-1 py-0.5 rounded">fear-and-greed/latest</code> let every coin row carry market context at zero credit cost.</li>
            <li>— <span className="text-[#e6edf3]">Cheap enough to run longitudinally.</span> 1 credit/call × 3 calls × 6h for 14 days fit comfortably in the hackathon key — so we could build a 36-snapshot time series instead of a one-shot pull.</li>
          </ul>
        </div>
        <div className="border border-[#f59e0b]/25 bg-[#f59e0b]/[0.03] rounded p-5 flex flex-col gap-2">
          <div className="text-[#f59e0b] text-[11px] font-bold uppercase tracking-wider">where it got in the way</div>
          <ul className="text-[11px] text-[#64748b] leading-relaxed flex flex-col gap-2 mt-1">
            <li>— <span className="text-[#e6edf3]">Tiered endpoints.</span> The dedicated <code className="bg-[#0d1117] px-1 py-0.5 rounded">/v3/trending/*</code> and <code className="bg-[#0d1117] px-1 py-0.5 rounded">/v2/ohlcv/historical</code> routes aren&apos;t on the hackathon tier — so we rebuilt the same signals from <code className="bg-[#0d1117] px-1 py-0.5 rounded">listings/latest</code> and reconstructed outcomes from our own snapshots. Worked out more auditable.</li>
            <li>— <span className="text-[#e6edf3]">HTTP 200 on app errors.</span> A denied call returns 200 with <code className="bg-[#0d1117] px-1 py-0.5 rounded">error_code</code> in the body and <code className="bg-[#0d1117] px-1 py-0.5 rounded">credit_count: 0</code> — so check the body, not just the status. Documented in <a href="/api-notes" className="text-signal hover:underline">api notes</a>.</li>
            <li>— <span className="text-[#e6edf3]">Nice-to-have:</span> a plan flag in <code className="bg-[#0d1117] px-1 py-0.5 rounded">/key/info</code> would let a client know which endpoints it can reach before calling them.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
