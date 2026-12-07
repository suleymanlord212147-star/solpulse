import { computePoolIntelligence, type PoolIntelligence } from "./analytics";
import { getCached, setCached } from "./cache";

const PUBLIC_CG_BASE = "https://api.coingecko.com/api/v3";
const PRO_CG_BASE = "https://pro-api.coingecko.com/api/v3";
const GECKOTERMINAL_BASE = "https://api.geckoterminal.com/api/v2";

function getCoinGeckoConfig(): { baseUrl: string; headers: Record<string, string> } {
  const key = process.env.COINGECKO_API_KEY?.trim() || "";
  const type = (process.env.COINGECKO_API_TYPE?.trim() || "pro").toLowerCase();
  if (!key) return { baseUrl: PUBLIC_CG_BASE, headers: {} };
  if (type === "pro") {
    return { baseUrl: PRO_CG_BASE, headers: { "x-cg-pro-api-key": key } };
  }
  return { baseUrl: PUBLIC_CG_BASE, headers: { "x-cg-demo-api-key": key } };
}

export async function fetchCoinGecko<T>(path: string, ttlMs = 30_000): Promise<T> {
  const key = `cg:${path}`;
  const cached = getCached<T>(key);
  if (cached) return cached;

  const { baseUrl, headers } = getCoinGeckoConfig();
  const res = await fetch(`${baseUrl}${path}`, { headers: { Accept: "application/json", ...headers } });
  if (!res.ok && baseUrl !== PUBLIC_CG_BASE) {
    const fb = await fetch(`${PUBLIC_CG_BASE}${path}`, { headers: { Accept: "application/json" } });
    if (fb.ok) {
      const data = (await fb.json()) as T;
      setCached(key, data, ttlMs);
      return data;
    }
  }
  if (!res.ok) throw new Error(`CoinGecko API error (${res.status})`);
  const data = (await res.json()) as T;
  setCached(key, data, ttlMs);
  return data;
}

export async function fetchGeckoTerminal<T>(path: string, ttlMs = 25_000): Promise<T> {
  const key = `gt:${path}`;
  const cached = getCached<T>(key);
  if (cached) return cached;

  const res = await fetch(`${GECKOTERMINAL_BASE}${path}`, {
    headers: { Accept: "application/json;version=20230302" },
  });
  if (!res.ok) throw new Error(`GeckoTerminal API error (${res.status})`);
  const data = (await res.json()) as T;
  setCached(key, data, ttlMs);
  return data;
}

export interface EnrichedSolanaPool {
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
  poolCreatedAt: string | null;
  intelligence: PoolIntelligence;
}

interface GtPoolsResponse {
  data?: Array<{
    attributes?: {
      address?: string;
      name?: string;
      base_token_price_usd?: string;
      fdv_usd?: string;
      reserve_in_usd?: string;
      pool_created_at?: string;
      price_change_percentage?: { h1?: string; h24?: string };
      volume_usd?: { h1?: string; h24?: string };
      transactions?: {
        h1?: { buys?: number; sells?: number };
        h24?: { buys?: number; sells?: number };
      };
    };
    relationships?: {
      base_token?: { data?: { id?: string } };
      dex?: { data?: { id?: string } };
    };
  }>;
  included?: Array<{
    id?: string;
    attributes?: {
      address?: string;
      symbol?: string;
      name?: string;
      image_url?: string;
    };
  }>;
}

