import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, dtt, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { resolveDisputeAction } from "@/app/actions/admin";

export default async function AdminDisputesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT d.*, o.order_number, o.product_name, o.status order_status, sp.full_name raiser_name, tp.company_name transporter_company
     FROM disputes d JOIN transport_orders o ON o.id = d.order_id
     LEFT JOIN seller_profiles sp ON sp.user_id = d.raised_by
     LEFT JOIN order_assignments a ON a.order_id = d.order_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = a.transporter_id
     ORDER BY CASE d.status WHEN 'open' THEN 0 WHEN 'under_review' THEN 1 ELSE 2 END, d.created_at DESC`);
  const evidence = all<any>("SELECT * FROM dispute_evidence");
  const logs = all<any>("SELECT * FROM admin_activity_logs WHERE target_type = 'dispute' ORDER BY created_at DESC LIMIT 20");

  return (
    <div>
      <PageHeader
        title={bn ? "বিরোধ ব্যবস্থাপনা" : "Dispute management"}
        subtitle={bn ? "প্রমাণ দেখুন, সিদ্ধান্ত রেকর্ড করুন, দুই পক্ষকে জানান।" : "Review evidence, record a decision, notify both parties."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? <Empty title={bn ? "কোনো বিরোধ নেই।" : "No disputes."} /> : (
        <div className="space-y-4">
          {rows.map((d) => {
            const ev = evidence.filter((e) => e.dispute_id === d.id);
            return (
              <div key={d.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-900">{d.reason}</p>
                    <p className="text-xs text-slate-500">
                      <Link href={`/admin/orders/${d.order_id}`} className="text-sky-700 hover:underline">{d.order_number}</Link> · {d.product_name} · {bn ? "উত্থাপন" : "Raised by"} {d.raiser_name ?? d.transporter_company ?? "—"} · {dt(d.created_at, locale)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                    <Badge tone={statusTone(d.order_status)}>{d.order_status}</Badge>
                  </div>
                </div>
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{d.description}</p>
                {d.decision ? <p className="mt-2 text-sm"><span className="font-medium">{bn ? "সিদ্ধান্ত" : "Decision"}:</span> {d.decision}</p> : null}
                {ev.length ? (
                  <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                    {ev.map((e) => <li key={e.id}><a href={`/api/files/${e.file_id}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">{bn ? "প্রমাণ" : "Evidence"}</a></li>)}
                  </ul>
                ) : null}
                <form action={resolveDisputeAction} className="mt-3 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
                  <input type="hidden" name="dispute_id" value={d.id} />
                  <div>
                    <label className="label" htmlFor={`dec-${d.id}`}>{bn ? "সিদ্ধান্ত" : "Decision"}</label>
                    <select id={`dec-${d.id}`} name="decision" className="input" required defaultValue="">
                      <option value="">{bn ? "বাছাই" : "Select"}</option>
                      <option value="under_review">{bn ? "পর্যালোচনায়" : "Mark under review"}</option>
                      <option value="resolved">{bn ? "নিষ্পত্তি (অর্ডার সম্পন্ন)" : "Resolve (complete order)"}</option>
                      <option value="rejected">{bn ? "প্রত্যাখ্যান (অর্ডার চালু)" : "Reject (reopen order)"}</option>
                    </select>
                  </div>
                  <div className="min-w-48 flex-1">
                    <label className="label" htmlFor={`note-${d.id}`}>{bn ? "কারণ / নোট (আবশ্যক)" : "Reason / note (required)"}</label>
                    <input id={`note-${d.id}`} name="note" className="input" required maxLength={500} />
                  </div>
                  <button className="btn-primary">{bn ? "সিদ্ধান্ত সেভ" : "Save decision"}</button>
                </form>
              </div>
            );
          })}
        </div>
      )}

      <section className="card mt-5">
        <div className="border-b border-slate-100 px-4 py-3"><h2 className="font-semibold text-navy-900">{bn ? "সাম্প্রতিক সিদ্ধান্ত লগ" : "Recent decision log"}</h2></div>
        {logs.length === 0 ? <p className="px-4 py-4 text-sm text-slate-500">{bn ? "কোনো লগ নেই।" : "No entries."}</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="px-4 py-2">
                <span className="font-medium">{l.action}</span> · {dtt(l.created_at, locale)} {l.reason ? `· ${l.reason}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
