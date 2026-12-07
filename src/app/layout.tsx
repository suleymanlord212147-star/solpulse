import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SolPulse — Solana DEX Liquidity Velocity, Buy Pressure & Organic Flow Analytics",
  description:
    "Original Solana DEX microstructure analytics: buy/sell pressure, volume-to-liquidity turnover, organic flow scoring, 48h OHLCV charts, and Solana RPC holder concentration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#060913] text-slate-100">{children}</body>
    </html>
  );
}
