import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, money } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";

export default async function NotSelectedPage() {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT b.*, o.id order_id, o.order_number, o.product_name, o.status, o.pickup_district, o.destination_district
     FROM bids b JOIN transport_orders o ON o.id = b.order_id
     WHERE b.transporter_id = ? AND b.status IN ('not_selected','rejected') ORDER BY b.updated_at DESC`, user.id);
  return (
    <div>
      <PageHeader
        title={bn ? "নির্বাচিত হয়নি" : "Not selected"}
        subtitle={bn ? "সেলার অন্য বিড বেছে নিয়েছেন। অন্য অর্ডারে আবার চেষ্টা করুন।" : "The seller chose another bid. Try another order."}
        actions={<Link href="/transporter/orders" className="btn-primary">{bn ? "অর্ডার খুঁজুন" : "Find orders"}</Link>}
      />
      {rows.length === 0 ? <Empty title={bn ? "এই তালিকায় কিছু নেই।" : "Nothing here."} /> : (
        <div className="space-y-3">
          {rows.map((b) => (
            <div key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{b.product_name}</p>
                <p className="text-xs text-slate-500">{b.order_number} · {b.pickup_district} → {b.destination_district} · {dt(b.submitted_at, locale)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">{money(b.offered_price, locale)}</span>
                <Badge tone={b.status === "rejected" ? "red" : "amber"}>{b.status === "rejected" ? (bn ? "প্রত্যাখ্যাত" : "Declined") : (bn ? "নির্বাচিত হয়নি" : "Not selected")}</Badge>
                <Link href={`/transporter/orders/${b.order_id}`} className="btn-outline btn-sm">{bn ? "অর্ডার" : "Order"}</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
