import type { Metadata } from "next";

import { VerifyEmailPage } from "@/features/user/auth/components/verify-email-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Verify your email", robots: NO_INDEX };

export default function VerifyEmailRoute() {
  return <VerifyEmailPage />;
}
