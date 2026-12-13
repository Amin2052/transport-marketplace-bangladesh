import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/shell";
import { SELLER_NAV } from "@/lib/nav-items";
import { getLocale } from "@/lib/locale";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("seller");
  const locale = await getLocale();
  return (
    <DashboardShell user={user} nav={SELLER_NAV} roleLabel={locale === "bn" ? "সেলার প্যানেল" : "Seller panel"}>
      {children}
    </DashboardShell>
  );
}
