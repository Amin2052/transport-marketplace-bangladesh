import "server-only";
import { cookies } from "next/headers";
import type { Locale } from "./i18n";

export const LOCALE_COOKIE = "tm_locale";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return v === "bn" ? "bn" : "en";
}
