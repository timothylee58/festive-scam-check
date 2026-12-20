import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Inter, Unbounded, Young_Serif } from "next/font/google";
import { DEFAULT_SEASON, SEASON_SCRIPT } from "@/lib/seasons";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["600", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: "400" });
// Only fetched by the browser in the season that uses them.
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: "700", preload: false });
const youngSerif = Young_Serif({ variable: "--font-young-serif", subsets: ["latin"], weight: "400", preload: false });

export const viewport: Viewport = { themeColor: "#efe5d0" };

export const metadata: Metadata = {
  title: "Festive Scam Check",
  description: "Upload a suspicious parcel SMS or gift-card email screenshot and get an instant scam verdict.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-season={DEFAULT_SEASON}
      // SEASON_SCRIPT changes data-season before React starts.
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} ${plexMono.variable} ${unbounded.variable} ${youngSerif.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SEASON_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
