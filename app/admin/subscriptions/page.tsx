import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, money } from "@/lib/format";
import { Badge, Empty, PageHeader, Section } from "@/components/ui";
import { Flash } from "@/components/flash";
import { PlanForm } from "@/components/plan-form";
import { savePlanAction } from "@/app/actions/admin";

export default async function AdminSubscriptionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const plans = all<any>("SELECT * FROM subscription_plans ORDER BY sort_order, price_bdt");
  const subs = all<any>(
    `SELECT s.*, p.name_en, p.name_bn, tp.company_name, u.email
     FROM subscriptions s JOIN subscription_plans p ON p.id = s.plan_id
     JOIN transporter_profiles tp ON tp.user_id = s.transporter_id
     JOIN users u ON u.id = s.transporter_id
     ORDER BY s.created_at DESC LIMIT 50`);

  return (
    <div>
      <PageHeader
        title={bn ? "সাবস্ক্রিপশন" : "Subscriptions"}
        subtitle={bn ? "প্ল্যান, দাম, বিড সীমা ও সাবস্ক্রাইবার।" : "Plans, prices, bid limits and subscribers."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title={bn ? "প্ল্যান তালিকা" : "Plans"} description={bn ? "প্ল্যান তৈরি ও সম্পাদনা করুন।" : "Create and edit plans."}>
          <div className="space-y-3">
            {plans.map((p) => (
              <details key={p.id} className="rounded-lg border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-medium text-navy-900">
                  {bn ? p.name_bn : p.name_en} · {money(p.price_bdt, locale)} · {p.bid_limit ?? "∞"} bids · {p.active ? (bn ? "সক্রিয়" : "active") : (bn ? "নিষ্ক্রিয়" : "inactive")}
                </summary>
                <div className="mt-3">
                  <PlanForm action={savePlanAction} locale={locale} plan={p} />
                </div>
              </details>
            ))}
          </div>
          <h3 className="mt-5 text-sm font-semibold text-navy-900">{bn ? "নতুন প্ল্যান" : "New plan"}</h3>
          <div className="mt-2"><PlanForm action={savePlanAction} locale={locale} /></div>
        </Section>

        <Section title={bn ? "সাবস্ক্রাইবার" : "Subscribers"}>
          {subs.length === 0 ? <Empty title={bn ? "কোনো সাবস্ক্রিপশন নেই।" : "No subscriptions."} /> : (
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>{bn ? "ট্রান্সপোর্টার" : "Transporter"}</th><th>{bn ? "প্ল্যান" : "Plan"}</th><th>{bn ? "মেয়াদ" : "Expiry"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th></tr></thead>
              <tbody>{subs.map((s) => (
                <tr key={s.id}>
                  <td><Link href={`/admin/users/${s.transporter_id}`} className="text-sky-700 hover:underline">{s.company_name}</Link><p className="text-xs text-slate-500">{s.email}</p></td>
                  <td>{bn ? s.name_bn : s.name_en}</td>
                  <td className="whitespace-nowrap text-sm">{dt(s.expiry_date, locale)}</td>
                  <td><Badge tone={s.status === "active" ? "green" : s.status === "expired" ? "amber" : "red"}>{s.status}</Badge></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </Section>
      </div>
    </div>
  );
}
