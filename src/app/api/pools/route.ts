import { NextRequest, NextResponse } from "next/server";
import { getEcosystemBenchmarks, getSolanaDexPools } from "@/lib/coingecko";
import { getSolanaNetworkPulse } from "@/lib/solana";

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("mode") === "top" ? "top" : "trending";
  try {
    const [pools, benchmarks, network] = await Promise.all([
      getSolanaDexPools(mode),
      getEcosystemBenchmarks(),
      getSolanaNetworkPulse(),
    ]);

    return NextResponse.json({
      mode,
      pools,
      benchmarks,
      network,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load Solana DEX analytics.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
