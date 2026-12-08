import type { Metadata } from "next";

import { ForgotPasswordPage } from "@/features/user/auth/components/forgot-password-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Forgot your password", robots: NO_INDEX };

export default function ForgotPasswordRoute() {
  return <ForgotPasswordPage />;
}
