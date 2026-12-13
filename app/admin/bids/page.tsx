import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, BID_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader, Pagination } from "@/components/ui";

export default async function AdminBidsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1));
  const perPage = 25;
  const where = status ? "WHERE b.status = ?" : "";
  const total = all<any>(`SELECT COUNT(*) c FROM bids b ${where}`, ...(status ? [status] : []))[0]?.c ?? 0;
  const rows = all<any>(
    `SELECT b.*, o.order_number, o.product_name, o.status order_status, tp.company_name, v.registration_number
     FROM bids b JOIN transport_orders o ON o.id = b.order_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = b.transporter_id
     JOIN vehicles v ON v.id = b.vehicle_id
     ${where} ORDER BY b.submitted_at DESC LIMIT ? OFFSET ?`,
    ...(status ? [status] : []), perPage, (page - 1) * perPage);

  return (
    <div>
      <PageHeader
        title={bn ? "বিডিং ব্যবস্থাপনা" : "Bidding management"}
        subtitle={bn ? "সব বিড। অ্যাডমিন দাম বদলাতে পারেন না।" : "All bids. Admins cannot alter a bid price."}
        actions={
          <form method="get" className="flex gap-2">
            <select name="status" defaultValue={status} className="input">
              <option value="">{bn ? "সব" : "All"}</option>
              {["active","accepted","not_selected","rejected","withdrawn","expired"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="btn-outline">{bn ? "ফিল্টার" : "Filter"}</button>
          </form>
        }
      />
      {rows.length === 0 ? <Empty title={bn ? "কোনো বিড নেই।" : "No bids."} /> : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead><tr>
              <th>{bn ? "অর্ডার" : "Order"}</th><th>{bn ? "ট্রান্সপোর্টার" : "Transporter"}</th><th>{bn ? "দাম" : "Price"}</th>
              <th>{bn ? "সময়" : "ETA"}</th><th>{bn ? "গাড়ি" : "Vehicle"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th><th>{bn ? "জমা" : "Submitted"}</th>
            </tr></thead>
            <tbody>{rows.map((b) => (
              <tr key={b.id}>
                <td>
                  <Link href={`/admin/orders/${b.order_id}`} className="font-medium text-sky-700 hover:underline">{b.product_name}</Link>
                  <p className="font-mono text-xs text-slate-500">{b.order_number}</p>
                </td>
                <td>{b.company_name}</td>
                <td className="whitespace-nowrap font-semibold">{money(b.offered_price, locale)}</td>
                <td>{b.eta_hours}h</td>
                <td>{b.registration_number}</td>
                <td><Badge tone={statusTone(b.status)}>{label(BID_STATUS_LABEL, b.status, locale)}</Badge></td>
                <td className="whitespace-nowrap text-sm">{dt(b.submitted_at, locale)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Pagination page={page} total={total} perPage={perPage} basePath="/admin/bids" query={{ status }} />
    </div>
  );
}
