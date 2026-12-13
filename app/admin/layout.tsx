import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/shell";
import { ADMIN_NAV } from "@/lib/nav-items";
import { getLocale } from "@/lib/locale";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin");
  const locale = await getLocale();
  return (
    <DashboardShell user={user} nav={ADMIN_NAV} roleLabel={locale === "bn" ? "অ্যাডমিন প্যানেল" : "Admin panel"}>
      {children}
    </DashboardShell>
  );
}
