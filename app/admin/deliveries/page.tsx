import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";

export default async function AdminDeliveriesPage() {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT a.*, o.id order_id, o.order_number, o.product_name, o.status, o.pickup_district, o.destination_district, o.pickup_date,
            tp.company_name, sp.full_name seller_name
     FROM order_assignments a JOIN transport_orders o ON o.id = a.order_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = a.transporter_id
     LEFT JOIN seller_profiles sp ON sp.user_id = o.seller_id
     WHERE o.status IN ('assigned','pickup_scheduled','picked_up','in_transit','delivered','failed_delivery','disputed')
     ORDER BY o.pickup_date ASC`);
  return (
    <div>
      <PageHeader
        title={bn ? "চলমান ডেলিভারি" : "Active deliveries"}
        subtitle={bn ? "নির্বাচিত ট্রান্সপোর্টার ও অর্ডার স্ট্যাটাস মনিটর করুন।" : "Monitor selected transporters and order status."}
      />
      {rows.length === 0 ? <Empty title={bn ? "কোনো চলমান ডেলিভারি নেই।" : "No active deliveries."} /> : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead><tr>
              <th>{bn ? "অর্ডার" : "Order"}</th><th>{bn ? "রুট" : "Route"}</th><th>{bn ? "সেলার" : "Seller"}</th>
              <th>{bn ? "ট্রান্সপোর্টার" : "Transporter"}</th><th>{bn ? "ভাড়া" : "Fare"}</th><th>{bn ? "পিকআপ" : "Pickup"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th>
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/orders/${r.order_id}`} className="font-medium text-sky-700 hover:underline">{r.product_name}</Link><p className="font-mono text-xs text-slate-500">{r.order_number}</p></td>
                <td className="whitespace-nowrap text-sm">{r.pickup_district} → {r.destination_district}</td>
                <td className="text-sm">{r.seller_name}</td>
                <td className="text-sm">{r.company_name}</td>
                <td className="whitespace-nowrap font-semibold">{money(r.agreed_price, locale)}</td>
                <td className="whitespace-nowrap text-sm">{dt(r.pickup_date, locale)}</td>
                <td><Badge tone={statusTone(r.status)}>{label(ORDER_STATUS_LABEL, r.status, locale)}</Badge></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
