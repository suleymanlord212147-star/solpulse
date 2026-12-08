"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Filter,
  RefreshCw,
  Share2,
  Zap,
} from "lucide-react";
import PoolChart, { type CandlePoint, type ChartMode } from "@/components/PoolChart";
import PulseGuideModal, { PULSE_TOUR_KEY, PulseGuideButton } from "@/components/PulseGuideModal";
import PulseScatterSvg from "@/components/PulseScatterSvg";

interface PoolRow {
  poolAddress: string;
  poolName: string;
  dex: string;
  baseMint: string;
  baseSymbol: string;
  baseName: string;
  imageUrl: string | null;
  priceUsd: number;
  fdvUsd: number | null;
  reserveUsd: number;
  volume1hUsd: number;
  volume24hUsd: number;
  priceChange1h: number;
  priceChange24h: number;
  buys1h: number;
  sells1h: number;
  buys24h: number;
  sells24h: number;
  intelligence: {
    buyPressure1hPct: number;
    buyPressure24hPct: number;
    turnoverRatio24h: number;
    organicScore: number;
    organicLabel: "Organic Flow" | "Elevated Velocity" | "Wash-Risk / Thin";
    momentumSignal: "Strong Accumulation" | "Balanced Flow" | "Distribution Pressure";
    poolAgeDays: number | null;
    insightSummary: string;
  };
}

interface PoolsResponse {
  mode: "trending" | "top";
  pools: PoolRow[];
  benchmarks: Array<{
    id: string;
    symbol: string;
    priceUsd: number;
    change24h: number;
    volume24h: number;
  }>;
  network: { slot: number | null; tps: number | null };
  fetchedAt: string;
  error?: string;
}

interface PoolDetailResponse {
  candles: CandlePoint[];
  concentration: {
    totalSupply: number | null;
    top5HolderPct: number | null;
    topHolders: Array<{ address: string; uiAmount: number; pct: number }>;
  };
}

function fmtUsd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  return `$${v.toFixed(6)}`;
}

