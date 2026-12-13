import type { Metadata } from "next";
import { DbContentPage } from "@/components/content-page";

export const metadata: Metadata = { title: "Terms and conditions" };
export default function TermsPage() {
  return <DbContentPage slug="terms" />;
}
