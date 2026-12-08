import type { Metadata } from "next";

import { VerifyEmailPendingPage } from "@/features/user/auth/components/verify-email-pending-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Check your inbox", robots: NO_INDEX };

export default function VerifyEmailPendingRoute() {
  return <VerifyEmailPendingPage />;
}
