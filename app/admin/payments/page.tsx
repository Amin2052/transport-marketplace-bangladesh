import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, dtt, money } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const rows = all<any>(
    `SELECT t.*, p.name_en, p.name_bn, tp.company_name, i.invoice_number
     FROM subscription_transactions t JOIN subscription_plans p ON p.id = t.plan_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = t.transporter_id
     LEFT JOIN invoices i ON i.transaction_id = t.id
     ${status ? "WHERE t.status = ?" : ""} ORDER BY t.created_at DESC LIMIT 200`,
    ...(status ? [status] : []));
  const totals = all<any>(
    `SELECT status, COUNT(*) c, COALESCE(SUM(amount),0) total FROM subscription_transactions GROUP BY status`);

  return (
    <div>
      <PageHeader
        title={bn ? "পেমেন্ট" : "Payments"}
        subtitle={bn ? "গেটওয়ে লেনদেন, ব্যর্থতা ও ইনভয়েস।" : "Gateway transactions, failures and invoices."}
        actions={
          <form method="get" className="flex gap-2">
            <select name="status" defaultValue={status} className="input">
              <option value="">{bn ? "সব" : "All"}</option>
              <option value="success">success</option>
              <option value="pending">pending</option>
              <option value="failed">failed</option>
            </select>
            <button className="btn-outline">{bn ? "ফিল্টার" : "Filter"}</button>
          </form>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {["success", "pending", "failed"].map((s) => {
          const r = totals.find((x) => x.status === s);
          return <Stat key={s} label={s} value={r?.c ?? 0} hint={money(r?.total ?? 0, locale)} tone={s === "success" ? "green" : s === "failed" ? "red" : "amber"} />;
        })}
      </div>
      {rows.length === 0 ? <Empty title={bn ? "কোনো লেনদেন নেই।" : "No transactions."} /> : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead><tr>
              <th>{bn ? "ট্রানজেকশন" : "Transaction"}</th><th>{bn ? "ট্রান্সপোর্টার" : "Transporter"}</th><th>{bn ? "প্ল্যান" : "Plan"}</th>
              <th>{bn ? "পরিমাণ" : "Amount"}</th><th>{bn ? "গেটওয়ে" : "Gateway"}</th><th>{bn ? "তৈরি" : "Created"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th><th>{bn ? "ইনভয়েস" : "Invoice"}</th>
            </tr></thead>
            <tbody>{rows.map((t) => (
              <tr key={t.id}>
                <td className="font-mono text-xs">{t.txn_ref}</td>
                <td><Link href={`/admin/users/${t.transporter_id}`} className="text-sky-700 hover:underline">{t.company_name ?? "—"}</Link></td>
                <td className="text-sm">{bn ? t.name_bn : t.name_en}<p className="text-xs text-slate-500">{t.billing_cycle}</p></td>
                <td className="whitespace-nowrap font-semibold">{money(t.amount, locale)}</td>
                <td className="text-sm">{t.gateway}<p className="text-xs text-slate-400">{t.gateway_ref ?? "—"}</p></td>
                <td className="whitespace-nowrap text-sm">{dtt(t.created_at, locale)}</td>
                <td><Badge tone={t.status === "success" ? "green" : t.status === "failed" ? "red" : "amber"}>{t.status}</Badge>
                  {t.failure_reason ? <p className="mt-0.5 text-xs text-red-600">{t.failure_reason}</p> : null}
                </td>
                <td className="text-xs">{t.invoice_number ?? "—"}{t.paid_at ? <p className="text-slate-400">{dt(t.paid_at, locale)}</p> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">
        {bn ? "প্রতিটি কলব্যাক সিগনেচার যাচাই করে সেটেল হয়; ডুপ্লিকেট কলব্যাক নতুন সাবস্ক্রিপশন তৈরি করে না।" : "Callbacks are signature-verified and settled once; replayed callbacks never create a second subscription."}
      </p>
    </div>
  );
}
