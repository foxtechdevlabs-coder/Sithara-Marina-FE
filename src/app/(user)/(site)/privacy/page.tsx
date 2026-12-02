import type { Metadata } from "next";

import { userRoutes } from "@/constants/routes";
import { PrivacyPolicy } from "@/features/user/content/components/privacy-policy";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How Sithara Marina collects, uses and protects your personal information when you enquire, book or create an account.",
  path: userRoutes.privacy,
});

/** Linked from the footer. The text is a temporary draft until the approved policy arrives. */
export default function PrivacyPage() {
  return <PrivacyPolicy />;
}
