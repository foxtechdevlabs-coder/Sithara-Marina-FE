import type { Metadata } from "next";

import { VerifyEmailFailedPage } from "@/features/user/auth/components/verify-email-failed-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "We couldn’t send your email", robots: NO_INDEX };

export default function VerifyEmailFailedRoute() {
  return <VerifyEmailFailedPage />;
}
