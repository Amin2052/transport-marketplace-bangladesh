import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { transporterStats } from "@/lib/queries";
import { dt, money } from "@/lib/format";
import { CardPad, Empty, PageHeader, Stat } from "@/components/ui";

export default async function EarningsPage() {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const s = transporterStats(user.id);
  const rows = all<any>(
    `SELECT a.*, o.order_number, o.product_name, o.status, o.pickup_district, o.destination_district, o.updated_at
     FROM order_assignments a JOIN transport_orders o ON o.id = a.order_id
     WHERE a.transporter_id = ? ORDER BY a.assigned_at DESC LIMIT 100`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "আয়" : "Earnings"}
        subtitle={bn ? "ভাড়া সেলার সরাসরি দেন। এখানে শুধু হিসাব দেখা যায়।" : "The seller pays freight directly. This page only records the agreed amounts."}
        actions={<Link href="/transporter/payments" className="btn-outline">{bn ? "মেম্বারশিপ পেমেন্ট" : "Membership payments"}</Link>}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={bn ? "সম্পন্ন আয়" : "Earned (completed)"} value={money(s.earnings, locale)} tone="green" />
        <Stat label={bn ? "চলমান (প্রত্যাশিত)" : "In progress (expected)"} value={money(s.pendingEarnings, locale)} tone="amber" />
        <Stat label={bn ? "সম্পন্ন ডেলিভারি" : "Completed deliveries"} value={s.completed} />
      </div>
      <CardPad className="mt-5">
        <h2 className="font-semibold text-navy-900">{bn ? "অর্ডারভিত্তিক আয়" : "Earnings by order"}</h2>
        {rows.length === 0 ? <div className="mt-3"><Empty title={bn ? "কোনো গৃহীত অর্ডার নেই।" : "No accepted orders yet."} /></div> : (
          <div className="table-wrap mt-3">
            <table className="tbl">
              <thead><tr><th>{bn ? "অর্ডার" : "Order"}</th><th>{bn ? "রুট" : "Route"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th><th>{bn ? "সম্মত ভাড়া" : "Agreed fare"}</th><th>{bn ? "তারিখ" : "Date"}</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/transporter/orders/${r.order_id}`} className="font-medium text-sky-700 hover:underline">{r.product_name}</Link><p className="font-mono text-xs text-slate-500">{r.order_number}</p></td>
                    <td className="whitespace-nowrap text-sm">{r.pickup_district} → {r.destination_district}</td>
                    <td className="text-sm">{r.status}</td>
                    <td className="whitespace-nowrap font-semibold">{money(r.agreed_price, locale)}</td>
                    <td className="whitespace-nowrap text-sm">{dt(r.assigned_at, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardPad>
    </div>
  );
}
