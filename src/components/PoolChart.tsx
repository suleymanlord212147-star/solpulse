"use client";

import React, { useMemo } from "react";

export interface CandlePoint {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number;
}

export type ChartMode = "candles" | "heikin" | "line";

function computeHeikinAshi(candles: CandlePoint[]): CandlePoint[] {
  const out: CandlePoint[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const haOpen = i === 0 ? (c.open + c.close) / 2 : (out[i - 1].open + out[i - 1].close) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);
    out.push({
      timestamp: c.timestamp,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volumeUsd: c.volumeUsd,
    });
  }
  return out;
}

export default function PoolChart({
  candles,
  mode = "candles",
}: {
  candles: CandlePoint[];
  mode?: ChartMode;
}) {
  const series = useMemo(
    () => (mode === "heikin" ? computeHeikinAshi(candles) : candles),
    [candles, mode]
  );

  if (series.length < 2) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/60 text-xs text-slate-400">
        No 48h hourly OHLCV data available for this pool yet.
      </div>
    );
  }

  const w = 680;
  const h = 225;
  const priceH = 145;
  const volTop = 160;
  const volH = 48;

  const allLows = mode === "line" ? series.map((c) => c.close) : series.map((c) => c.low);
  const allHighs = mode === "line" ? series.map((c) => c.close) : series.map((c) => c.high);
  const minP = Math.min(...allLows);
  const maxP = Math.max(...allHighs);
  const pRange = maxP - minP || 1;
  const maxV = Math.max(...series.map((c) => c.volumeUsd), 1);

  const yOf = (price: number) => priceH - ((price - minP) / pRange) * (priceH - 22) - 8;
  const stepX = (w - 28) / Math.max(1, series.length - 1);
  const barW = Math.max(4, Math.min(10, stepX * 0.68));

  const linePts = series
    .map((c, i) => `${(14 + i * stepX).toFixed(1)},${yOf(c.close).toFixed(1)}`)
    .join(" ");

  const isPositive = series[series.length - 1].close >= series[0].close;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full">
      <line x1="12" y1={priceH + 6} x2={w - 12} y2={priceH + 6} stroke="#1e293b" strokeWidth="1" />

      {mode === "line" ? (
        <polyline
          fill="none"
          stroke={isPositive ? "#34d399" : "#fb7185"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePts}
        />
      ) : (
        series.map((c, i) => {
          const cx = 14 + i * stepX;
          const bull = c.close >= c.open;
          const color = bull ? "#34d399" : "#fb7185";
          const yHigh = yOf(c.high);
          const yLow = yOf(c.low);
          const yOpen = yOf(c.open);
          const yClose = yOf(c.close);
          const bodyTop = Math.min(yOpen, yClose);
          const bodyH = Math.max(2, Math.abs(yClose - yOpen));
          return (
            <g key={c.timestamp}>
              <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.4" />
              <rect
                x={cx - barW / 2}
                y={bodyTop}
                width={barW}
                height={bodyH}
                rx="1"
                fill={color}
              />
            </g>
          );
        })
      )}

      {series.map((c, i) => {
        const cx = 14 + i * stepX;
        const bh = Math.max(2, (c.volumeUsd / maxV) * volH);
        const y = volTop + (volH - bh);
        const bull = c.close >= c.open;
        return (
          <rect
            key={`v-${c.timestamp}`}
            x={cx - barW / 2}
            y={y}
            width={barW}
            height={bh}
            rx="1"
            fill={bull ? "rgba(52, 211, 153, 0.4)" : "rgba(251, 113, 133, 0.4)"}
          />
        );
      })}
    </svg>
  );
}
