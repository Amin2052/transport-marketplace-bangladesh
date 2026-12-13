"use client";

import { usePathname } from "next/navigation";

export function LangSwitch({
  locale, action, dark = false,
}: { locale: "en" | "bn"; action: (fd: FormData) => Promise<void>; dark?: boolean }) {
  const pathname = usePathname() || "/";
  return (
    <form action={action} className="inline-flex">
      <input type="hidden" name="next" value={pathname} />
      <input type="hidden" name="locale" value={locale === "bn" ? "en" : "bn"} />
      <button
        type="submit"
        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
          dark ? "text-navy-100/80 hover:bg-white/10 hover:text-white" : "text-navy-700 hover:bg-slate-100"
        }`}
        aria-label={locale === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
      >
        {locale === "bn" ? "English" : "বাংলা"}
      </button>
    </form>
  );
}
