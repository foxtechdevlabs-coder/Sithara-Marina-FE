import type { Metadata } from "next";

import SearchFilter from "@/components/user/SearchFilter";
import { parseFilters } from "@/components/user/yacht-search";
import { userRoutes } from "@/constants/routes";
import { pageMetadata } from "@/lib/page-metadata";
import { getYachtFilters } from "@/services/user/yachts.service";

/**
 * A filter tool with little text of its own, so it is kept out of search
 * results (the yachts it lists are indexed from /yachts); `follow` lets
 * crawlers still reach those yachts through it.
 */
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Find Your Yacht",
    description:
      "Find a Sithara Marina yacht by region, number of guests, duration, price range and yacht type, then see every yacht that fits your charter.",
    path: userRoutes.search,
  }),
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  // Without options the page still works, offering only "any" for each filter.
  const options = await getYachtFilters().catch(() => null);
  return <SearchFilter initialFilters={parseFilters(params)} options={options} />;
}
