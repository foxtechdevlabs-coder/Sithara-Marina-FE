import type { Metadata } from "next";

import { ResetPasswordForm } from "@/features/user/auth/components/reset-password-form";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Reset your password", robots: NO_INDEX };

export default function ResetPasswordRoute() {
  return <ResetPasswordForm />;
}
