import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "./components/theme-provider";
import NextTopLoader from "nextjs-toploader";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { PwaInstallBanner } from "./components/pwa-install-banner";
import { Toaster } from "sonner";
import { BrowserErrorReporter } from "@/app/components/monitoring/browser-error-reporter";
import { AppUpdater } from "@/app/components/pwa/app-updater";

// Local files avoid a Next 16.2.1 Turbopack crash when Google Fonts returns extensionless URLs.
const geist = localFont({
  src: "./fonts/geist-latin-wght-normal.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "100 900",
});

const plusJakarta = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/plus-jakarta-sans-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/plus-jakarta-sans-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-body",
  display: "swap",
  weight: "100 900",
});

const SITE_URL = "https://ventrapos.com";
const ADMIN_URL = "https://www.ventrapos.com/admin";
const OG_IMAGE = "/landing/ventra.jpg";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#003527" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  // ── Core ──
  title: {
    default: "VentraPOS — Run your store from one place",
    template: "%s | VentraPOS",
  },
  description:
    "Cloud POS and business operations for supermarkets, pharmacies, restaurants, and growing retailers. Manage sales, inventory, staff, and analytics — anywhere, on any device.",
  keywords: [
    "POS",
    "point of sale",
    "cloud POS",
    "retail POS",
    "inventory management",
    "sales analytics",
    "Ghana POS",
    "VentraPOS",
    "business operations",
    "restaurant POS",
    "pharmacy POS",
    "supermarket POS",
  ],
  authors: [{ name: "VentraPOS", url: SITE_URL }],
  creator: "VentraPOS",
  publisher: "VentraPOS",

  // ── Open Graph ──
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "VentraPOS",
    title: "VentraPOS — Run your store from one place",
    description:
      "Cloud POS and business operations for supermarkets, pharmacies, restaurants, and growing retailers.",
    images: [
      {
        url: OG_IMAGE,
        width: 1556,
        height: 750,
        alt: "VentraPOS dashboard — products, cart, and real-time inventory",
        type: "image/png",
      },
    ],
  },

  // ── Twitter ──
  twitter: {
    card: "summary_large_image",
    title: "VentraPOS — Run your store from one place",
    description:
      "Cloud POS for supermarkets, pharmacies, restaurants, and growing retailers.",
    images: [OG_IMAGE],
    creator: "@ventrapos",
  },

  // ── Robots ──
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // ── Icons ──
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },

  // ── Verification (placeholders — fill when ready) ──
  // verification: {
  //   google: "your-google-verification-code",
  // },

  // ── App ──
  applicationName: "VentraPOS",
  category: "Business",
  manifest: "/manifest.webmanifest",

  // ── Other ──
  other: {
    "theme-color": "#003527",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "platform-admin-url": ADMIN_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", "antialiased", plusJakarta.variable, inter.variable, "font-sans", geist.variable)}
    >
      <body className="min-h-full flex flex-col bg-background font-[family-name:var(--font-body)] text-foreground transition-colors">
        <AppUpdater />
        <NextTopLoader
          color="#006c49"
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px rgba(0,108,73,0.5),0 0 5px rgba(0,108,73,0.5)"
        />
        <ThemeProvider>{children}</ThemeProvider>
        <PwaInstallBanner />
        <BrowserErrorReporter />
        <Analytics />
        <SpeedInsights />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
