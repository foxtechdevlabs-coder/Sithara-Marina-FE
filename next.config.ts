import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/**
 * The live site's host (from NEXT_PUBLIC_SITE_URL), only on Vercel builds. Any
 * other host serving the same deployment (the *.vercel.app aliases, previews)
 * is then sent `noindex`, so search engines index one copy of the site. Unset
 * (local, e2e, or before the domain is configured), nothing is added.
 */
function canonicalHost(): string | null {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!process.env.VERCEL || !siteUrl) return null;
  try {
    return new URL(siteUrl).host;
  } catch {
    return null;
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Required environment variables are validated in src/app/layout.tsx, which is
// prerendered during `next build` (validating here would also run during
// `next typegen`, which loads this file with the production-build phase).
const nextConfig: NextConfig = {
  typedRoutes: true,
  poweredByHeader: false,
  images: {
    // 75 is the default; 90 keeps the large decorative photos visually lossless
    // while still serving them resized as AVIF/WebP instead of multi-MB PNGs.
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  /**
   * The client chose the non-www address: once NEXT_PUBLIC_SITE_URL names it,
   * requests to its www. twin are sent there permanently (one indexed host).
   */
  async redirects() {
    const host = canonicalHost();
    if (!host || host.startsWith("www.")) return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host" as const, value: `www.${host}` }],
        destination: `https://${host}/:path*`,
        permanent: true,
      },
    ];
  },
  async headers() {
    const host = canonicalHost();
    return [
      { source: "/:path*", headers: securityHeaders },
      // Indexing precaution for the admin area. Not an access control.
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      ...(host
        ? [
            {
              source: "/:path*",
              missing: [{ type: "host" as const, value: `^${escapeRegExp(host)}$` }],
              headers: [{ key: "X-Robots-Tag", value: "noindex" }],
            },
          ]
        : []),
    ];
  },
};

export default nextConfig;
