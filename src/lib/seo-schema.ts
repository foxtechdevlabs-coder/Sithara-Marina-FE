import { siteConfig } from "@/config/site";
import { DEFAULT_SHARE_IMAGE } from "@/lib/page-metadata";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface YachtSchemaData {
  /** The yacht's URL segment: its page is `/yachts/{slug}`. */
  slug: string;
  name: string;
  description: string;
  /** The starting price the page shows, in minor units (paise); null when none is published. */
  startingPriceMinor: number | null;
  currency: string;
}

export interface FleetListItem {
  slug: string;
  name: string;
}

/** Absolute URL of a yacht's page, the same as its canonical. */
const yachtUrl = (slug: string) => `${siteConfig.url}/yachts/${encodeURIComponent(slug)}`;

/**
 * The business (LocalBusiness, a kind of Organization) with only the
 * client-approved details: no ratings, prices, opening hours or coordinates.
 */
export function generateLocalBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: siteConfig.logo,
    image: new URL(DEFAULT_SHARE_IMAGE.url, siteConfig.url).href,
    description: siteConfig.description,
    address: {
      "@type": "PostalAddress",
      ...siteConfig.address,
    },
    telephone: siteConfig.telephone,
    email: siteConfig.email,
    sameAs: [...siteConfig.sameAs],
    areaServed: { "@type": "City", name: siteConfig.address.addressLocality },
    makesOffer: {
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: siteConfig.serviceType,
        serviceType: siteConfig.serviceType,
        areaServed: { "@type": "City", name: siteConfig.address.addressLocality },
      },
    },
  };
}

/**
 * The website itself, which Google reads for the site name shown in results.
 * No SearchAction: Google retired the sitelinks search box in 2024.
 */
export function generateWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: `${siteConfig.url}/`,
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
  };
}

/**
 * FAQPage schema for high-ranking AI Overviews, Perplexity citations, and Google rich results,
 * from the published FAQs (GET /content/faqs) so it always matches the page.
 */
export function generateFaqSchema(items: readonly FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

/**
 * BreadcrumbList schema for structured crawl paths.
 */
export function generateBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${siteConfig.url}${item.url}`,
    })),
  };
}

/**
 * A yacht charter, from the yacht's own data only. With a published starting
 * price it is a Product with that price as its Offer (the same "from" price the
 * page shows, so the markup matches the page); without one it is a Service,
 * since Google treats a Product with no offer as an invalid item. No image: the
 * backend's photo links expire after an hour, and no availability is claimed.
 */
export function generateYachtSchema(yacht: YachtSchemaData) {
  const url = yachtUrl(yacht.slug);
  const base = {
    "@context": "https://schema.org",
    "@id": `${url}#yacht`,
    name: `${yacht.name} Yacht Charter`,
    description: yacht.description,
    url,
    brand: { "@type": "Brand", name: siteConfig.name },
  };

  if (yacht.startingPriceMinor === null || yacht.startingPriceMinor <= 0) {
    return {
      ...base,
      "@type": "Service",
      serviceType: siteConfig.serviceType,
      provider: { "@type": "LocalBusiness", name: siteConfig.name, url: siteConfig.url },
      areaServed: siteConfig.address.addressLocality,
    };
  }

  return {
    ...base,
    "@type": "Product",
    offers: {
      "@type": "Offer",
      price: (yacht.startingPriceMinor / 100).toFixed(2),
      priceCurrency: yacht.currency,
      url,
      seller: { "@type": "Organization", name: siteConfig.name },
    },
  };
}

/** The published fleet, in catalogue order, each item linking to its yacht page. */
export function generateFleetItemListSchema(yachts: readonly FleetListItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${siteConfig.name} yachts for charter`,
    numberOfItems: yachts.length,
    itemListElement: yachts.map((yacht, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: yachtUrl(yacht.slug),
      name: yacht.name,
    })),
  };
}
