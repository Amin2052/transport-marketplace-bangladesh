import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, dtt, money } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT t.*, p.name_en, p.name_bn, i.invoice_number FROM subscription_transactions t
     JOIN subscription_plans p ON p.id = t.plan_id
     LEFT JOIN invoices i ON i.transaction_id = t.id
     WHERE t.transporter_id = ? ORDER BY t.created_at DESC`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "পেমেন্ট হিস্টোরি" : "Payment history"}
        subtitle={bn ? "মেম্বারশিপ পেমেন্ট ও ইনভয়েস।" : "Membership payments and invoices."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? (
        <Empty title={bn ? "কোনো পেমেন্ট নেই।" : "No payments yet."} hint={bn ? "পেইড প্ল্যান কিনলে এখানে দেখা যাবে।" : "Paid plan purchases appear here."} />
      ) : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead>
              <tr>
                <th>{bn ? "ট্রানজেকশন" : "Transaction"}</th>
                <th>{bn ? "প্ল্যান" : "Plan"}</th>
                <th>{bn ? "পরিমাণ" : "Amount"}</th>
                <th>{bn ? "সময়" : "Created"}</th>
                <th>{bn ? "পরিশোধ" : "Paid"}</th>
                <th>{bn ? "স্ট্যাটাস" : "Status"}</th>
                <th>{bn ? "ইনভয়েস" : "Invoice"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="font-mono text-xs">{t.txn_ref}</td>
                  <td>{bn ? t.name_bn : t.name_en} · {t.billing_cycle}</td>
                  <td className="whitespace-nowrap font-semibold">{money(t.amount, locale)}</td>
                  <td className="whitespace-nowrap text-sm">{dtt(t.created_at, locale)}</td>
                  <td className="whitespace-nowrap text-sm">{t.paid_at ? dt(t.paid_at, locale) : "—"}</td>
                  <td>
                    <Badge tone={t.status === "success" ? "green" : t.status === "failed" ? "red" : "amber"}>{t.status}</Badge>
                    {t.failure_reason ? <p className="mt-0.5 text-xs text-red-600">{t.failure_reason}</p> : null}
                  </td>
                  <td className="text-xs">{t.invoice_number ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">
        {bn ? "সাবস্ক্রিপশন শুধু যাচাইকৃত পেমেন্টের পর চালু হয়। ডুপ্লিকেট কলব্যাক দ্বিতীয়বার চালু করে না।" : "Subscriptions activate only after verified payment. Duplicate callbacks never activate twice."}
      </p>
    </div>
  );
}
