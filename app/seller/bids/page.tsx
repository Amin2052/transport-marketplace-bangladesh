import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function SellerBidsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT o.id, o.order_number, o.product_name, o.status, o.bidding_deadline, o.pickup_district, o.destination_district,
            COUNT(CASE WHEN b.status = 'active' THEN 1 END) active_bids,
            COUNT(CASE WHEN b.status IN ('active','withdrawn','not_selected','rejected','accepted') THEN 1 END) total_bids,
            MIN(CASE WHEN b.status = 'active' THEN b.offered_price END) lowest,
            MAX(CASE WHEN b.status = 'active' THEN b.offered_price END) highest
     FROM transport_orders o LEFT JOIN bids b ON b.order_id = o.id
     WHERE o.seller_id = ? GROUP BY o.id HAVING total_bids > 0
     ORDER BY o.created_at DESC`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "প্রাপ্ত বিড" : "Bids received"}
        subtitle={bn ? "বিড তুলনা করে একটি ট্রান্সপোর্টার বেছে নিন। সবচেয়ে কম দাম স্বয়ংক্রিয়ভাবে জেতে না।" : "Compare bids and pick one transporter. The lowest price never wins automatically."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? (
        <Empty
          title={bn ? "এখনো কোনো বিড আসেনি।" : "No bids yet."}
          hint={bn ? "অর্ডার প্রকাশ করলে যোগ্য ট্রান্সপোর্টাররা বিড দেবে।" : "Eligible transporters bid after you publish an order."}
          action={<Link href="/seller/orders/create" className="btn-primary btn-sm">{bn ? "নতুন অর্ডার" : "New order"}</Link>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((o) => (
            <div key={o.id} className="card-pad">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-900">{o.product_name}</p>
                  <p className="text-xs text-slate-500">{o.order_number} · {o.pickup_district} → {o.destination_district}</p>
                </div>
                <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <p className="text-xs text-slate-500">{bn ? "সক্রিয় বিড" : "Active bids"}</p>
                  <p className="font-semibold">{o.active_bids}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{bn ? "সর্বনিম্ন" : "Lowest"}</p>
                  <p className="font-semibold">{o.lowest ? money(o.lowest, locale) : "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{bn ? "শেষ সময়" : "Deadline"}</p>
                  <p className="font-semibold">{dt(o.bidding_deadline, locale)}</p>
                </div>
              </div>
              <Link href={`/seller/orders/${o.id}/bids`} className="btn-primary mt-4 w-full">
                {bn ? "বিড তুলনা করুন" : "Compare bids"}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
