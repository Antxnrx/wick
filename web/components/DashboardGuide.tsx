'use client';

import { useEffect, useRef, useState } from 'react';

interface Step {
  target: string;
  label: string;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    target: 'g-methodology',
    label: 'how to read this',
    title: 'Four cohorts, one split',
    body: 'Every coin is bucketed by which CMC list it appears in — gainers (price), most-visited (volume), or both. That cross-reference is the whole experiment.',
  },
  {
    target: 'g-outcomes',
    label: 'the core result',
    title: 'Median forward returns',
    body: 'Each cohort’s realized return. Watch the “measured 7d” column and the ⚠ — low coverage means the median is survivorship-biased. Gainers: −8.7%.',
  },
  {
    target: 'g-finding',
    label: 'plain english',
    title: 'What it actually means',
    body: 'Two takeaways: the “signal” cohort is basically one coin (too rare to test), and chasing gainers lost money even among the survivors.',
  },
  {
    target: 'g-regime',
    label: 'the caveat',
    title: 'One market regime',
    body: 'Every window was extreme fear. We don’t hide it — the effect may soften in a bull or neutral market. This is a study of one regime.',
  },
  {
    target: 'g-history',
    label: 'the audit trail',
    title: '36 snapshots, all replayable',
    body: 'Every 6 hours, each a git commit. Nothing here is modelled — regenerate every number from the committed database.',
  },
];

const SEEN_KEY = 'wick_guide_seen';

function clearHighlights() {
  document.querySelectorAll('.guide-highlight').forEach(el => el.classList.remove('guide-highlight'));
}

export function DashboardGuide() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const prevTarget = useRef<string | null>(null);

  // Decide whether to auto-open on first visit (client-only; avoids hydration mismatch).
  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem(SEEN_KEY) !== '1') setOpen(true);
    } catch { /* localStorage unavailable — just don't auto-open */ }
  }, []);

  // Scroll to + highlight the current step's section.
  useEffect(() => {
    if (!open) { clearHighlights(); return; }
    const el = document.getElementById(STEPS[step]!.target);
    clearHighlights();
    if (el) {
      el.classList.add('guide-highlight');
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      prevTarget.current = STEPS[step]!.target;
    }
    return () => { /* highlight cleared on next run / close */ };
  }, [open, step]);

  function markSeen() {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* noop */ }
  }

  function close() {
    clearHighlights();
    setOpen(false);
    markSeen();
  }

  function openFromStart() {
    setStep(0);
    setOpen(true);
  }

  if (!mounted) return null;

  // Collapsed state: a small reopen button.
  if (!open) {
    return (
      <button
        onClick={openFromStart}
        aria-label="Open guided tour"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-3 py-2 rounded-full bg-panel border border-border text-[11px] text-[#64748b] hover:text-[#e6edf3] hover:border-signal/50 transition-colors shadow-lg"
      >
        <span className="text-signal font-bold">?</span>
        <span className="uppercase tracking-wider">guide</span>
      </button>
    );
  }

  const s = STEPS[step]!;
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-x-0 bottom-5 z-40 px-4 pointer-events-none">
      <div className="mx-auto max-w-md pointer-events-auto rounded-lg border border-signal/30 bg-panel/95 backdrop-blur-sm shadow-2xl p-4 flex flex-col gap-3"
        style={{ animation: 'fadeUp 0.3s ease-out' }}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] uppercase tracking-widest text-signal font-bold">{s.label}</span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#64748b] font-mono">{step + 1}/{STEPS.length}</span>
            <button onClick={close} className="text-[10px] text-[#64748b] hover:text-[#e6edf3] uppercase tracking-wider transition-colors">skip ✕</button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <div className="text-sm font-bold text-[#e6edf3]">{s.title}</div>
          <div className="text-[11px] text-[#64748b] leading-relaxed">{s.body}</div>
        </div>

        {/* progress dots */}
        <div className="flex gap-1">
          {STEPS.map((_, i) => (
            <div key={i} className={`h-0.5 flex-1 rounded ${i <= step ? 'bg-signal' : 'bg-border'}`} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            onClick={() => setStep(step - 1)}
            disabled={isFirst}
            className="px-3 py-1.5 text-[11px] uppercase tracking-wider rounded border border-border text-[#64748b] enabled:hover:text-[#e6edf3] enabled:hover:border-[#64748b] disabled:opacity-30 transition-colors"
          >
            ← back
          </button>
          {isLast ? (
            <button onClick={close} className="px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded bg-signal text-[#0f1117] hover:bg-signal/85 transition-colors">
              done ✓
            </button>
          ) : (
            <button onClick={() => setStep(step + 1)} className="px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded bg-signal text-[#0f1117] hover:bg-signal/85 transition-colors">
              next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
