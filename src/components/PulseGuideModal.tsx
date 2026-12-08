"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, BarChart3, Filter, GripHorizontal, HelpCircle, X } from "lucide-react";

export const PULSE_TOUR_KEY = "solpulse_tour_seen_v2";

export const PULSE_TOUR_STEPS = [
  {
    targetId: "tour-pulse-controls",
    placement: "below" as const,
    title: "1. Filter Flows, DEX Shares & Export CSV",
    icon: Filter,
    accent: "text-cyan-400",
    body: "Switch between Trending and Top Volume Pools, toggle Organic Flow Only (70+), inspect live KPIs, DEX Liquidity Share, the 2D Scatter Matrix, or click Export CSV.",
  },
  {
    targetId: "tour-pulse-table",
    placement: "right-outside" as const,
    title: "2. Read 1h Buy Pressure & Turnover",
    icon: Activity,
    accent: "text-emerald-400",
    body: "Click any Solana pool row (or any bubble in the 2D Matrix above) to inspect 1h buyer/seller pressure, 24h Volume-to-Liquidity turnover, and Organic Flow Score.",
  },
  {
    targetId: "tour-pulse-detail",
    placement: "left-outside" as const,
    title: "3. Charts, 3-Tweet Media Thread & Cross-App Audit",
    icon: BarChart3,
    accent: "text-purple-400",
    body: "Inspect the Organic Gauge, 1h Orderflow Bar, Candles/Heikin Ashi charts, Top-5 Holder %, generate a 3-Tweet Media Thread, or jump straight to Audit in SolGuard / GeckoScout AI.",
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
      title="Open 3-step draggable spotlight guide"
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
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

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
    setDragOffset({ x: 0, y: 0 });
    const t = setTimeout(measure, 80);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      setDragOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    };
    const onUp = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, dragStart]);

  if (!open) return null;

  const current = PULSE_TOUR_STEPS[step];
  const Icon = current.icon;
  const cardW = 360;
  const cardH = 215;

  let baseTop = 120;
  let baseLeft = 24;
  if (rect && typeof window !== "undefined") {
    if (current.placement === "below") {
      baseTop = Math.min(rect.top + rect.height + 14, window.innerHeight - cardH - 16);
      baseLeft = Math.max(16, Math.min(rect.left + 12, window.innerWidth - cardW - 16));
    } else if (current.placement === "right-outside") {
      const candidateRight = rect.left + rect.width + 18;
      baseLeft =
        candidateRight + cardW < window.innerWidth - 16
          ? candidateRight
          : Math.max(16, window.innerWidth - cardW - 20);
      baseTop = Math.max(88, Math.min(rect.top + 20, window.innerHeight - cardH - 16));
    } else {
      const candidateLeft = rect.left - cardW - 18;
      baseLeft =
        candidateLeft > 16 ? candidateLeft : Math.max(16, rect.left + 12);
      baseTop = Math.max(88, Math.min(rect.top + 20, window.innerHeight - cardH - 16));
    }
  }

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
        className="pointer-events-auto fixed w-[calc(100vw-2rem)] max-w-[360px] rounded-2xl border border-cyan-400/70 bg-[#0b1222] p-4 shadow-2xl"
        style={{
          top: baseTop + dragOffset.y,
          left: baseLeft + dragOffset.x,
        }}
      >
        <div
          onMouseDown={(e) => {
            setDragging(true);
            setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
          }}
          className="flex cursor-move select-none items-center justify-between border-b border-slate-800/80 pb-2"
          title="Drag to move"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            <GripHorizontal className="h-3 w-3" /> Step {step + 1} / {PULSE_TOUR_STEPS.length} · Drag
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
