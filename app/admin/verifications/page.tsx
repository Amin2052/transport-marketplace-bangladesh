import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { InlineForm } from "@/components/forms";
import { reviewAccountAction, reviewDocumentAction } from "@/app/actions/admin";

export default async function VerificationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const docs = all<any>(
    `SELECT d.*, u.email, u.role, u.status user_status, sp.full_name seller_name, tp.full_name transporter_name,
            tp.company_name transporter_company
     FROM verification_documents d JOIN users u ON u.id = d.owner_id
     LEFT JOIN seller_profiles sp ON sp.user_id = u.id
     LEFT JOIN transporter_profiles tp ON tp.user_id = u.id
     WHERE d.status = 'pending' ORDER BY d.created_at ASC`);
  const accounts = all<any>(
    `SELECT u.*, sp.full_name seller_name, tp.full_name transporter_name, tp.company_name
     FROM users u LEFT JOIN seller_profiles sp ON sp.user_id = u.id
     LEFT JOIN transporter_profiles tp ON tp.user_id = u.id
     WHERE u.status IN ('under_review','pending_verification') AND u.role <> 'admin'
     ORDER BY u.created_at ASC`);

  return (
    <div>
      <PageHeader
        title={bn ? "যাচাইকরণ কিউ" : "Verification queue"}
        subtitle={bn ? "কাগজপত্র ও অ্যাকাউন্ট অনুমোদন। প্রতিটি সিদ্ধান্ত লগ হয়।" : "Document and account approval. Every decision is logged."}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <section className="card mb-5">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold text-navy-900">{bn ? "অ্যাকাউন্ট অনুমোদন" : "Account approvals"} ({accounts.length})</h2>
        </div>
        {accounts.length === 0 ? <div className="p-4"><Empty title={bn ? "কোনো অ্যাকাউন্ট অপেক্ষায় নেই।" : "No accounts waiting."} /></div> : (
          <ul className="divide-y divide-slate-100">
            {accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-navy-900">{a.seller_name ?? a.company_name ?? a.email}</p>
                  <p className="text-xs text-slate-500">{a.role} · {a.email} · {a.status.replaceAll("_", " ")} · {dt(a.created_at, locale)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/users/${a.id}`} className="btn-outline btn-sm">{bn ? "বিস্তারিত" : "Review"}</Link>
                  <InlineForm action={reviewAccountAction}>
                    <input type="hidden" name="user_id" value={a.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <button className="btn-primary btn-sm">{bn ? "অনুমোদন" : "Approve"}</button>
                  </InlineForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold text-navy-900">{bn ? "কাগজপত্র" : "Pending documents"} ({docs.length})</h2>
        </div>
        {docs.length === 0 ? <div className="p-4"><Empty title={bn ? "কোনো কাগজ অপেক্ষায় নেই।" : "No documents waiting."} /></div> : (
          <ul className="divide-y divide-slate-100">
            {docs.map((d) => (
              <li key={d.id} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-navy-900">{d.kind.replaceAll("_", " ")}</p>
                    <p className="text-xs text-slate-500">
                      {d.seller_name ?? d.transporter_company ?? d.email} · {d.role} · {dt(d.created_at, locale)}
                    </p>
                    <Link href={`/admin/users/${d.owner_id}`} className="text-xs font-medium text-sky-700 hover:underline">{bn ? "অ্যাকাউন্ট দেখুন" : "Open account"}</Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={`/api/files/${d.file_id}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">{bn ? "কাগজ খুলুন" : "Open file"}</a>
                    <InlineForm action={reviewDocumentAction}>
                      <input type="hidden" name="document_id" value={d.id} />
                      <input type="hidden" name="decision" value="approved" />
                      <button className="btn-primary btn-sm">{bn ? "অনুমোদন" : "Approve"}</button>
                    </InlineForm>
                    <form action={reviewDocumentAction} className="flex items-center gap-1">
                      <input type="hidden" name="document_id" value={d.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <input name="note" className="input h-8 w-36 py-1 text-xs" placeholder={bn ? "কারণ" : "Reason"} required />
                      <button className="btn-ghost btn-sm text-red-700">{bn ? "প্রত্যাখ্যান" : "Reject"}</button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="px-4 pb-3 text-xs text-slate-500">
          {bn ? "কাগজ খোলার প্রতিটি ঘটনা অডিট লগে রেকর্ড হয়।" : "Each time an admin opens a private document, it is recorded in the audit log."}
        </p>
      </section>
    </div>
  );
}
