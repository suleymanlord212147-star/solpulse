"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, BarChart3, Filter, HelpCircle, X } from "lucide-react";

export const PULSE_TOUR_KEY = "solpulse_tour_seen_v1";

export const PULSE_TOUR_STEPS = [
  {
    targetId: "tour-pulse-controls",
    title: "1. Filter Organic vs. Trending Flows",
    icon: Filter,
    accent: "text-cyan-400",
    body: "Switch between Trending Pools and Top Volume Pools, or toggle Organic Flow Only (70+) to filter out thin or wash-traded pairs.",
  },
  {
    targetId: "tour-pulse-table",
    title: "2. Read 1h Buy Pressure & Turnover",
    icon: Activity,
    accent: "text-emerald-400",
    body: "Click any Solana pool row to inspect its real-time buyer/seller ratio (Buys vs Sells) and 24h Volume-to-Liquidity turnover.",
  },
  {
    targetId: "tour-pulse-detail",
    title: "3. Inspect Candles, Heikin Ashi & Share",
    icon: BarChart3,
    accent: "text-purple-400",
    body: "Switch between Japanese Candles, Heikin Ashi, and Line charts, check Solana RPC Top-5 Holder %, and copy or share a live Market Brief.",
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function PulseGuideButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
      title="Open 3-step analytics walkthrough"
    >
      <HelpCircle className="h-3.5 w-3.5 text-cyan-400" /> Guide
    </button>
  );
}

export default function PulseGuideModal({
  open,
  step,
  onClose,
  onStepChange,
}: {
  open: boolean;
  step: number;
  onClose: () => void;
  onStepChange: (next: number) => void;
}) {
  const [rect, setRect] = useState<TargetRect | null>(null);

  const measure = useCallback(() => {
    if (!open || typeof window === "undefined") return;
    const el = document.getElementById(PULSE_TOUR_STEPS[step].targetId);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(measure, 80);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  if (!open) return null;

  const current = PULSE_TOUR_STEPS[step];
  const Icon = current.icon;
  const tooltipTop = rect ? Math.max(16, Math.min(rect.top + 16, window.innerHeight - 220)) : 120;
  const tooltipLeft = rect
    ? Math.max(16, Math.min(rect.left + 20, window.innerWidth - 380))
    : 24;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-cyan-400 transition-all duration-300"
          style={{
            top: rect.top - 5,
            left: rect.left - 5,
            width: rect.width + 10,
            height: rect.height + 10,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 28px rgba(34, 211, 238, 0.35)",
          }}
        />
      ) : (
        <div className="pointer-events-auto fixed inset-0 bg-slate-950/70" />
      )}

      <div
        className="pointer-events-auto fixed w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-cyan-400/60 bg-[#0b1222] p-4 shadow-2xl transition-all duration-300"
        style={{ top: tooltipTop, left: tooltipLeft }}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            Step {step + 1} / {PULSE_TOUR_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            Skip <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
            <Icon className={`h-4 w-4 ${current.accent}`} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{current.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{current.body}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
          <div className="flex gap-1.5">
            {PULSE_TOUR_STEPS.map((s, idx) => (
              <button
                key={s.targetId}
                type="button"
                onClick={() => onStepChange(idx)}
                aria-label={`Step ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? "w-5 bg-cyan-400" : "w-1.5 bg-slate-700"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => onStepChange(step - 1)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Back
              </button>
            )}
            {step < PULSE_TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => onStepChange(step + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Next <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Done <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
