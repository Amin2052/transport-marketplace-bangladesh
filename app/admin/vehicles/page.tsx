import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { InlineForm } from "@/components/forms";
import { reviewVehicleAction } from "@/app/actions/admin";

export default async function AdminVehiclesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const rows = all<any>(
    `SELECT v.*, vt.name_en, vt.name_bn, tp.company_name, tp.full_name, u.email
     FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     JOIN transporter_profiles tp ON tp.user_id = v.transporter_id
     JOIN users u ON u.id = v.transporter_id
     ${status ? "WHERE v.status = ?" : ""} ORDER BY CASE v.status WHEN 'pending' THEN 0 ELSE 1 END, v.created_at DESC`,
    ...(status ? [status] : []));

  return (
    <div>
      <PageHeader
        title={bn ? "গাড়ি যাচাই" : "Vehicle verification"}
        subtitle={bn ? "গাড়ির কাগজ ও ধারণক্ষমতা যাচাই করে অনুমোদন দিন।" : "Check registration papers and capacity before approval."}
        actions={
          <form method="get" className="flex gap-2">
            <select name="status" defaultValue={status} className="input">
              <option value="">{bn ? "সব" : "All"}</option>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
            </select>
            <button className="btn-outline">{bn ? "ফিল্টার" : "Filter"}</button>
          </form>
        }
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? <Empty title={bn ? "কোনো গাড়ি নেই।" : "No vehicles."} /> : (
        <div className="space-y-3">
          {rows.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-navy-900">{bn ? v.name_bn : v.name_en} · {v.registration_number}</p>
                  <p className="text-sm text-slate-600">{v.company_name} · {v.capacity_tons} {bn ? "টন" : "t"} · {v.quantity} {bn ? "টি" : "unit(s)"} · {bn ? "যোগ" : "Added"} {dt(v.created_at, locale)}</p>
                  <p className="text-xs text-slate-500">{v.covered ? (bn ? "কভারড" : "Covered") : (bn ? "খোলা" : "Open")}{v.refrigerated ? ` · ${bn ? "রেফ্রিজারেটেড" : "Refrigerated"}` : ""}</p>
                  <Link href={`/admin/users/${v.transporter_id}`} className="text-xs font-medium text-sky-700 hover:underline">{bn ? "ট্রান্সপোর্টার" : "Transporter"} · {v.email}</Link>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={v.status === "approved" ? "green" : v.status === "rejected" ? "red" : "amber"}>{v.status}</Badge>
                  {v.registration_doc_id ? <a href={`/api/files/${v.registration_doc_id}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">{bn ? "কাগজ" : "Document"}</a> : null}
                  <InlineForm action={reviewVehicleAction}>
                    <input type="hidden" name="vehicle_id" value={v.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button className="btn-primary btn-sm">{bn ? "অনুমোদন" : "Approve"}</button>
                  </InlineForm>
                  <form action={reviewVehicleAction} className="flex items-center gap-1">
                    <input type="hidden" name="vehicle_id" value={v.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <input name="note" className="input h-8 w-36 py-1 text-xs" placeholder={bn ? "কারণ" : "Reason"} required />
                    <button className="btn-ghost btn-sm text-red-700">{bn ? "প্রত্যাখ্যান" : "Reject"}</button>
                  </form>
                </div>
              </div>
              {v.review_note ? <p className="mt-2 text-xs text-red-700">{bn ? "নোট" : "Note"}: {v.review_note}</p> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
