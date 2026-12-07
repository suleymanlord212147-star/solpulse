import { NextRequest, NextResponse } from "next/server";
import { getPoolOhlcv48h } from "@/lib/coingecko";
import { getTokenTopHolders } from "@/lib/solana";

export async function GET(req: NextRequest) {
  const pool = req.nextUrl.searchParams.get("pool")?.trim() || "";
  const mint = req.nextUrl.searchParams.get("mint")?.trim() || "";

  if (!pool || !mint) {
    return NextResponse.json({ error: "Missing pool or mint parameter." }, { status: 400 });
  }

  try {
    const [candles, concentration] = await Promise.all([
      getPoolOhlcv48h(pool),
      getTokenTopHolders(mint),
    ]);

    return NextResponse.json({
      pool,
      mint,
      candles,
      concentration,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load pool analytics.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
