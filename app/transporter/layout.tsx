import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/shell";
import { TRANSPORTER_NAV } from "@/lib/nav-items";
import { getLocale } from "@/lib/locale";

export default async function TransporterLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  return (
    <DashboardShell user={user} nav={TRANSPORTER_NAV} roleLabel={locale === "bn" ? "ট্রান্সপোর্টার প্যানেল" : "Transporter panel"}>
      {children}
    </DashboardShell>
  );
}
