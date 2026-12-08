"use client";

import React, { useState } from "react";

interface ScatterPool {
  poolAddress: string;
  poolName: string;
  dex: string;
  reserveUsd: number;
  volume24hUsd: number;
  intelligence: {
    organicScore: number;
    buyPressure1hPct: number;
  };
}

function fmtCompactUsd(val: number): string {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${Math.round(val)}`;
}

export default function PulseScatterSvg({
  pools,
  selectedAddress,
  onSelect,
}: {
  pools: ScatterPool[];
  selectedAddress: string | null;
  onSelect: (addr: string) => void;
}) {
  const [hovered, setHovered] = useState<ScatterPool | null>(null);

  const width = 960;
  const height = 240;
  const padL = 52;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const logLiqs = pools.map((p) => Math.log10(Math.max(1000, p.reserveUsd)));
  const minLog = Math.floor(Math.min(...logLiqs, 3.5) * 2) / 2;
  const maxLog = Math.ceil(Math.max(...logLiqs, 6.5) * 2) / 2;
  const span = Math.max(1, maxLog - minLog);

  const xTicks: number[] = [];
  for (let exp = Math.ceil(minLog); exp <= Math.floor(maxLog); exp++) {
    xTicks.push(exp);
  }

  return (
    <div className="relative w-full overflow-hidden">
      {hovered && (
        <div className="pointer-events-none absolute right-3 top-2 z-10 rounded-xl border border-cyan-500/40 bg-[#070b14]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur">
          <div className="font-bold text-white">
            {hovered.poolName} <span className="font-normal text-cyan-300">({hovered.dex})</span>
          </div>
          <div className="mt-0.5 flex gap-3 text-slate-300">
            <span>Organic: <strong className="text-emerald-300">{hovered.intelligence.organicScore}/100</strong></span>
            <span>Liq: <strong className="text-white">{fmtCompactUsd(hovered.reserveUsd)}</strong></span>
            <span>24h Vol: <strong className="text-white">{fmtCompactUsd(hovered.volume24hUsd)}</strong></span>
          </div>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="h-60 w-full select-none">
        {/* Safe Zone highlight (Organic >= 70) */}
        <rect
          x={padL}
          y={padT}
          width={innerW}
          height={(30 / 100) * innerH}
          fill="rgba(16, 185, 129, 0.07)"
        />
        <text x={padL + 10} y={padT + 14} className="fill-emerald-400/90 text-[11px] font-semibold">
          High Organic Zone (70+)
        </text>

        {/* Horizontal grid lines (Organic 25, 50, 75, 100) */}
        {[25, 50, 75, 100].map((val) => {
          const y = padT + innerH - (val / 100) * innerH;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(51,65,85,0.55)"
                strokeDasharray="3 3"
              />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[11px]">
                {val}
              </text>
            </g>
          );
        })}

        {/* Vertical liquidity grid lines */}
        {xTicks.map((exp) => {
          const x = padL + ((exp - minLog) / span) * innerW;
          const label = fmtCompactUsd(Math.pow(10, exp));
          return (
            <g key={exp}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + innerH}
                stroke="rgba(51,65,85,0.35)"
                strokeDasharray="3 3"
              />
              <text x={x} y={padT + innerH + 15} textAnchor="middle" className="fill-slate-400 text-[11px]">
                {label}
              </text>
            </g>
          );
        })}

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={height - 3} textAnchor="middle" className="fill-slate-500 text-[10px]">
          Pool Liquidity (Log Scale) →
        </text>

        {/* Pool bubbles */}
        {pools.map((p) => {
          const lx = Math.log10(Math.max(1000, p.reserveUsd));
          const x = padL + ((lx - minLog) / span) * innerW;
          const y = padT + innerH - (Math.min(100, Math.max(0, p.intelligence.organicScore)) / 100) * innerH;
          const isSelected = p.poolAddress === selectedAddress;
          const r = Math.min(13, Math.max(5.5, Math.log10(Math.max(1000, p.volume24hUsd)) - 1.5));
          const fill =
            p.intelligence.organicScore >= 70
              ? "#34d399"
              : p.intelligence.organicScore >= 45
              ? "#fbbf24"
              : "#fb7185";

          return (
            <g
              key={p.poolAddress}
              onClick={() => onSelect(p.poolAddress)}
              onMouseEnter={() => setHovered(p)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              {isSelected && (
                <>
                  <circle
                    cx={x}
                    cy={y}
                    r={r + 6}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="2"
                    className="animate-pulse"
                  />
                  <text
                    x={x}
                    y={y - r - 8}
                    textAnchor="middle"
                    className="fill-cyan-200 text-[11px] font-bold"
                  >
                    {p.poolName}
                  </text>
                </>
              )}
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={fill}
                fillOpacity={isSelected ? 0.95 : 0.72}
                stroke={isSelected ? "#ffffff" : "#0f172a"}
                strokeWidth={isSelected ? 2 : 1.2}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