export default function HomePage() {
  const [mode, setMode] = useState<"trending" | "top">("trending");
  const [organicOnly, setOrganicOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PoolsResponse | null>(null);
  const [selectedPool, setSelectedPool] = useState<PoolRow | null>(null);
  const [detail, setDetail] = useState<PoolDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [chartMode, setChartMode] = useState<ChartMode>("candles");
  const [copied, setCopied] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (!window.localStorage.getItem(PULSE_TOUR_KEY)) {
        setTourOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function closeTour() {
    setTourOpen(false);
    setTourStep(0);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(PULSE_TOUR_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    }
  }

  const loadPools = useCallback(async (targetMode: "trending" | "top") => {
    setLoading(true);
    try {
      const res = await fetch(`/api/pools?mode=${targetMode}`);
      const json = (await res.json()) as PoolsResponse;
      if (res.ok) {
        setData(json);
        setSelectedPool((prev) => {
          if (prev) {
            const match = json.pools.find((p) => p.poolAddress === prev.poolAddress);
            if (match) return match;
          }
          return json.pools[0] || null;
        });
      }
    } catch {
      // Keep previous state on transient network failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPools(mode);
    const timer = setInterval(() => loadPools(mode), 30_000);
    return () => clearInterval(timer);
  }, [mode, loadPools]);

  useEffect(() => {
    if (!selectedPool) return;
    setDetailLoading(true);
    fetch(
      `/api/pool-detail?pool=${encodeURIComponent(selectedPool.poolAddress)}&mint=${encodeURIComponent(
        selectedPool.baseMint
      )}`
    )
      .then((r) => r.json())
      .then((json: PoolDetailResponse) => setDetail(json))
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  }, [selectedPool]);

  const filteredPools = useMemo(() => {
    const list = data?.pools || [];
    return list.filter((p) => {
      if (organicOnly && p.intelligence.organicScore < 70) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.baseSymbol.toLowerCase().includes(q) ||
        p.poolName.toLowerCase().includes(q) ||
        p.dex.toLowerCase().includes(q)
      );
    });
  }, [data, organicOnly, search]);

  function buildShareBrief(pool: PoolRow): string {
    const conc =
      detail?.concentration.top5HolderPct !== null && detail?.concentration.top5HolderPct !== undefined
        ? ` | Top-5 Holders: ${detail.concentration.top5HolderPct}%`
        : "";
    return [
      `SolPulse DEX Brief: ${pool.poolName} (${pool.dex})`,
      `Price: ${fmtUsd(pool.priceUsd)} (${pool.priceChange24h >= 0 ? "+" : ""}${pool.priceChange24h.toFixed(1)}% 24h)`,
      `Signal: ${pool.intelligence.momentumSignal} (${pool.intelligence.buyPressure1hPct}% 1h buys)`,
      `Liquidity: ${fmtUsd(pool.reserveUsd)} | 24h Vol: ${fmtUsd(pool.volume24hUsd)} (${pool.intelligence.turnoverRatio24h}x turnover)`,
      `Organic Flow Score: ${pool.intelligence.organicScore}/100 (${pool.intelligence.organicLabel})${conc}`,
      `Data via CoinGecko API & GeckoTerminal`,
    ].join("\n");
  }

  function copyBrief() {
    if (!selectedPool) return;
    navigator.clipboard.writeText(buildShareBrief(selectedPool));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const [copiedThread, setCopiedThread] = useState(false);

  function copyMediaThread() {
    if (!selectedPool) return;
    const conc =
      detail?.concentration?.top5HolderPct !== null &&
      detail?.concentration?.top5HolderPct !== undefined
        ? `${detail.concentration.top5HolderPct.toFixed(1)}% Top-5 holder share`
        : "live Solana RPC checked";
    const thread = [
      `1/3 🔬 Solana DEX Microstructure Alert: ${selectedPool.poolName} on ${selectedPool.dex}`,
      `Organic Flow Score: ${selectedPool.intelligence.organicScore}/100 (${selectedPool.intelligence.organicLabel})`,
      `Price: $${selectedPool.priceUsd < 0.01 ? selectedPool.priceUsd.toFixed(6) : selectedPool.priceUsd.toFixed(4)} (${selectedPool.priceChange24h >= 0 ? "+" : ""}${selectedPool.priceChange24h.toFixed(1)}% 24h)`,
      ``,
      `2/3 📊 Order Flow & Liquidity Depth`,
      `• 1h Buy Pressure: ${selectedPool.intelligence.buyPressure1hPct.toFixed(0)}% (${selectedPool.buys1h} buys vs ${selectedPool.sells1h} sells)`,
      `• Pool Liquidity: ${fmtUsd(selectedPool.reserveUsd)} | 24h Vol: ${fmtUsd(selectedPool.volume24hUsd)}`,
      `• Turnover Ratio: ${selectedPool.intelligence.turnoverRatio24h}x`,
      ``,
      `3/3 🛡️ On-Chain Verification & Verdict`,
      `• Solana RPC Concentration: ${conc}`,
      `• Signal: ${selectedPool.intelligence.momentumSignal}`,
      `Analyzed live via SolPulse · Powered by CoinGecko API & GeckoTerminal`,
    ].join("\n");
    navigator.clipboard.writeText(thread);
    setCopiedThread(true);
    setTimeout(() => setCopiedThread(false), 2500);
  }

  function shareOnX() {
    if (!selectedPool) return;
    const text = encodeURIComponent(buildShareBrief(selectedPool));
    window.open(`https://x.com/intent/tweet?text=${text}`, "_blank", "noopener,noreferrer");
  }

  const kpiStats = useMemo(() => {
    if (filteredPools.length === 0) return null;
    const totalVol24h = filteredPools.reduce((sum, p) => sum + (p.volume24hUsd || 0), 0);
    const totalLiq = filteredPools.reduce((sum, p) => sum + (p.reserveUsd || 0), 0);
    const topOrganic = [...filteredPools].sort(
      (a, b) => b.intelligence.organicScore - a.intelligence.organicScore
    )[0];
    const topGainer = [...filteredPools].sort((a, b) => b.priceChange24h - a.priceChange24h)[0];

    const byDex = new Map<string, number>();
    for (const p of filteredPools) {
      byDex.set(p.dex, (byDex.get(p.dex) || 0) + (p.reserveUsd || 0));
    }
    const dexShares = [...byDex.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([dex, liq]) => ({
        dex,
        liq,
        pct: totalLiq > 0 ? Math.round((liq / totalLiq) * 100) : 0,
      }));

    return { totalVol24h, totalLiq, topOrganic, topGainer, dexShares };
  }, [filteredPools]);

  function exportPoolsCsv() {
    if (filteredPools.length === 0 || typeof window === "undefined") return;
    const header = [
      "Pool",
      "DEX",
      "PriceUSD",
      "LiquidityUSD",
      "Volume24hUSD",
      "Change24hPct",
      "BuyPressure1hPct",
      "OrganicScore",
      "OrganicLabel",
    ].join(",");
    const rows = filteredPools.map((p) =>
      [
        `"${p.poolName.replace(/"/g, '""')}"`,
        `"${p.dex}"`,
        p.priceUsd,
        p.reserveUsd,
        p.volume24hUsd,
        p.priceChange24h,
        p.intelligence.buyPressure1hPct,
        p.intelligence.organicScore,
        `"${p.intelligence.organicLabel}"`,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `solpulse-${mode}-pools.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060913] text-slate-100">
      {/* Ambient Cyber Grid & Glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="cyber-grid-bg absolute inset-0 opacity-75" />
        <div className="animate-float-slow absolute -left-32 -top-28 h-96 w-96 rounded-full bg-cyan-500/12 blur-[120px]" />
        <div className="animate-float-slow absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-emerald-500/10 blur-[130px]" />
      </div>

      {/* Header */}
      <header className="border-b border-slate-800/80 bg-[#0a101f]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">SolPulse</h1>
                <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                  Solana DEX Microstructure Analytics
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Buy/sell pressure, liquidity turnover, organic flow scoring & RPC holder concentration
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {data?.network.tps !== null && data?.network.tps !== undefined && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Solana {data.network.tps.toLocaleString("en-US")} TPS
              </span>
            )}
            <button
              type="button"
              onClick={() => loadPools(mode)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh 30s
            </button>
            <PulseGuideButton
              onClick={() => {
                setTourStep(0);
                setTourOpen(true);
              }}
            />
          </div>
        </div>

        {/* Ecosystem Benchmark Ticker */}
        {data?.benchmarks && data.benchmarks.length > 0 && (
          <div className="border-t border-slate-800/60 bg-slate-950/60">
            <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-4 px-4 py-2 text-xs">
              <span className="font-semibold text-slate-400">Ecosystem Benchmarks (CoinGecko):</span>
              {data.benchmarks.map((b) => (
                <div key={b.id} className="flex items-center gap-1.5">
                  <span className="font-semibold text-white">{b.symbol}</span>
                  <span className="text-slate-300">{fmtUsd(b.priceUsd)}</span>
                  <span className={b.change24h >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {b.change24h >= 0 ? "+" : ""}
                    {b.change24h.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1680px] space-y-6 px-4 py-6">
        {/* Live Ecosystem KPI Summary */}
        {kpiStats && (
          <div className="animate-fade-up grid gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Tracked 24h Pool Volume
              </div>
              <div className="mt-1 text-xl font-bold text-white">
                {fmtUsd(kpiStats.totalVol24h)}
              </div>
              <div className="mt-0.5 text-xs text-cyan-300">
                Across {filteredPools.length} live Solana DEX pools
              </div>
            </div>

            <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Highest Organic Flow
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl font-bold text-emerald-300">
                  {kpiStats.topOrganic.intelligence.organicScore}/100
                </span>
                <span className="truncate text-xs text-slate-300">
                  {kpiStats.topOrganic.poolName}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                {kpiStats.topOrganic.dex} · {kpiStats.topOrganic.intelligence.organicLabel}
              </div>
            </div>

            <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/70 p-4 backdrop-blur">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Top 24h Mover
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-xl font-bold ${
                    kpiStats.topGainer.priceChange24h >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {kpiStats.topGainer.priceChange24h >= 0 ? "+" : ""}
                  {kpiStats.topGainer.priceChange24h.toFixed(1)}%
                </span>
                <span className="truncate text-xs text-slate-300">
                  {kpiStats.topGainer.poolName}
                </span>
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                1h Buy Pressure {kpiStats.topGainer.intelligence.buyPressure1hPct.toFixed(0)}%
              </div>
            </div>
          </div>
        )}

        {/* DEX Liquidity Distribution Bar */}
        {kpiStats && kpiStats.dexShares.length > 0 && (
          <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/65 p-4 backdrop-blur">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">DEX Liquidity Share (Live Filtered Pools)</span>
              <span className="text-slate-400">Total Liquidity: {fmtUsd(kpiStats.totalLiq)}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              {kpiStats.dexShares.map((d) => (
                <div key={d.dex} className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate font-medium text-slate-200">{d.dex}</span>
                    <span className="font-mono text-cyan-300">{d.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-700"
                      style={{ width: `${Math.max(4, d.pct)}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400">{fmtUsd(d.liq)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2D Liquidity vs Organic Flow Matrix */}
        {filteredPools.length > 0 && (
          <div className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/65 p-4 backdrop-blur">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-white">
                2D Liquidity vs. Organic Flow Matrix (Click Any Bubble)
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Organic (70+)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Elevated
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-400" /> Wash/Thin
                </span>
              </div>
            </div>
            <PulseScatterSvg
              pools={filteredPools}
              selectedAddress={selectedPool?.poolAddress || null}
              onSelect={(addr) => {
                const found = filteredPools.find((p) => p.poolAddress === addr);
                if (found) setSelectedPool(found);
              }}
            />
          </div>
        )}

        {/* Controls */}
        <div
          id="tour-pulse-controls"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("trending")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === "trending"
                  ? "bg-cyan-400 text-slate-950"
                  : "border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Trending Pools
            </button>
            <button
              type="button"
              onClick={() => setMode("top")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                mode === "top"
                  ? "bg-cyan-400 text-slate-950"
                  : "border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" /> Top Volume Pools
            </button>
            <button
              type="button"
              onClick={() => setOrganicOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                organicOnly
                  ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
              }`}
            >
              <Filter className="h-3.5 w-3.5" /> Organic Flow Only (70+)
            </button>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by symbol, pair, or DEX..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400 sm:w-56"
            />
            <button
              type="button"
              onClick={exportPoolsCsv}
              disabled={filteredPools.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-white disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-cyan-300" /> Export CSV
            </button>
          </div>
        </div>

        {/* Grid: Left Pool Table, Right Deep Microstructure Card */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Table */}
          <div
            id="tour-pulse-table"
            className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 lg:col-span-7"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Pool / DEX</th>
                    <th className="px-3 py-3 font-medium">Price / 24h</th>
                    <th className="px-3 py-3 font-medium">Liquidity / 24h Vol</th>
                    <th className="px-3 py-3 font-medium">1h Buy Pressure</th>
                    <th className="px-3 py-3 font-medium">Organic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredPools.map((p) => {
                    const selected = selectedPool?.poolAddress === p.poolAddress;
                    return (
                      <tr
                        key={p.poolAddress}
                        onClick={() => setSelectedPool(p)}
                        className={`cursor-pointer transition ${
                          selected ? "bg-cyan-500/10" : "hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-white">{p.poolName}</div>
                          <div className="text-[11px] text-slate-400">
                            {p.dex} · {p.intelligence.turnoverRatio24h}x turnover
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-medium text-white">{fmtUsd(p.priceUsd)}</div>
                          <div className={p.priceChange24h >= 0 ? "text-emerald-400" : "text-rose-400"}>
                            {p.priceChange24h >= 0 ? "+" : ""}
                            {p.priceChange24h.toFixed(1)}%
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-200">{fmtUsd(p.reserveUsd)}</div>
                          <div className="text-[11px] text-slate-400">{fmtUsd(p.volume24hUsd)}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="mb-1 flex justify-between text-[11px]">
                            <span className="text-emerald-300">{p.intelligence.buyPressure1hPct}%</span>
                            <span className="text-slate-500">
                              {p.buys1h}B/{p.sells1h}S
                            </span>
                          </div>
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-rose-500/40">
                            <div
                              className="h-full bg-emerald-400"
                              style={{ width: `${p.intelligence.buyPressure1hPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-lg px-2 py-0.5 font-semibold ${
                              p.intelligence.organicScore >= 70
                                ? "bg-emerald-500/15 text-emerald-300"
                                : p.intelligence.organicScore >= 45
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {p.intelligence.organicScore}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPools.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        {loading ? "Loading live Solana DEX pools..." : "No pools match your filter."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Panel: Selected Pool Deep Microstructure & Shareable Brief */}
          <div id="tour-pulse-detail" className="space-y-4 lg:col-span-5">
            {selectedPool ? (
              <div className="glass-panel animate-fade-up rounded-2xl border border-slate-800 bg-slate-900/75 p-5 backdrop-blur">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Pool Microstructure Brief · {selectedPool.dex}
                    </div>
                    <h2 className="mt-0.5 text-xl font-bold text-white">{selectedPool.poolName}</h2>
                    <p className="mt-1 text-xs text-slate-300">
                      {selectedPool.intelligence.insightSummary}
                    </p>
                  </div>
                  {/* Animated Organic Score Gauge */}
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                    <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        fill="none"
                        stroke="rgba(30,41,59,0.9)"
                        strokeWidth="5"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        fill="none"
                        stroke={
                          selectedPool.intelligence.organicScore >= 70
                            ? "#22d3ee"
                            : selectedPool.intelligence.organicScore >= 45
                            ? "#fbbf24"
                            : "#fb7185"
                        }
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={
                          2 *
                          Math.PI *
                          26 *
                          (1 - Math.min(100, Math.max(0, selectedPool.intelligence.organicScore)) / 100)
                        }
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-base font-bold leading-none text-cyan-300">
                        {selectedPool.intelligence.organicScore}
                      </span>
                      <span className="text-[8px] uppercase tracking-wider text-slate-400">ORGANIC</span>
                    </div>
                  </div>
                </div>

                {/* Live 1h Orderflow Pressure Bar */}
                <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-emerald-300">
                      1h Buys: {selectedPool.buys1h.toLocaleString("en-US")} ({selectedPool.intelligence.buyPressure1hPct.toFixed(0)}%)
                    </span>
                    <span className="font-medium text-rose-300">
                      Sells: {selectedPool.sells1h.toLocaleString("en-US")} ({(100 - selectedPool.intelligence.buyPressure1hPct).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="relative flex h-2 w-full overflow-hidden rounded-full bg-rose-500/40">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-700 ease-out"
                      style={{ width: `${Math.min(100, Math.max(0, selectedPool.intelligence.buyPressure1hPct))}%` }}
                    />
                  </div>
                </div>

                {/* 48h OHLCV & Volume Chart */}
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>48h OHLCV & Hourly Volume</span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          ["candles", "Candles"],
                          ["heikin", "Heikin Ashi"],
                          ["line", "Line"],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setChartMode(key)}
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold transition ${
                            chartMode === key
                              ? "bg-cyan-400 text-slate-950"
                              : "bg-slate-900 text-slate-300 hover:text-white"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <PoolChart candles={detail?.candles || []} mode={chartMode} />
                </div>

                {/* Metrics Grid */}
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">Momentum Signal</div>
                    <div className="mt-1 font-semibold text-white">
                      {selectedPool.intelligence.momentumSignal}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">Top-5 Holder Share (RPC)</div>
                    <div className="mt-1 font-semibold text-cyan-300">
                      {detail?.concentration.top5HolderPct !== null &&
                      detail?.concentration.top5HolderPct !== undefined
                        ? `${detail.concentration.top5HolderPct}% of supply`
                        : detailLoading
                        ? "Querying Solana..."
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">1h Volume / Buys vs Sells</div>
                    <div className="mt-1 font-semibold text-white">
                      {fmtUsd(selectedPool.volume1hUsd)} · {selectedPool.buys1h}B / {selectedPool.sells1h}S
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">Pool Age & Turnover</div>
                    <div className="mt-1 font-semibold text-white">
                      {selectedPool.intelligence.poolAgeDays !== null
                        ? `${selectedPool.intelligence.poolAgeDays}d old`
                        : "Active"}{" "}
                      · {selectedPool.intelligence.turnoverRatio24h}x
                    </div>
                  </div>
                </div>

                {/* Shareable Insight Actions */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={copyBrief}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy Brief"}
                  </button>
                  <button
                    type="button"
                    onClick={shareOnX}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
                  >
                    <Share2 className="h-3.5 w-3.5" /> Share on X
                  </button>
                  <a
                    href={`https://www.geckoterminal.com/solana/pools/${selectedPool.poolAddress}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
                  >
                    Pool <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <button
                  type="button"
                  onClick={copyMediaThread}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  {copiedThread ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedThread ? "Copied 3-Tweet Media Thread!" : "Generate & Copy 3-Tweet Media Thread"}
                </button>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <a
                    href={`https://solguard-five.vercel.app/?tab=token&mint=${encodeURIComponent(
                      selectedPool.baseMint
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-1.5 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    Audit in SolGuard <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="https://geckoscout.vercel.app/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-violet-500/30 bg-violet-500/10 py-1.5 text-[11px] font-medium text-violet-300 transition hover:bg-violet-500/20"
                  >
                    Ask GeckoScout AI <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
                Select any Solana DEX pool on the left to inspect its 48h chart, organic flow score, and Solana RPC holder concentration.
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-[#0a101f]/70 py-6">
        <div className="mx-auto flex max-w-[1680px] flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row">
          <p>SolPulse — Original Solana DEX microstructure & liquidity flow analytics. Not financial advice.</p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-emerald-400 hover:underline"
            >
              Powered by CoinGecko API
            </a>
            <a
              href="https://www.geckoterminal.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-cyan-400 hover:underline"
            >
              On-chain data provided by GeckoTerminal
            </a>
          </div>
        </div>
      </footer>

      <PulseGuideModal
        open={tourOpen}
        step={tourStep}
        onClose={closeTour}
        onStepChange={setTourStep}
      />
    </div>
  );
}
