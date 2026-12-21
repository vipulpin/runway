import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Providers } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SkipLink } from "@/components/skip-link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
// Mono with tabular figures is used for every money amount, so digits line up in tables.
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// A display serif for titles and the headline number, so pages read like a bank statement.
const displaySerif = Instrument_Serif({
  variable: "--font-display-serif",
  subsets: ["latin"],
  weight: "400",
});

// Anonymous, cookieless traffic stats (docs/09 decision #9). Vercel sets VERCEL=1 when it builds
// the site, so nothing loads locally or in CI, where the analytics endpoints don't exist.
const onVercel = process.env.VERCEL === "1";

export const metadata: Metadata = {
  title: { default: "Runway: see if your money lasts through co-op", template: "%s · Runway" },
  description:
    "A money planner for co-op students in Canada: tuition, rent, co-op pay, tax refunds and student aid, term by term.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2ede3" },
    { media: "(prefers-color-scheme: dark)", color: "#14120f" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html> before React loads.
    <html lang="en-CA" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} ${displaySerif.variable} flex min-h-dvh flex-col`}>
        <Providers>
          <SkipLink />
          <SiteHeader />
          {/* tabIndex={-1} lets the skip link move keyboard focus here. */}
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <SiteFooter />
        </Providers>
        {onVercel ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