export async function getSolanaDexPools(mode: "trending" | "top"): Promise<EnrichedSolanaPool[]> {
  const endpoint =
    mode === "trending"
      ? "/networks/solana/trending_pools?include=base_token&page=1"
      : "/networks/solana/pools?include=base_token&page=1";

  const res = await fetchGeckoTerminal<GtPoolsResponse>(endpoint, 25_000);
  const tokens = new Map<
    string,
    { address: string; symbol: string; name: string; imageUrl: string | null }
  >();

  for (const item of res.included || []) {
    if (item.id && item.attributes?.address) {
      tokens.set(item.id, {
        address: item.attributes.address,
        symbol: item.attributes.symbol || "???",
        name: item.attributes.name || "Solana Token",
        imageUrl:
          item.attributes.image_url && !item.attributes.image_url.includes("missing.png")
            ? item.attributes.image_url
            : null,
      });
    }
  }

  const num = (v?: string | null) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const results: EnrichedSolanaPool[] = [];
  for (const p of res.data || []) {
    const attr = p.attributes;
    if (!attr?.address) continue;
    const baseId = p.relationships?.base_token?.data?.id || "";
    const token = tokens.get(baseId);
    if (!token) continue;

    const reserveUsd = num(attr.reserve_in_usd);
    const volume1hUsd = num(attr.volume_usd?.h1);
    const volume24hUsd = num(attr.volume_usd?.h24);
    const priceChange1h = num(attr.price_change_percentage?.h1);
    const priceChange24h = num(attr.price_change_percentage?.h24);
    const buys1h = attr.transactions?.h1?.buys ?? 0;
    const sells1h = attr.transactions?.h1?.sells ?? 0;
    const buys24h = attr.transactions?.h24?.buys ?? 0;
    const sells24h = attr.transactions?.h24?.sells ?? 0;
    const poolCreatedAt = attr.pool_created_at || null;

    const intelligence = computePoolIntelligence({
      volume24hUsd,
      volume1hUsd,
      reserveUsd,
      buys1h,
      sells1h,
      buys24h,
      sells24h,
      priceChange1h,
      priceChange24h,
      poolCreatedAt,
    });

    results.push({
      poolAddress: attr.address,
      poolName: attr.name || `${token.symbol}/SOL`,
      dex: p.relationships?.dex?.data?.id || "solana",
      baseMint: token.address,
      baseSymbol: token.symbol,
      baseName: token.name,
      imageUrl: token.imageUrl,
      priceUsd: num(attr.base_token_price_usd),
      fdvUsd: attr.fdv_usd ? num(attr.fdv_usd) : null,
      reserveUsd,
      volume1hUsd,
      volume24hUsd,
      priceChange1h,
      priceChange24h,
      buys1h,
      sells1h,
      buys24h,
      sells24h,
      poolCreatedAt,
      intelligence,
    });
  }

  return results.slice(0, 16);
}

export interface OhlcvCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number;
}

export async function getPoolOhlcv48h(poolAddress: string): Promise<OhlcvCandle[]> {
  try {
    const res = await fetchGeckoTerminal<{
      data?: { attributes?: { ohlcv_list?: Array<[number, number, number, number, number, number]> } };
    }>(`/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/hour?limit=48`, 30_000);

    const list = res.data?.attributes?.ohlcv_list || [];
    return list
      .map(([ts, open, high, low, close, volumeUsd]) => ({
        timestamp: ts * 1000,
        open,
        high,
        low,
        close,
        volumeUsd,
      }))
      .reverse();
  } catch {
    return [];
  }
}

export async function getEcosystemBenchmarks(): Promise<
  Array<{ id: string; symbol: string; priceUsd: number; change24h: number; volume24h: number }>
> {
  try {
    const ids = "solana,jupiter-exchange-solana,bonk,raydium,jito-governance-token";
    const data = await fetchCoinGecko<
      Record<string, { usd?: number; usd_24h_change?: number; usd_24h_vol?: number }>
    >(`/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true`, 30_000);

    const mapNames: Record<string, string> = {
      solana: "SOL",
      "jupiter-exchange-solana": "JUP",
      bonk: "BONK",
      raydium: "RAY",
      "jito-governance-token": "JTO",
    };

    return Object.entries(mapNames).map(([id, symbol]) => ({
      id,
      symbol,
      priceUsd: data[id]?.usd ?? 0,
      change24h: data[id]?.usd_24h_change ?? 0,
      volume24h: data[id]?.usd_24h_vol ?? 0,
    }));
  } catch {
    return [];
  }
}
