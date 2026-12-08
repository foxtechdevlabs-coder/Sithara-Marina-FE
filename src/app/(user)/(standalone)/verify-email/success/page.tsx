import type { Metadata } from "next";

import { VerifyEmailSuccessPage } from "@/features/user/auth/components/verify-email-success-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Email verified", robots: NO_INDEX };

export default function VerifyEmailSuccessRoute() {
  return <VerifyEmailSuccessPage />;
}
