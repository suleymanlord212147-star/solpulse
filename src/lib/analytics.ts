export interface PoolAnalyticsInput {
  volume24hUsd: number;
  volume1hUsd: number;
  reserveUsd: number;
  buys1h: number;
  sells1h: number;
  buys24h: number;
  sells24h: number;
  priceChange1h: number;
  priceChange24h: number;
  poolCreatedAt: string | null;
}

export interface PoolIntelligence {
  buyPressure1hPct: number;
  buyPressure24hPct: number;
  turnoverRatio24h: number;
  organicScore: number;
  organicLabel: "Organic Flow" | "Elevated Velocity" | "Wash-Risk / Thin";
  momentumSignal: "Strong Accumulation" | "Balanced Flow" | "Distribution Pressure";
  poolAgeDays: number | null;
  insightSummary: string;
}

/**
 * Computes original DEX microstructure metrics from CoinGecko/GeckoTerminal pool data:
 * - Buy Pressure % across 1h and 24h windows
 * - 24h Volume-to-Liquidity Turnover Ratio (detects inorganic/wash trading vs healthy depth)
 * - Composite Organic Flow Score (0-100)
 */
export function computePoolIntelligence(input: PoolAnalyticsInput): PoolIntelligence {
  const total1hTx = input.buys1h + input.sells1h;
  const total24hTx = input.buys24h + input.sells24h;

  const buyPressure1hPct = total1hTx > 0 ? Math.round((input.buys1h / total1hTx) * 100) : 50;
  const buyPressure24hPct = total24hTx > 0 ? Math.round((input.buys24h / total24hTx) * 100) : 50;

  const turnoverRatio24h =
    input.reserveUsd > 0 ? Number((input.volume24hUsd / input.reserveUsd).toFixed(2)) : 0;

  const poolAgeDays = input.poolCreatedAt
    ? Math.max(0, Math.floor((Date.now() - new Date(input.poolCreatedAt).getTime()) / 86_400_000))
    : null;

  // Score organic flow health (0-100)
  let score = 85;
  if (input.reserveUsd < 25_000) score -= 30;
  else if (input.reserveUsd < 100_000) score -= 12;

  // Extreme turnover (>25x liquidity in 24h) or near-zero activity lowers organic confidence
  if (turnoverRatio24h > 25) score -= 28;
  else if (turnoverRatio24h > 12) score -= 12;
  else if (turnoverRatio24h < 0.05) score -= 15;

  if (total24hTx < 50) score -= 15;
  if (poolAgeDays !== null && poolAgeDays < 3) score -= 12;

  const organicScore = Math.max(5, Math.min(100, score));
  const organicLabel: PoolIntelligence["organicLabel"] =
    organicScore >= 70
      ? "Organic Flow"
      : organicScore >= 45
      ? "Elevated Velocity"
      : "Wash-Risk / Thin";

  const momentumSignal: PoolIntelligence["momentumSignal"] =
    buyPressure1hPct >= 56 && input.priceChange1h >= 0
      ? "Strong Accumulation"
      : buyPressure1hPct <= 44
      ? "Distribution Pressure"
      : "Balanced Flow";

  const insightSummary =
    `${momentumSignal} (${buyPressure1hPct}% 1h buys across ${total1hTx.toLocaleString("en-US")} txns) · ` +
    `24h turnover is ${turnoverRatio24h}x liquidity (${organicLabel}, ${organicScore}/100).`;

  return {
    buyPressure1hPct,
    buyPressure24hPct,
    turnoverRatio24h,
    organicScore,
    organicLabel,
    momentumSignal,
    poolAgeDays,
    insightSummary,
  };
}
