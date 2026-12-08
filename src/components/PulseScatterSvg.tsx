"use client";

import React from "react";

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

export default function PulseScatterSvg({
  pools,
  selectedAddress,
  onSelect,
}: {
  pools: ScatterPool[];
  selectedAddress: string | null;
  onSelect: (addr: string) => void;
}) {
  const width = 560;
  const height = 190;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const logLiqs = pools.map((p) => Math.log10(Math.max(1000, p.reserveUsd)));
  const minLog = Math.min(...logLiqs, 3.5);
  const maxLog = Math.max(...logLiqs, 6.5);
  const span = Math.max(0.5, maxLog - minLog);

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full">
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
                stroke="rgba(51,65,85,0.5)"
                strokeDasharray="3 3"
              />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 text-[9px]">
                {val}
              </text>
            </g>
          );
        })}

        {/* Safe Zone highlight (Organic >= 70) */}
        <rect
          x={padL}
          y={padT}
          width={innerW}
          height={(30 / 100) * innerH}
          fill="rgba(16, 185, 129, 0.06)"
        />
        <text x={padL + 6} y={padT + 11} className="fill-emerald-400/80 text-[9px] font-semibold">
          High Organic Zone (70+)
        </text>

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={height - 4} textAnchor="middle" className="fill-slate-400 text-[9px]">
          Pool Liquidity (Log Scale) →
        </text>

        {/* Pool bubbles */}
        {pools.map((p) => {
          const lx = Math.log10(Math.max(1000, p.reserveUsd));
          const x = padL + ((lx - minLog) / span) * innerW;
          const y = padT + innerH - (Math.min(100, Math.max(0, p.intelligence.organicScore)) / 100) * innerH;
          const isSelected = p.poolAddress === selectedAddress;
          const r = Math.min(11, Math.max(4.5, Math.log10(Math.max(1000, p.volume24hUsd)) - 2));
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
              className="cursor-pointer transition-transform hover:opacity-100"
            >
              {isSelected && (
                <circle
                  cx={x}
                  cy={y}
                  r={r + 5}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.5"
                  className="animate-pulse"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={fill}
                fillOpacity={isSelected ? 0.95 : 0.65}
                stroke={isSelected ? "#ffffff" : "#0f172a"}
                strokeWidth={isSelected ? 1.5 : 1}
              >
                <title>
                  {`${p.poolName} (${p.dex}) · Organic: ${p.intelligence.organicScore}/100 · Liq: $${Math.round(
                    p.reserveUsd
                  ).toLocaleString("en-US")}`}
                </title>
              </circle>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
