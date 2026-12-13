import type { Metadata } from "next";
import { DbContentPage } from "@/components/content-page";

export const metadata: Metadata = { title: "About us" };
export default function AboutPage() {
  return <DbContentPage slug="about" />;
}
