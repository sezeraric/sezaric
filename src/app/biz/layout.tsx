import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import "./biz.css";

const display = Fraunces({ variable: "--font-display-face", subsets: ["latin", "latin-ext"], display: "swap" });
const body = Nunito({ variable: "--font-body-face", subsets: ["latin", "latin-ext"], display: "swap" });

/**
 * A separate root layout: /biz shares nothing visual with the portfolio, and
 * must never be indexed.
 */
export const metadata: Metadata = {
  title: "biz",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  manifest: "/biz/manifest.webmanifest",
  appleWebApp: { capable: true, title: "biz", statusBarStyle: "default" },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  themeColor: "#fbf5ef",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function BizLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-svh">{children}</body>
    </html>
  );
}
