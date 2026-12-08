import type { Metadata } from "next";

import { SignUpPage } from "@/features/user/auth/components/sign-up-page";
import { NO_INDEX } from "@/lib/page-metadata";

export const metadata: Metadata = { title: "Create an account", robots: NO_INDEX };

export default function RegisterPage() {
  return <SignUpPage />;
}
