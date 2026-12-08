import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { JsonLd } from "@/components/seo/JsonLd";
import YachtDetails from "@/components/user/YachtDetails";
import { userRoutes } from "@/constants/routes";
import { yachtShareDescription, yachtShareTitle } from "@/features/user/yachts/utils/yacht-share";
import { todayIn, toYachtDetails } from "@/features/user/yachts/utils/yacht-view";
import { pageMetadata } from "@/lib/page-metadata";
import { generateBreadcrumbSchema, generateYachtSchema } from "@/lib/seo-schema";
import { isApiError } from "@/services/http/api-error";
import { getYacht, listYachts, type YachtCard } from "@/services/user/yachts.service";

/** Only picks the first month shown; each API answer carries its own timezone. */
const FIRST_MONTH_TIMEZONE = "Asia/Kolkata";

/**
 * Catalogue content (not availability: the calendar and slots load fresh in the
 * browser) may be reused for a minute, so reopening a yacht does not wait on the
 * backend again.
 */
const CATALOGUE_CACHE = { revalidate: 60 };

/**
 * Rendered as ISR, like content pages, for the same minute as the catalogue
 * cache. A streamed response always starts with 200 (the loading.tsx above this
 * segment starts the stream), so only a page rendered in full before it is sent
 * can answer an unknown yacht with a real 404.
 */
export const revalidate = 60;

/** Yachts published after the build (or missed by it) are rendered on first visit. */
export const dynamicParams = true;

/**
 * The published yachts are prepared ahead; others on first visit. A backend
 * that is down or asleep (the API client gives up after 15 s) must not fail the
 * build: no yacht is prepared and each renders on its first visit instead.
 */
export async function generateStaticParams(): Promise<{ yachtId: string }[]> {
  try {
    return (await listYachts({ limit: 100 })).items.map(({ slug }) => ({ yachtId: slug }));
  } catch {
    return [];
  }
}

/**
 * Shared by the metadata and the page, so one visit fetches the yacht once. A
 * 404 (unknown, inactive or hidden yacht) shows the not-found page with a real
 * 404 status; called from `generateMetadata` it runs before the response
 * starts. Any other failure reaches error.tsx rather than inventing a page.
 */
const loadYacht = cache(async (slug: string) => {
  try {
    return await getYacht(slug, undefined, CATALOGUE_CACHE);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }
});

/** The share image comes from `opengraph-image.tsx` beside this page, never from expiring photo URLs. */
export async function generateMetadata({
  params,
}: PageProps<"/yachts/[yachtId]">): Promise<Metadata> {
  const { yachtId } = await params;
  const yacht = await loadYacht(yachtId);
  return pageMetadata({
    title: yachtShareTitle(yacht),
    description: yachtShareDescription(yacht),
    path: userRoutes.yacht(yacht.slug),
    image: null,
  });
}

/** The other yachts are a nice extra: losing them must not lose the page. */
async function loadRelated(): Promise<YachtCard[]> {
  try {
    return (await listYachts({ limit: 4 }, undefined, CATALOGUE_CACHE)).items;
  } catch {
    return [];
  }
}

// `yachtId` in the URL is the yacht's slug. Any other failure reaches error.tsx.
export default async function YachtDetailPage({ params }: PageProps<"/yachts/[yachtId]">) {
  const { yachtId } = await params;
  const [yacht, related] = await Promise.all([loadYacht(yachtId), loadRelated()]);

  return (
    <>
      <JsonLd
        id="yacht-schema"
        data={generateYachtSchema({
          slug: yacht.slug,
          name: yacht.name,
          description: yachtShareDescription(yacht),
          startingPriceMinor: yacht.starting_price,
          currency: yacht.currency,
        })}
      />
      <JsonLd
        id="yacht-breadcrumb-schema"
        data={generateBreadcrumbSchema([
          { name: "Home", url: userRoutes.home },
          { name: "Our Yachts", url: userRoutes.yachts },
          { name: yacht.name, url: userRoutes.yacht(yacht.slug) },
        ])}
      />
      <YachtDetails
        yacht={toYachtDetails(yacht, related)}
        initialMonth={todayIn(FIRST_MONTH_TIMEZONE).slice(0, 7)}
      />
    </>
  );
}
