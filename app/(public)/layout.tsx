import { SiteFooter, SiteHeader } from "@/components/site-header";
import { getSetting } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  let maintenance = false;
  try {
    maintenance = getSetting("maintenance_mode", "0") === "1";
  } catch { /* first boot */ }
  const user = await getCurrentUser();
  const blocked = maintenance && user?.role !== "admin";

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <SiteHeader />
      <div className="flex-1">
        {blocked ? (
          <div className="container-page py-20 text-center">
            <h1 className="text-2xl font-bold text-navy-900">Under maintenance</h1>
            <p className="mt-2 text-slate-600">
              The site is closed for scheduled maintenance. Please come back shortly.
            </p>
            <a href="/login" className="btn-outline mt-5">Staff login</a>
          </div>
        ) : (
          children
        )}
      </div>
      <SiteFooter />
    </div>
  );
}
