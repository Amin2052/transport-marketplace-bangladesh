import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, BID_STATUS_LABEL, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function MyBidsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const bids = all<any>(
    `SELECT b.*, o.id order_id, o.order_number, o.product_name, o.status order_status, o.pickup_district, o.destination_district,
            v.registration_number, vt.name_en vt_en, vt.name_bn vt_bn
     FROM bids b JOIN transport_orders o ON o.id = b.order_id
     JOIN vehicles v ON v.id = b.vehicle_id LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE b.transporter_id = ? ORDER BY b.submitted_at DESC LIMIT 100`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "আমার বিড" : "My bids"}
        subtitle={bn ? "আপনার সব বিড। প্রতিযোগীর দাম কখনো দেখা যায় না।" : "All your bids. Competitor prices are never shown."}
        actions={<Link href="/transporter/orders" className="btn-primary">{bn ? "নতুন অর্ডার খুঁজুন" : "Find orders"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {bids.length === 0 ? (
        <Empty title={bn ? "এখনো কোনো বিড দেননি।" : "You have not bid yet."} hint={bn ? "যোগ্য অর্ডার খুঁজে বিড দিন।" : "Find an eligible order and bid."} />
      ) : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead>
              <tr>
                <th>{bn ? "অর্ডার" : "Order"}</th>
                <th>{bn ? "রুট" : "Route"}</th>
                <th>{bn ? "আমার দাম" : "My price"}</th>
                <th>{bn ? "সময়" : "Delivery"}</th>
                <th>{bn ? "গাড়ি" : "Vehicle"}</th>
                <th>{bn ? "জমা" : "Submitted"}</th>
                <th>{bn ? "বিড স্ট্যাটাস" : "Bid status"}</th>
                <th>{bn ? "অর্ডার" : "Order"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {bids.map((b) => (
                <tr key={b.id}>
                  <td>
                    <p className="font-medium">{b.product_name}</p>
                    <p className="font-mono text-xs text-slate-500">{b.order_number}</p>
                  </td>
                  <td className="whitespace-nowrap text-sm">{b.pickup_district} → {b.destination_district}</td>
                  <td className="whitespace-nowrap font-semibold">{money(b.offered_price, locale)}</td>
                  <td className="whitespace-nowrap text-sm">{b.eta_hours}h</td>
                  <td className="text-sm">{bn ? b.vt_bn : b.vt_en}</td>
                  <td className="whitespace-nowrap text-sm">{dt(b.submitted_at, locale)}</td>
                  <td><Badge tone={statusTone(b.status)}>{label(BID_STATUS_LABEL, b.status, locale)}</Badge></td>
                  <td><Badge tone={statusTone(b.order_status)}>{label(ORDER_STATUS_LABEL, b.order_status, locale)}</Badge></td>
                  <td className="text-right"><Link href={`/transporter/orders/${b.order_id}`} className="btn-outline btn-sm">{bn ? "দেখুন" : "Open"}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
