# SolPulse — Solana DEX Liquidity Velocity, Buy Pressure & Organic Flow Analytics

**SolPulse** is a live Solana DEX microstructure analytics application that turns raw CoinGecko / GeckoTerminal pool metrics and Solana Mainnet RPC data into original, shareable market intelligence.

> **Track:** Analytics, Data & Media with CoinGecko Data (Long Tail Hackathon on Solana)

---

## Original Insights & Features

1. **Organic Flow Score (`0–100`) & Volume-to-Liquidity Turnover**
   - Separates healthy, liquid Solana DEX pools from thin or wash-traded pools by combining liquidity depth, `24h` volume-to-liquidity turnover ratio, transaction count, and pool age.
   - Includes a one-click **Organic Flow Only (70+)** filter and live search across symbols, pairs, and DEXs.

2. **Real-Time Buy / Sell Pressure (`5m / 1h / 24h`)**
   - Visualizes live buyer vs. seller transaction imbalance (`Buys` vs. `Sells`) and classifies each pool as **Strong Accumulation**, **Balanced Flow**, or **Distribution Pressure**.

3. **48-Hour Hourly OHLCV Price & Volume Microstructure Chart**
   - Dual-layer chart combining `48h` hourly closing price trend and bullish/bearish hourly volume bars for any selected pool.

4. **On-Chain Holder Concentration via Solana RPC**
   - Queries Solana Mainnet directly (`getTokenSupply` + `getTokenLargestAccounts`) to show **Top-5 Holder Concentration (%)** alongside live network **TPS**.

5. **Shareable Market Briefs**
   - Generates a ready-to-share **SolPulse DEX Brief** summarizing price, buy pressure, turnover, organic score, and RPC holder share (`Copy Brief` & `Share on X`).

---

## Screenshots

![SolPulse DEX Analytics Dashboard](docs/screenshots/solpulse-dashboard.png)
![SolPulse Top Volume & Organic Filter](docs/screenshots/solpulse-top.png)

---

## How CoinGecko API Is Used

All market queries run through cached Next.js server routes (`src/lib/coingecko.ts`) keeping keys private on the server:

- **Ecosystem Benchmarks (`/api/v3/simple/price`):** Live prices, 24h changes, and 24h volumes for `SOL`, `JUP`, `BONK`, `RAY`, and `JTO`.
- **Solana DEX Trending & Top Pools (`/api/v2/networks/solana/trending_pools` & `/pools`):** Live pool liquidity, `1h`/`24h` transaction counts (`buys`/`sells`), `1h`/`24h` volume, and pool creation timestamps powering the Organic Flow Score and Buy Pressure metrics.
- **48h Hourly OHLCV (`/api/v2/networks/solana/pools/{pool}/ohlcv/hour`):** Powers the interactive 48h price & volume chart.

---

## How Solana Is Used

Solana Mainnet RPC (`@solana/web3.js` in `src/lib/solana.ts`) provides live chain context:

- **Live Network Pulse (`getSlot` + `getRecentPerformanceSamples`):** Displays real-time Solana TPS in the header.
- **Top-5 Holder Concentration (`getTokenSupply` + `getTokenLargestAccounts`):** Measures supply concentration across the 5 largest accounts for any inspected pool's base token.

---

## Local Setup

```bash
git clone https://github.com/suleymanlord212147-star/solpulse.git
cd solpulse
npm install
cp .env.example .env.local
```

Add your optional CoinGecko API key in `.env.local` (works out of the box with public fallback or Analyst/Pro keys):

```env
COINGECKO_API_KEY=your_key_here
COINGECKO_API_TYPE=pro
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

Run locally:

```bash
npm run dev
# or
npm run build && npm run start
```

---

## Data Attribution

- Market & benchmark data: [Powered by CoinGecko API](https://www.coingecko.com/en/api)
- On-chain DEX pool & OHLCV data: [On-chain data provided by GeckoTerminal](https://www.geckoterminal.com)


---

## Latest Suite Upgrades (CoinGecko × Solana Intelligence Suite)
- **2D Liquidity vs. Organic Flow Matrix:** Interactive SVG scatter/bubble plot mapping pool liquidity (log scale) against Organic Flow Scores (`0–100`), with clickable pool selection.
- **DEX Liquidity Market Share & Live KPI Cards:** Real-time market share breakdown across Raydium, Orca, PumpSwap, and Meteora, plus live 24h volume, top organic pool, and top mover KPIs.
- **Animated Orderflow Pressure & 3-Tweet Media Thread Generator:** Live 1h Buy/Sell orderflow balance bar, one-click `.csv` export of filtered pools, and automated 3-tweet data analysis thread generation.
- **Cross-App Suite Links:** Deep links directly from any selected pool into [SolGuard](https://solguard-five.vercel.app/) (mint-preloaded) and [GeckoScout AI](https://geckoscout.vercel.app/).
