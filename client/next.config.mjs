import { randomUUID } from "node:crypto";
import withSerwistInit from "@serwist/next";

// Serwist (maintained successor of next-pwa) builds worker/sw.js into
// public/service-worker.js. The file name is kept from next-pwa so installed
// clients update their existing service worker registration in place.
const withSerwist = withSerwistInit({
  swSrc: "worker/sw.js",
  swDest: "public/service-worker.js",
  swUrl: "/service-worker.js",
  register: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
  // Precache the offline fallback page (pages/_offline.js).
  additionalPrecacheEntries: [{ url: "/_offline", revision: randomUUID() }],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // `next dev` uses Turbopack (the service worker is disabled in development);
  // `next build --webpack` is used for production because @serwist/next is a webpack plugin.
  turbopack: {},
};

export default withSerwist(nextConfig);
