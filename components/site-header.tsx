import Link from "next/link";
import { Menu, Truck } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { LangSwitch } from "./lang-switch";
import { setLocaleAction } from "@/app/actions/auth";

const LINKS = [
  { href: "/how-it-works", key: "howItWorks" as const },
  { href: "/for-sellers", key: "forSellers" as const },
  { href: "/for-transporters", key: "forTransporters" as const },
  { href: "/pricing", key: "pricing" as const },
  { href: "/about", key: "about" as const },
  { href: "/contact", key: "contact" as const },
];

export async function SiteHeader() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy-900 text-white"><Truck size={20} /></span>
          <span className="text-sm font-bold leading-tight text-navy-900 sm:text-base">
            Transport Marketplace
            <span className="block text-[11px] font-medium uppercase tracking-wider text-sky-700">Bangladesh</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-700 hover:bg-slate-100">
              {t(locale, l.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LangSwitch locale={locale} action={setLocaleAction} />
          {user ? (
            <Link href={homeFor(user.role)} className="btn-primary btn-sm sm:px-4 sm:text-sm">
              {t(locale, "dashboard")}
            </Link>
          ) : (
            <>
              <Link href="/login" className="hidden text-sm font-semibold text-navy-800 hover:text-sky-700 sm:block">
                {t(locale, "login")}
              </Link>
              <Link href="/register/seller" className="btn-primary btn-sm sm:px-4 sm:text-sm">
                {t(locale, "register")}
              </Link>
            </>
          )}
          <details className="relative lg:hidden">
            <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-slate-200 text-navy-800">
              <Menu size={18} />
              <span className="sr-only">Menu</span>
            </summary>
            <div className="absolute right-0 top-11 z-40 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-800 hover:bg-slate-100">
                  {t(locale, l.key)}
                </Link>
              ))}
              <div className="my-1 border-t border-slate-200" />
              <Link href="/login" className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-800 hover:bg-slate-100">
                {t(locale, "login")}
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const locale = await getLocale();
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-900 text-white"><Truck size={16} /></span>
            <p className="text-sm font-bold text-navy-900">Transport Marketplace BD</p>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            {locale === "bn"
              ? "যাচাইকৃত বিক্রেতা ও ট্রান্সপোর্টারকে এক ছাদের নিচে আনা একটি পরিবহন মার্কেটপ্লেস।"
              : "A transport marketplace that connects verified product sellers with verified transporters."}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{locale === "bn" ? "প্ল্যাটফর্ম" : "Platform"}</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-700">
            <li><Link className="hover:text-sky-700" href="/how-it-works">{t(locale, "howItWorks")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/pricing">{t(locale, "pricing")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/faq">{t(locale, "faq")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{locale === "bn" ? "অ্যাকাউন্ট" : "Accounts"}</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-700">
            <li><Link className="hover:text-sky-700" href="/register/seller">{t(locale, "registerSeller")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/register/transporter">{t(locale, "registerTransporter")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/login">{t(locale, "login")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{locale === "bn" ? "আইনি" : "Legal"}</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-700">
            <li><Link className="hover:text-sky-700" href="/privacy-policy">{t(locale, "privacy")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/terms">{t(locale, "terms")}</Link></li>
            <li><Link className="hover:text-sky-700" href="/contact">{t(locale, "contact")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4">
        <p className="container-page text-xs text-slate-500">
          © {new Date().getFullYear()} Transport Marketplace Bangladesh. {locale === "bn" ? "সব অধিকার সংরক্ষিত।" : "All rights reserved."}
        </p>
      </div>
    </footer>
  );
}
