import { CheckCircle2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { activePlans, bidAllowance, effectivePlan } from "@/lib/subscriptions";
import { dt, money } from "@/lib/format";
import { Badge, CardPad, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { buyPlanAction } from "@/app/actions/transporter";

export default async function MembershipPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const allow = bidAllowance(user.id);
  const { sub, expired } = effectivePlan(user.id);
  const plans = activePlans();
  const history = all<any>(
    `SELECT s.*, p.name_en, p.name_bn FROM subscriptions s JOIN subscription_plans p ON p.id = s.plan_id
     WHERE s.transporter_id = ? ORDER BY s.created_at DESC LIMIT 8`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "মেম্বারশিপ" : "Membership"}
        subtitle={bn ? "ফ্রি প্ল্যানে মাসে ৫টি বিড। পেইড প্ল্যানে বেশি বিড ও সুবিধা।" : "Free gives 5 bids a month. Paid plans add bids and features."}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <CardPad className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{bn ? "বর্তমান প্ল্যান" : "Current plan"}</p>
            <p className="mt-1 text-xl font-bold text-navy-900">{bn ? allow.plan.name_bn : allow.plan.name_en}</p>
            <p className="mt-1 text-sm text-slate-600">
              {bn ? "এই মাসে ব্যবহৃত" : "Used this month"}: {allow.used}
              {allow.limit !== null ? ` / ${allow.limit}` : ` (${bn ? "আনলিমিটেড*" : "unlimited*"})`}
            </p>
            {sub && !expired ? (
              <p className="mt-1 text-xs text-emerald-700">{bn ? "মেয়াদ" : "Renews/expires"} {dt(sub.expiry_date, locale)}</p>
            ) : null}
            {expired ? (
              <p className="mt-1 text-xs text-amber-700">{bn ? "পেইড প্ল্যানের মেয়াদ শেষ, এখন ফ্রি সীমা প্রযোজ্য। গৃহীত অর্ডার দেখা যাবে।" : "Your paid plan expired. Free limits apply now. Accepted orders stay accessible."}</p>
            ) : null}
          </div>
          <Badge tone={allow.plan.code === "free" ? "slate" : "green"}>{allow.plan.code.toUpperCase()}</Badge>
        </div>
      </CardPad>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => {
          const features = String((bn ? p.features_bn : p.features_en) ?? "").split("\n").filter(Boolean);
          const isCurrent = p.id === allow.plan.id;
          return (
            <div key={p.id} className={`card flex flex-col p-5 ${isCurrent ? "ring-2 ring-sky-500" : ""}`}>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-navy-900">{bn ? p.name_bn : p.name_en}</p>
                {isCurrent ? <Badge tone="blue">{bn ? "চালু" : "Current"}</Badge> : null}
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">
                {money(p.price_bdt, locale)}
                <span className="text-sm font-normal text-slate-500">/{bn ? "মাস" : "mo"}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {p.bid_limit === null ? (bn ? "আনলিমিটেড বিড*" : "Unlimited bids*") : `${p.bid_limit} ${bn ? "বিড/মাস" : "bids/mo"}`}
              </p>
              <ul className="mt-3 flex-1 space-y-1.5 text-sm text-slate-600">
                {features.map((f) => <li key={f} className="flex gap-1.5"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> {f}</li>)}
              </ul>
              {p.price_bdt <= 0 ? (
                <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">{bn ? "ডিফল্ট প্ল্যান" : "Default plan"}</p>
              ) : (
                <div className="mt-4 space-y-2">
                  <form action={buyPlanAction}>
                    <input type="hidden" name="plan_id" value={p.id} />
                    <input type="hidden" name="cycle" value="monthly" />
                    <button className="btn-primary w-full">{bn ? "মাসিক কিনুন" : "Buy monthly"}</button>
                  </form>
                  {p.yearly_price_bdt ? (
                    <form action={buyPlanAction}>
                      <input type="hidden" name="plan_id" value={p.id} />
                      <input type="hidden" name="cycle" value="yearly" />
                      <button className="btn-outline w-full">
                        {bn ? "বাৎসরিক" : "Yearly"} · {money(p.yearly_price_bdt, locale)}
                      </button>
                    </form>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <CardPad className="mt-5">
        <h2 className="font-semibold text-navy-900">{bn ? "সাবস্ক্রিপশন ইতিহাস" : "Subscription history"}</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "কোনো সাবস্ক্রিপশন নেই।" : "No subscriptions yet."}</p> : (
          <div className="table-wrap mt-3">
            <table className="tbl">
              <thead><tr><th>{bn ? "প্ল্যান" : "Plan"}</th><th>{bn ? "শুরু" : "Start"}</th><th>{bn ? "মেয়াদ" : "Expiry"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th></tr></thead>
              <tbody>
                {history.map((s) => (
                  <tr key={s.id}>
                    <td>{bn ? s.name_bn : s.name_en}</td>
                    <td>{dt(s.start_date, locale)}</td>
                    <td>{dt(s.expiry_date, locale)}</td>
                    <td><Badge tone={s.status === "active" ? "green" : s.status === "expired" ? "amber" : "red"}>{s.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">
          {bn ? "* ফেয়ার-ইউজ নীতির অধীন। পেইড মেম্বারশিপ যাচাই বা গাড়ির যোগ্যতা বদলায় না।" : "* Subject to fair use. Paid membership never bypasses verification or vehicle eligibility."}
        </p>
      </CardPad>
    </div>
  );
}
