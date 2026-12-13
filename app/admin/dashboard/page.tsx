import Link from "next/link";
import { AlertTriangle, CheckCircle2, Gavel, Package, ShieldCheck, Users, XCircle } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { adminStats, monthlySeries } from "@/lib/queries";
import { money } from "@/lib/format";
import { Badge, PageHeader, Stat } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const s = adminStats();
  const series = monthlySeries();
  const maxOrders = Math.max(1, ...series.map((m) => m.orders));
  const maxRev = Math.max(1, ...series.map((m) => m.revenue));
  const recentOrders = all<any>(
    `SELECT o.id, o.order_number, o.product_name, o.status, o.created_at, sp.full_name seller_name
     FROM transport_orders o LEFT JOIN seller_profiles sp ON sp.user_id = o.seller_id
     ORDER BY o.created_at DESC LIMIT 6`);
  const pendingUsers = all<any>(
    `SELECT u.id, u.email, u.role, u.status, u.created_at FROM users u
     WHERE u.status IN ('pending_verification','under_review') ORDER BY u.created_at ASC LIMIT 6`);

  return (
    <div>
      <PageHeader
        title={bn ? "অ্যাডমিন ড্যাশবোর্ড" : "Admin dashboard"}
        subtitle={bn ? "পুরো প্ল্যাটফর্মের বাস্তব তথ্য।" : "Live figures from the database."}
        actions={<Link href="/admin/verifications" className="btn-primary">{bn ? "যাচাইয়ের তালিকা" : "Verification queue"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={bn ? "মোট ইউজার" : "Total users"} value={s.users} icon={<Users size={18} />} />
        <Stat label={bn ? "সেলার" : "Sellers"} value={s.sellers} />
        <Stat label={bn ? "ট্রান্সপোর্টার" : "Transporters"} value={s.transporters} />
        <Stat label={bn ? "অনুমোদনের অপেক্ষায়" : "Pending approvals"} value={s.pending} tone="amber" icon={<ShieldCheck size={18} />} />
        <Stat label={bn ? "খোলা অর্ডার" : "Open orders"} value={s.openOrders} tone="sky" icon={<Package size={18} />} />
        <Stat label={bn ? "সক্রিয় বিড" : "Active bids"} value={s.activeBids} icon={<Gavel size={18} />} />
        <Stat label={bn ? "চলমান ডেলিভারি" : "Live deliveries"} value={s.assigned} tone="amber" />
        <Stat label={bn ? "সম্পন্ন" : "Completed"} value={s.completed} tone="green" icon={<CheckCircle2 size={18} />} />
        <Stat label={bn ? "বাতিল" : "Cancelled"} value={s.cancelled} tone="red" icon={<XCircle size={18} />} />
        <Stat label={bn ? "সক্রিয় সাবস্ক্রিপশন" : "Active subscriptions"} value={s.activeSubs} />
        <Stat label={bn ? "এই মাসের রাজস্ব" : "Revenue this month"} value={money(s.revenue, locale)} tone="green" />
        <Stat label={bn ? "মোট রাজস্ব" : "Revenue total"} value={money(s.revenueTotal, locale)} tone="green" />
      </div>

      {s.disputesOpen + s.docsPending + s.vehiclesPending > 0 ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Link href="/admin/disputes" className="card-pad flex items-center justify-between hover:bg-amber-50">
            <span className="text-sm font-medium">{bn ? "খোলা বিরোধ" : "Open disputes"}</span>
            <Badge tone="amber">{s.disputesOpen}</Badge>
          </Link>
          <Link href="/admin/verifications" className="card-pad flex items-center justify-between hover:bg-amber-50">
            <span className="text-sm font-medium">{bn ? "কাগজ যাচাই বাকি" : "Documents pending"}</span>
            <Badge tone="amber">{s.docsPending}</Badge>
          </Link>
          <Link href="/admin/vehicles" className="card-pad flex items-center justify-between hover:bg-amber-50">
            <span className="text-sm font-medium">{bn ? "গাড়ি যাচাই বাকি" : "Vehicles pending"}</span>
            <Badge tone="amber">{s.vehiclesPending}</Badge>
          </Link>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="card p-4 sm:p-5">
          <h2 className="font-semibold text-navy-900">{bn ? "অর্ডার ট্রেন্ড (৬ মাস)" : "Order trend (6 months)"}</h2>
          <div className="mt-4 flex h-40 items-end gap-3">
            {series.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex w-full flex-1 items-end gap-1">
                  <div className="w-full rounded-t bg-navy-700" style={{ height: `${Math.max(4, (m.orders / maxOrders) * 100)}%` }} title={`${m.orders} orders`} />
                  <div className="w-full rounded-t bg-emerald-500" style={{ height: `${Math.max(2, (m.completed / maxOrders) * 100)}%` }} title={`${m.completed} completed`} />
                  <div className="w-full rounded-t bg-red-400" style={{ height: `${Math.max(2, (m.cancelled / maxOrders) * 100)}%` }} title={`${m.cancelled} cancelled`} />
                </div>
                <span className="text-[11px] text-slate-500">{m.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded bg-navy-700" /> {bn ? "মোট অর্ডার" : "Orders"}</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded bg-emerald-500" /> {bn ? "সম্পন্ন" : "Completed"}</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded bg-red-400" /> {bn ? "বাতিল" : "Cancelled"}</span>
          </div>
        </section>

        <section className="card p-4 sm:p-5">
          <h2 className="font-semibold text-navy-900">{bn ? "সাবস্ক্রিপশন রাজস্ব" : "Subscription revenue"}</h2>
          <div className="mt-4 space-y-2">
            {series.map((m) => (
              <div key={m.label} className="flex items-center gap-3">
                <span className="w-10 text-xs text-slate-500">{m.label}</span>
                <div className="h-5 flex-1 rounded bg-slate-100">
                  <div className="h-5 rounded bg-sky-500" style={{ width: `${Math.max(1, (m.revenue / maxRev) * 100)}%` }} />
                </div>
                <span className="w-24 text-right text-xs font-medium">{money(m.revenue, locale)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">{bn ? "শুধু সফল, যাচাইকৃত লেনদেন।" : "Verified successful transactions only."}</p>
        </section>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "সাম্প্রতিক অর্ডার" : "Recent orders"}</h2>
            <Link href="/admin/orders" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "সব" : "All"}</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recentOrders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{o.product_name}</p>
                    <p className="font-mono text-xs text-slate-500">{o.order_number} · {o.seller_name}</p>
                  </div>
                  <Badge tone="slate">{o.status}</Badge>
                </Link>
              </li>
            ))}
            {recentOrders.length === 0 ? <li className="px-4 py-6 text-sm text-slate-500">{bn ? "কোনো অর্ডার নেই।" : "No orders yet."}</li> : null}
          </ul>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "অনুমোদনের অপেক্ষায়" : "Awaiting approval"}</h2>
            <Link href="/admin/users?status=under_review" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "সব" : "All"}</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {pendingUsers.map((u) => (
              <li key={u.id}>
                <Link href={`/admin/users/${u.id}`} className="flex items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.email}</p>
                    <p className="text-xs text-slate-500">{u.role} · {u.status.replaceAll("_", " ")}</p>
                  </div>
                  <AlertTriangle size={16} className="text-amber-500" />
                </Link>
              </li>
            ))}
            {pendingUsers.length === 0 ? <li className="px-4 py-6 text-sm text-slate-500">{bn ? "সব পরিষ্কার।" : "Nothing pending."}</li> : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
