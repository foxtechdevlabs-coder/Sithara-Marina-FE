import type { Metadata } from "next";

import { BRAND_NAME } from "@/constants/brand";

export interface ShareImage {
  /** Root-relative (resolved against `metadataBase`) or absolute HTTPS. */
  url: string;
  /** The file's real pixel size: crawlers lay the card out from these. */
  width: number;
  height: number;
  alt: string;
}

/**
 * The site-wide share image. Its real size is 496×600 (portrait), so it is
 * declared as such; a 1200×630 replacement is still to be supplied.
 */
export const DEFAULT_SHARE_IMAGE: ShareImage = {
  url: "/images/home/hero-yacht-img.png",
  width: 496,
  height: 600,
  alt: `${BRAND_NAME} luxury yacht cruising Kerala backwaters`,
};

/** Open Graph fields every page needs. A page's `openGraph` replaces its parent's, it is not merged. */
export const OPEN_GRAPH_DEFAULTS = {
  type: "website",
  locale: "en_IN",
  siteName: BRAND_NAME,
} as const;

/** Twitter fields every page needs, for the same reason. No X account exists, so no site or creator. */
export const TWITTER_DEFAULTS = {
  card: "summary_large_image",
} as const;

/**
 * For pages with nothing to rank (sign-in, password, email verification,
 * checkout): kept out of search results. These must stay crawlable in
 * robots.txt, or crawlers never read this tag.
 */
export const NO_INDEX = { index: false, follow: false } as const;

interface PageMetadataInput {
  /** The page title; the root layout's template adds " | Sithara Marina". */
  title: string;
  /** Omitted when the page has none of its own, so nothing is invented. */
  description?: string;
  /** Root-relative path of the page: its canonical and `og:url`. */
  path: string;
  /**
   * The share image. `null` when the route segment provides one through the
   * `opengraph-image` file convention, which takes priority over this object.
   */
  image?: ShareImage | null;
}

/**
 * Complete page metadata: title, description, a self-referencing canonical and
 * matching `og:url`, and full Open Graph and Twitter objects (including the
 * shared defaults that a page-level `openGraph` would otherwise drop).
 */
export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_SHARE_IMAGE,
}: PageMetadataInput): Metadata {
  const shareTitle = `${title} | ${BRAND_NAME}`;
  const text = description ? { description } : {};

  return {
    title,
    ...text,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_DEFAULTS,
      title: shareTitle,
      ...text,
      url: path,
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      ...TWITTER_DEFAULTS,
      title: shareTitle,
      ...text,
      ...(image ? { images: [{ url: image.url, alt: image.alt }] } : {}),
    },
  };
}
