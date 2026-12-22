import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Inline scripts stay allowed: Next.js writes page data into them, and pages
 * built ahead of time can't carry a fresh nonce. Nothing loads from elsewhere.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // React needs eval for its error messages, in development only.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
      ],
    },
  ],
  // AGENTS.md is maintained by hand; stop `next dev` from writing to it.
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // One person's own pages, kept in their browser's memory only, for up to a
    // day. Every save clears them. KeepFresh, not this profile, reads them again
    // in the background once they are five minutes old.
    personal: { stale: 86_400, revalidate: 60, expire: 86_400 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
