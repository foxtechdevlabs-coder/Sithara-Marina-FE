import type { MetadataRoute } from "next";

import { SITE_URL } from "@/config/site";

/**
 * Technical crawler directive file conforming to Next.js App Router standards.
 * Allows legitimate search engines and Generative Engine bots (SearchGPT, Perplexity, etc.)
 * while blocking administrative, authentication, and checkout routes.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Kept for unnamed crawlers: `/*?*` spares crawl budget on the endless
      // filter, sort and page combinations (/yachts?…, /search?…) and
      // preselect links (/plan-your-charter?yacht=…), whose canonicals already
      // point at the clean URL.
      {
        userAgent: "*",
        // Link-preview crawlers (X, LinkedIn, …) fall under this group. Yacht
        // share images are served at /yachts/{slug}/opengraph-image-…?<hash>;
        // this longer rule outranks `/*?*` for those images only.
        allow: ["/", "/yachts/*/opengraph-image"],
        disallow: [
          "/admin",
          "/admin/*",
          "/checkout",
          "/checkout/*",
          "/login",
          "/register",
          "/account",
          "/account/*",
          "/*?*",
          "/*/availability",
        ],
      },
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
        allow: ["/", "/yachts", "/yachts/*", "/plan-your-charter"],
        disallow: [
          "/admin",
          "/admin/*",
          "/checkout",
          "/checkout/*",
          "/login",
          "/register",
          "/account",
          "/account/*",
          "/*/availability",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
