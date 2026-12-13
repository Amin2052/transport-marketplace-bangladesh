import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { ACCOUNT_STATUS_LABEL, dt, dtt, label, money, ORDER_STATUS_LABEL, BID_STATUS_LABEL, statusTone } from "@/lib/format";
import { Alert, Badge, CardPad, Field, KeyValue, PageHeader, Section, StatusBadge } from "@/components/ui";
import { Flash } from "@/components/flash";
import { InlineForm } from "@/components/forms";
import { reviewAccountAction, reviewDocumentAction, grantMembershipAction, cancelMembershipAction } from "@/app/actions/admin";
import { activePlans, effectivePlan } from "@/lib/subscriptions";

export default async function AdminUserDetail({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const u = get<any>("SELECT * FROM users WHERE id = ?", id);
  if (!u) notFound();
  const profile = u.role === "seller"
    ? get<any>("SELECT * FROM seller_profiles WHERE user_id = ?", id)
    : u.role === "transporter" ? get<any>("SELECT * FROM transporter_profiles WHERE user_id = ?", id) : null;
  const docs = all<any>("SELECT * FROM verification_documents WHERE owner_id = ? ORDER BY created_at DESC", id);
  const vehicles = all<any>("SELECT v.*, vt.name_en, vt.name_bn FROM vehicles v JOIN vehicle_types vt ON vt.id=v.vehicle_type_id WHERE v.transporter_id = ?", id);
  const orders = all<any>(`SELECT * FROM transport_orders WHERE seller_id = ? ORDER BY created_at DESC LIMIT 10`, id);
  const bids = all<any>(`SELECT b.*, o.order_number FROM bids b JOIN transport_orders o ON o.id=b.order_id WHERE b.transporter_id = ? ORDER BY b.submitted_at DESC LIMIT 10`, id);
  const txns = all<any>(`SELECT t.*, p.name_en FROM subscription_transactions t JOIN subscription_plans p ON p.id=t.plan_id WHERE t.transporter_id = ? ORDER BY t.created_at DESC LIMIT 10`, id);
  const plan = u.role === "transporter" ? effectivePlan(id) : null;
  const plans = activePlans();
  const logs = all<any>("SELECT * FROM admin_activity_logs WHERE target_type = 'user' AND target_id = ? ORDER BY created_at DESC LIMIT 10", id);

  return (
    <div>
      <PageHeader
        title={profile?.full_name ?? u.email}
        subtitle={<span>{u.role} · {u.email} · {u.phone}</span>}
        actions={<><StatusBadge status={u.status} /><Link href="/admin/users" className="btn-outline">{bn ? "তালিকায় ফিরুন" : "Back to list"}</Link></>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Section title={bn ? "প্রোফাইল" : "Profile"}>
            <KeyValue items={u.role === "seller" ? [
              [bn ? "পূর্ণ নাম" : "Full name", profile?.full_name],
              [bn ? "কোম্পানি" : "Company", profile?.company_name ?? "—"],
              [bn ? "ঠিকানা" : "Address", `${profile?.business_address}, ${profile?.district}, ${profile?.division}`],
              [bn ? "এনআইডি" : "NID", profile?.nid_number ?? "—"],
              [bn ? "যোগদান" : "Joined", dt(u.created_at, locale)],
              [bn ? "শেষ লগইন" : "Last login", u.last_login_at ? dtt(u.last_login_at, locale) : "—"],
            ] : [
              [bn ? "পূর্ণ নাম" : "Full name", profile?.full_name],
              [bn ? "কোম্পানি" : "Company", profile?.company_name],
              [bn ? "ট্রেড লাইসেন্স" : "Trade licence", profile?.trade_license_number ?? "—"],
              [bn ? "ঠিকানা" : "Address", `${profile?.business_address}, ${profile?.district}, ${profile?.division}`],
              [bn ? "এনআইডি" : "NID", profile?.nid_number ?? "—"],
              [bn ? "অনুমোদন" : "Approved", profile?.approved_at ? dt(profile.approved_at, locale) : "—"],
            ]} />
            {u.rejection_reason ? <div className="mt-3"><Alert tone="error">{bn ? "সর্বশেষ কারণ" : "Last reason"}: {u.rejection_reason}</Alert></div> : null}
          </Section>

          <Section title={bn ? "কাগজপত্র" : "Verification documents"}>
            {docs.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো কাগজ নেই।" : "No documents."}</p> : (
              <ul className="space-y-3">
                {docs.map((d) => (
                  <li key={d.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{d.kind.replaceAll("_", " ")}</p>
                        <p className="text-xs text-slate-500">{bn ? "জমা" : "Submitted"} {dt(d.created_at, locale)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={d.status === "approved" ? "green" : d.status === "rejected" ? "red" : "amber"}>{d.status}</Badge>
                        <a href={`/api/files/${d.file_id}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">{bn ? "খুলুন" : "Open"}</a>
                      </div>
                    </div>
                    {d.review_note ? <p className="mt-1 text-xs text-slate-600">{bn ? "নোট" : "Note"}: {d.review_note}</p> : null}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <InlineForm action={reviewDocumentAction}>
                        <input type="hidden" name="document_id" value={d.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button className="btn-ghost btn-sm text-emerald-700">{bn ? "অনুমোদন" : "Approve"}</button>
                      </InlineForm>
                      <form action={reviewDocumentAction} className="flex items-center gap-1">
                        <input type="hidden" name="document_id" value={d.id} />
                        <input type="hidden" name="decision" value="rejected" />
                        <input name="note" className="input h-8 w-40 py-1 text-xs" placeholder={bn ? "প্রত্যাখ্যানের কারণ" : "Rejection note"} required />
                        <button className="btn-ghost btn-sm text-red-700">{bn ? "প্রত্যাখ্যান" : "Reject"}</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {u.role === "transporter" ? (
            <Section title={bn ? "গাড়ি" : "Vehicles"}>
              {vehicles.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো গাড়ি নেই।" : "No vehicles."}</p> : (
                <ul className="space-y-2 text-sm">
                  {vehicles.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
                      <span>{bn ? v.name_bn : v.name_en} · {v.registration_number} · {v.capacity_tons}t</span>
                      <span className="flex items-center gap-2">
                        <Badge tone={v.status === "approved" ? "green" : v.status === "rejected" ? "red" : "amber"}>{v.status}</Badge>
                        <Link href="/admin/vehicles" className="text-xs text-sky-700 hover:underline">{bn ? "পরিচালনা" : "Manage"}</Link>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          ) : null}

          <Section title={u.role === "seller" ? (bn ? "অর্ডার" : "Orders") : (bn ? "বিড" : "Bids")}>
            {u.role === "seller" ? (
              orders.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো অর্ডার নেই।" : "No orders."}</p> : (
                <div className="table-wrap"><table className="tbl">
                  <thead><tr><th>{bn ? "অর্ডার" : "Order"}</th><th>{bn ? "পণ্য" : "Product"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th><th /></tr></thead>
                  <tbody>{orders.map((o) => (
                    <tr key={o.id}>
                      <td className="font-mono text-xs">{o.order_number}</td>
                      <td>{o.product_name}</td>
                      <td><Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge></td>
                      <td className="text-right"><Link href={`/admin/orders/${o.id}`} className="btn-outline btn-sm">{bn ? "দেখুন" : "View"}</Link></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )
            ) : (
              bids.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো বিড নেই।" : "No bids."}</p> : (
                <div className="table-wrap"><table className="tbl">
                  <thead><tr><th>{bn ? "অর্ডার" : "Order"}</th><th>{bn ? "দাম" : "Price"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th></tr></thead>
                  <tbody>{bids.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono text-xs">{b.order_number}</td>
                      <td>{money(b.offered_price, locale)}</td>
                      <td><Badge tone={statusTone(b.status)}>{label(BID_STATUS_LABEL, b.status, locale)}</Badge></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )
            )}
          </Section>

          {u.role === "transporter" ? (
            <Section title={bn ? "পেমেন্ট" : "Payments"}>
              {txns.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো পেমেন্ট নেই।" : "No payments."}</p> : (
                <div className="table-wrap"><table className="tbl">
                  <thead><tr><th>{bn ? "ট্রানজেকশন" : "Transaction"}</th><th>{bn ? "প্ল্যান" : "Plan"}</th><th>{bn ? "পরিমাণ" : "Amount"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th></tr></thead>
                  <tbody>{txns.map((t) => (
                    <tr key={t.id}>
                      <td className="font-mono text-xs">{t.txn_ref}</td>
                      <td>{t.name_en} · {t.billing_cycle}</td>
                      <td>{money(t.amount, locale)}</td>
                      <td><Badge tone={t.status === "success" ? "green" : t.status === "failed" ? "red" : "amber"}>{t.status}</Badge></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </Section>
          ) : null}
        </div>

        <div className="space-y-5">
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "সিদ্ধান্ত" : "Account decision"}</h2>
            <p className="mt-1 text-xs text-slate-500">{bn ? "প্রতিটি সিদ্ধান্ত অডিট লগে রেকর্ড হয়।" : "Every decision is recorded in the audit log."}</p>
            <form action={reviewAccountAction} className="mt-3 space-y-3">
              <input type="hidden" name="user_id" value={u.id} />
              <Field label={bn ? "নতুন স্ট্যাটাস" : "New status"} name="decision" required>
                <select id="decision" name="decision" className="input" defaultValue="">
                  <option value="">{bn ? "বাছাই করুন" : "Select decision"}</option>
                  <option value="approved">{bn ? "অনুমোদন করুন" : "Approve account"}</option>
                  <option value="rejected">{bn ? "প্রত্যাখ্যান করুন" : "Reject account"}</option>
                  <option value="under_review">{bn ? "পর্যালোচনায়" : "Move to review"}</option>
                  <option value="suspended">{bn ? "স্থগিত করুন" : "Suspend"}</option>
                  <option value="deactivated">{bn ? "নিষ্ক্রিয় করুন" : "Deactivate"}</option>
                </select>
              </Field>
              <Field label={bn ? "কারণ / নোট" : "Reason / note"} name="reason" hint={bn ? "প্রত্যাখ্যান বা স্থগিতের জন্য আবশ্যক।" : "Required for rejection or suspension."}>
                <textarea id="reason" name="reason" className="input min-h-20" maxLength={500} />
              </Field>
              <button className="btn-primary w-full">{bn ? "সিদ্ধান্ত সেভ করুন" : "Save decision"}</button>
            </form>
          </CardPad>

          {u.role === "transporter" ? (
            <CardPad>
              <h2 className="font-semibold text-navy-900">{bn ? "মেম্বারশিপ" : "Membership"}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {bn ? "বর্তমান প্ল্যান" : "Current plan"}: <span className="font-semibold">{plan ? (bn ? plan.plan.name_bn : plan.plan.name_en) : "—"}</span>
              </p>
              {plan?.sub ? <p className="text-xs text-slate-500">{bn ? "মেয়াদ" : "Expires"} {dt(plan.sub.expiry_date, locale)}</p> : null}
              <form action={grantMembershipAction} className="mt-3 space-y-2">
                <input type="hidden" name="transporter_id" value={u.id} />
                <select name="plan_id" className="input" required>
                  <option value="">{bn ? "প্ল্যান বাছাই" : "Select plan"}</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{bn ? p.name_bn : p.name_en} ({p.duration_days}d)</option>)}
                </select>
                <input name="reason" className="input" placeholder={bn ? "দেওয়ার কারণ (আবশ্যক)" : "Reason (required)"} required />
                <button className="btn-outline w-full">{bn ? "ম্যানুয়াল মেম্বারশিপ" : "Grant membership"}</button>
              </form>
              <form action={cancelMembershipAction} className="mt-2 space-y-2 border-t border-slate-100 pt-3">
                <input type="hidden" name="transporter_id" value={u.id} />
                <input name="reason" className="input" placeholder={bn ? "বাতিলের কারণ" : "Cancellation reason"} />
                <button className="btn-ghost w-full text-red-700">{bn ? "মেম্বারশিপ বাতিল" : "Cancel membership"}</button>
              </form>
            </CardPad>
          ) : null}

          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "অ্যাডমিন কার্যক্রম" : "Admin activity"}</h2>
            {logs.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "কোনো লগ নেই।" : "No entries."}</p> : (
              <ul className="mt-2 space-y-2 text-xs text-slate-600">
                {logs.map((l) => (
                  <li key={l.id}>
                    <p className="font-medium text-navy-800">{l.action}</p>
                    <p>{dtt(l.created_at, locale)}{l.reason ? ` · ${l.reason}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardPad>
        </div>
      </div>
    </div>
  );
}
