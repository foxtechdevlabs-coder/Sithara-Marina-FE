import type { MetadataRoute } from "next";

import { SITE_URL } from "@/config/site";

/**
 * Private areas no crawler needs to fetch. Sign-in, password, email-verification
 * and checkout pages are deliberately NOT listed: they carry a `noindex` tag
 * (`NO_INDEX` in page-metadata.ts), which crawlers only see when they may fetch
 * the page; a URL blocked here can still be indexed from links, without a snippet.
 */
const PRIVATE_PATHS = ["/admin", "/admin/*", "/account", "/account/*", "/*/availability"];

/**
 * Technical crawler directive file conforming to Next.js App Router standards.
 * Allows legitimate search engines and Generative Engine bots (SearchGPT, Perplexity, etc.)
 * while blocking the administrative and account areas.
 */
/**
 * Fetched with query strings that pages need to render: optimized images
 * (/_next/image?…), versioned scripts and icons (/icon.svg?…), and yacht share
 * images (/yachts/{slug}/opengraph-image-…?<hash>). Each of these rules is
 * longer than `/*?*`, so it wins over it (the longest matching rule applies).
 */
const RENDER_ASSETS = ["/_next/", "/icon.svg", "/apple-icon.png", "/yachts/*/opengraph-image"];

/**
 * `/*?*` spares crawl budget on the endless filter, sort and page combinations
 * (/yachts?…, /search?…) and preselect links (/plan-your-charter?yacht=…),
 * whose canonicals already point at the clean URL.
 */
const RULES = {
  allow: ["/", ...RENDER_ASSETS],
  disallow: [...PRIVATE_PATHS, "/*?*"],
};

/**
 * Technical crawler directive file conforming to Next.js App Router standards.
 * Allows legitimate search engines and Generative Engine bots (SearchGPT, Perplexity, etc.)
 * while blocking the administrative and account areas.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Every other crawler, link-preview bots (X, LinkedIn, …) included.
      { userAgent: "*", ...RULES },
      // The major search and AI crawlers, named so they are explicitly welcome.
      // A crawler follows only its own group, so it carries the same rules.
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "Applebot",
          "GPTBot",
          "PerplexityBot",
          "ClaudeBot",
          "Google-Extended",
          "CCBot",
        ],
        ...RULES,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
