import { Connection, PublicKey } from "@solana/web3.js";
import { getCached, setCached } from "./cache";

const DEFAULT_RPC = "https://api.mainnet-beta.solana.com";

function getConnection(): Connection {
  return new Connection(process.env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC, "confirmed");
}

export interface NetworkPulse {
  slot: number | null;
  tps: number | null;
}

export async function getSolanaNetworkPulse(): Promise<NetworkPulse> {
  const cached = getCached<NetworkPulse>("sol:pulse");
  if (cached) return cached;

  try {
    const conn = getConnection();
    const [slot, samples] = await Promise.all([
      conn.getSlot(),
      conn.getRecentPerformanceSamples(1),
    ]);
    const s = samples[0];
    const tps =
      s && Number(s.samplePeriodSecs) > 0
        ? Math.round(Number(s.numTransactions) / Number(s.samplePeriodSecs))
        : null;

    const pulse = { slot: Number(slot), tps };
    setCached("sol:pulse", pulse, 20_000);
    return pulse;
  } catch {
    return { slot: null, tps: null };
  }
}

export interface TokenConcentration {
  mint: string;
  totalSupply: number | null;
  top5HolderPct: number | null;
  topHolders: Array<{ address: string; uiAmount: number; pct: number }>;
}

export async function getTokenTopHolders(mintAddress: string): Promise<TokenConcentration> {
  const clean = mintAddress.trim();
  const cacheKey = `sol:conc:${clean}`;
  const cached = getCached<TokenConcentration>(cacheKey);
  if (cached) return cached;

  try {
    const conn = getConnection();
    const mintPubkey = new PublicKey(clean);
    const [supplyRes, largestRes] = await Promise.all([
      conn.getTokenSupply(mintPubkey),
      conn.getTokenLargestAccounts(mintPubkey),
    ]);

    const totalSupply = supplyRes.value.uiAmount ?? null;
    const top5 = largestRes.value.slice(0, 5).map((acc) => {
      const uiAmount = acc.uiAmount ?? 0;
      const pct = totalSupply && totalSupply > 0 ? Number(((uiAmount / totalSupply) * 100).toFixed(2)) : 0;
      return {
        address: acc.address.toBase58(),
        uiAmount,
        pct,
      };
    });

    const top5HolderPct =
      totalSupply && totalSupply > 0
        ? Number(top5.reduce((sum, h) => sum + h.pct, 0).toFixed(2))
        : null;

    const result: TokenConcentration = {
      mint: clean,
      totalSupply,
      top5HolderPct,
      topHolders: top5,
    };
    setCached(cacheKey, result, 90_000);
    return result;
  } catch {
    return { mint: clean, totalSupply: null, top5HolderPct: null, topHolders: [] };
  }
}
