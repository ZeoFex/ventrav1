import type { NextConfig } from "next";

// next-pwa relies on webpack plugins, so production builds must run with
// `next build --webpack` on Next.js 16+ to emit `public/sw.js`.
const pwaDefaults = require("@ducanh2912/next-pwa");

/**
 * Freshness first: whenever the device is online, pages, page data, API calls and
 * un-hashed scripts/styles always come from the network, so a normal refresh shows
 * the latest deploy. Caches are only used offline, or for files whose names change
 * with every build (hashed /_next/static), fonts and images.
 */
const runtimeCaching = [
  // Built JS/CSS chunks have a content hash in their name, so a cached copy is never stale.
  {
    urlPattern: /\/_next\/static\/.+\.(?:js|css)$/i,
    handler: "CacheFirst",
    options: { cacheName: "next-static-hashed", expiration: { maxEntries: 256, maxAgeSeconds: 30 * 24 * 60 * 60 } },
  },
  // Page data, RSC payloads and API calls: never served from cache while online.
  {
    urlPattern: ({ request, url, sameOrigin }: { request: Request; url: URL; sameOrigin: boolean }) =>
      sameOrigin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/data/") || request.headers.get("RSC") === "1"),
    handler: "NetworkOnly",
  },
  // Page documents: network first with no timeout; the cached copy is only an offline fallback.
  {
    urlPattern: ({ request, sameOrigin }: { request: Request; sameOrigin: boolean }) =>
      sameOrigin && request.mode === "navigate",
    handler: "NetworkFirst",
    options: { cacheName: "pages-offline", expiration: { maxEntries: 64, maxAgeSeconds: 7 * 24 * 60 * 60 } },
  },
  // Any other script or stylesheet (no hash in the name): always ask the network first.
  {
    urlPattern: /\.(?:js|css)$/i,
    handler: "NetworkFirst",
    options: { cacheName: "assets-offline", expiration: { maxEntries: 64, maxAgeSeconds: 7 * 24 * 60 * 60 } },
  },
  // Keep the default rules for fonts, images, audio and video.
  ...pwaDefaults.runtimeCaching.filter((r: { options?: { cacheName?: string } }) =>
    ["google-fonts-webfonts", "google-fonts-stylesheets", "static-font-assets", "static-image-assets", "next-image", "static-audio-assets", "static-video-assets"].includes(
      r.options?.cacheName ?? "",
    ),
  ),
];

// next-pwa relies on webpack plugins, so production builds must run with
// `next build --webpack` on Next.js 16+ to emit `public/sw.js`.
const withPWA = pwaDefaults.default({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  // Default is true; with a redirecting start URL the SW install step can stall.
  // Our manifest `start_url` is `/` (stable document), so disable dynamic revision logic.
  dynamicStartUrl: false,
  cacheStartUrl: false,
  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,
  reloadOnOnline: true,
  workboxOptions: {
    // A new deploy's service worker takes over open tabs straight away and drops old caches.
    skipWaiting: true,
    clientsClaim: true,
    cleanupOutdatedCaches: true,
    runtimeCaching,
  },
});

const nextConfig: NextConfig = {
  // On Vercel, a client still running an older deploy does a full reload instead of mixing versions.
  deploymentId: process.env.VERCEL_DEPLOYMENT_ID,
  async redirects() {
    return [
      { source: "/legal/privacy", destination: "/privacy", permanent: true },
      { source: "/legal/terms", destination: "/terms", permanent: true },
      { source: "/legal", destination: "/terms", permanent: false },
      { source: "/refund-policy", destination: "/refunds", permanent: true },
    ];
  },
  async headers() {
    const noStore = [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }];
    return [
      // The browser must always re-check the service worker so new deploys are picked up.
      { source: "/sw.js", headers: noStore },
      { source: "/workbox-:hash.js", headers: noStore },
      { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  allowedDevOrigins: ["172.20.10.5", "localhost:3000", "admin.localhost:3000"],
  output: "standalone",
  turbopack: {},
  images: {
    // Known marketing/static hosts only. Dynamic product photos use <img> (CatalogProductImage)
    // so barcode/lookup/import URLs from arbitrary CDNs do not need listing here.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "pics.walgreens.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "utfs.io",
        pathname: "/**",
      },
    ],
  },
};

export default withPWA(nextConfig);
