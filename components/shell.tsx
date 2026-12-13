import Link from "next/link";
import type { ReactNode } from "react";
import { Bell, LogOut, Menu, ShieldCheck, Truck } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import type { NavItem } from "@/lib/nav-items";
import { NavIcon } from "./icons";
import { LangSwitch } from "./lang-switch";
import { setLocaleAction, logoutAction } from "@/app/actions/auth";
import { unreadCount } from "@/lib/notify";
import type { User } from "@/lib/auth";

function NavList({ items, locale }: { items: NavItem[]; locale: "en" | "bn" }) {
  return (
    <ul className="space-y-0.5">
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} className="nav-link">
            <NavIcon name={i.icon} />
            <span className="truncate">{t(locale, i.key)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export async function DashboardShell({
  user, nav, children, roleLabel,
}: { user: User; nav: NavItem[]; children: ReactNode; roleLabel: string }) {
  const locale = await getLocale();
  const unread = unreadCount(user.id);
  const home = user.role === "admin" ? "/admin/dashboard" : user.role === "seller" ? "/seller/dashboard" : "/transporter/dashboard";

  return (
    <div className="min-h-dvh bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-900 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-500 text-white"><Truck size={20} /></span>
          <span className="text-sm font-semibold leading-tight text-white">
            Transport Marketplace<br /><span className="text-xs font-normal text-navy-200">Bangladesh</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto px-3 pb-6">
          <p className="px-3 pb-2 pt-2 text-[11px] font-semibold uppercase tracking-wider text-navy-300">{roleLabel}</p>
          <NavList items={nav} locale={locale} />
        </div>
        <div className="border-t border-white/10 px-3 py-3">
          <Link href="/" className="nav-link text-xs">{t(locale, "backToSite")}</Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <details className="relative lg:hidden">
              <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-slate-200 text-navy-800">
                <Menu size={18} />
                <span className="sr-only">Menu</span>
              </summary>
              <div className="absolute left-0 top-11 z-30 max-h-[75vh] w-72 overflow-y-auto rounded-xl border border-slate-200 bg-navy-900 p-2 shadow-xl">
                <NavList items={nav} locale={locale} />
                <Link href="/" className="nav-link mt-1 text-xs">{t(locale, "backToSite")}</Link>
              </div>
            </details>

            <Link href={home} className="flex items-center gap-2 lg:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy-900 text-white"><Truck size={16} /></span>
              <span className="text-sm font-semibold text-navy-900">TMBD</span>
            </Link>

            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <Link
                href={user.role === "admin" ? "/admin/dashboard" : user.role === "seller" ? "/seller/notifications" : "/transporter/notifications"}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg text-navy-700 hover:bg-slate-100"
                aria-label={t(locale, "notifications")}
              >
                <Bell size={18} />
                {unread > 0 ? (
                  <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </Link>
              <LangSwitch locale={locale} action={setLocaleAction} />
              <span className="hidden max-w-[160px] truncate rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-navy-800 sm:inline">
                {user.email}
              </span>
              <form action={logoutAction}>
                <button className="flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-navy-700 hover:bg-slate-100">
                  <LogOut size={16} />
                  <span className="hidden sm:inline">{t(locale, "logout")}</span>
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function RoleChip({ role }: { role: "seller" | "transporter" | "admin" }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800 ring-1 ring-navy-200">
      {role === "admin" ? <ShieldCheck size={13} /> : <Truck size={13} />}
      {role}
    </span>
  );
}
