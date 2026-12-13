import type { Metadata } from "next";
import { DbContentPage } from "@/components/content-page";

export const metadata: Metadata = { title: "Privacy policy" };
export default function PrivacyPage() {
  return <DbContentPage slug="privacy-policy" />;
}
