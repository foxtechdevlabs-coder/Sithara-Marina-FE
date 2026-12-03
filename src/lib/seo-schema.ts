import { siteConfig } from "@/config/site";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface YachtSchemaData {
  id: string;
  name: string;
  description: string;
  image: string;
  ratePerDay?: number;
  lengthMetres?: number;
  guests?: number;
  suites?: number;
  area?: string;
}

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
    description: siteConfig.description,
    address: {
      "@type": "PostalAddress",
      ...siteConfig.address,
    },
    telephone: siteConfig.telephone,
    email: siteConfig.email,
    sameAs: [...siteConfig.sameAs],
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
 * Product/Service schema for individual yacht charters.
 */
export function generateYachtProductSchema(yacht: YachtSchemaData) {
  const yachtUrl = `${siteConfig.url}/yachts/${yacht.id}`;
  const imageUrl = yacht.image.startsWith("http") ? yacht.image : `${siteConfig.url}${yacht.image}`;

  return {
    "@context": "https://schema.org",
    "@type": ["Product", "Service"],
    "@id": `${yachtUrl}/#yacht`,
    name: `${yacht.name} — Luxury Yacht Charter`,
    description: yacht.description,
    url: yachtUrl,
    image: imageUrl,
    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },
    offers: yacht.ratePerDay
      ? {
          "@type": "Offer",
          price: yacht.ratePerDay,
          priceCurrency: "INR",
          priceValidUntil: "2027-12-31",
          availability: "https://schema.org/InStock",
          url: yachtUrl,
        }
      : undefined,
  };
}

/**
 * ItemList schema for fleet showcase.
 */
export function generateFleetItemListSchema(yachts: readonly YachtSchemaData[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Sithara Marina Luxury Fleet Collection",
    description: "Private luxury yachts and houseboats available for charter in Kerala and beyond.",
    itemListElement: yachts.map((yacht, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${siteConfig.url}/yachts/${yacht.id}`,
      name: yacht.name,
      description: yacht.description,
    })),
  };
}
