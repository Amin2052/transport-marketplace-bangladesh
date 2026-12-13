import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dtt } from "@/lib/format";
import { Empty, PageHeader, Pagination } from "@/components/ui";

export default async function LogsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1));
  const perPage = 50;
  const total = all<any>("SELECT COUNT(*) c FROM admin_activity_logs")[0]?.c ?? 0;
  const rows = all<any>(
    `SELECT l.*, u.email admin_email FROM admin_activity_logs l LEFT JOIN users u ON u.id = l.admin_id
     ORDER BY l.created_at DESC LIMIT ? OFFSET ?`, perPage, (page - 1) * perPage);

  return (
    <div>
      <PageHeader
        title={bn ? "অ্যাক্টিভিটি লগ" : "Admin activity log"}
        subtitle={bn ? "অনুমোদন, স্থগিত, পেমেন্ট ও ব্যতিক্রমী হস্তক্ষেপের রেকর্ড।" : "Records of approvals, suspensions, payments and exceptional interventions."}
      />
      {rows.length === 0 ? <Empty title={bn ? "কোনো লগ নেই।" : "No log entries."} /> : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead><tr>
              <th>{bn ? "সময়" : "Time"}</th><th>{bn ? "অ্যাডমিন" : "Admin"}</th><th>{bn ? "কাজ" : "Action"}</th>
              <th>{bn ? "টার্গেট" : "Target"}</th><th>{bn ? "কারণ" : "Reason"}</th>
            </tr></thead>
            <tbody>{rows.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap text-xs">{dtt(l.created_at, locale)}</td>
                <td className="text-sm">{l.admin_email}</td>
                <td className="text-sm font-medium">{l.action}</td>
                <td className="font-mono text-xs">{l.target_type ? `${l.target_type}:${l.target_id ?? ""}` : "—"}</td>
                <td className="text-sm">{l.reason ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Pagination page={page} total={total} perPage={perPage} basePath="/admin/logs" />
    </div>
  );
}
