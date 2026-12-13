import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

const TITLES = {
  accepted: {
    statuses: ["assigned", "pickup_scheduled"],
    en: "Accepted orders", bn: "গৃহীত অর্ডার",
    hintEn: "Your bid was accepted. Arrange the pickup.", hintBn: "আপনার বিড গৃহীত হয়েছে। পিকআপের ব্যবস্থা করুন।",
  },
  running: {
    statuses: ["picked_up", "in_transit", "delivered"],
    en: "Running orders", bn: "চলমান অর্ডার",
    hintEn: "Goods collected and on the road.", hintBn: "পণ্য পিকআপ হয়েছে এবং পথে আছে।",
  },
  completed: {
    statuses: ["completed"],
    en: "Completed orders", bn: "সম্পন্ন অর্ডার",
    hintEn: "Delivered and confirmed by the seller.", hintBn: "ডেলিভারি হয়েছে এবং সেলার নিশ্চিত করেছেন।",
  },
};

export async function TransporterAssignments({
  view, searchParams,
}: { view: keyof typeof TITLES; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const conf = TITLES[view];
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT a.*, o.id order_id, o.order_number, o.product_name, o.status, o.pickup_district, o.destination_district,
            o.pickup_date, o.delivery_deadline, o.receiver_name
     FROM order_assignments a JOIN transport_orders o ON o.id = a.order_id
     WHERE a.transporter_id = ? AND o.status IN (${conf.statuses.map(() => "?").join(",")})
     ORDER BY o.pickup_date DESC`, user.id, ...conf.statuses);

  return (
    <div>
      <PageHeader
        title={bn ? conf.bn : conf.en}
        subtitle={bn ? conf.hintBn : conf.hintEn}
        actions={<Link href="/transporter/orders" className="btn-outline">{bn ? "নতুন অর্ডার" : "Find orders"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? (
        <Empty title={bn ? "এই তালিকায় কোনো অর্ডার নেই।" : "No orders in this list."} />
      ) : (
        <div className="space-y-3">
          {rows.map((o) => (
            <div key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium text-navy-900">{o.product_name}</p>
                <p className="text-xs text-slate-500">
                  {o.order_number} · {o.pickup_district} → {o.destination_district} · {bn ? "পিকআপ" : "Pickup"} {dt(o.pickup_date, locale)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold">{money(o.agreed_price, locale)}</span>
                <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
                <Link href={`/transporter/orders/${o.order_id}`} className="btn-primary btn-sm">{bn ? "খুলুন" : "Open"}</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
