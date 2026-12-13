import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { money } from "@/lib/format";
import { Badge } from "@/components/ui";

export const metadata: Metadata = { title: "Membership plans" };

export default async function PricingPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  let plans: any[] = [];
  try {
    plans = all<any>("SELECT * FROM subscription_plans WHERE active=1 ORDER BY sort_order, price_bdt");
  } catch { /* first boot */ }

  return (
    <main className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
          {bn ? "সহজ, স্বচ্ছ মেম্বারশিপ" : "Simple, transparent membership"}
        </h1>
        <p className="mt-3 text-slate-600">
          {bn
            ? "সেলারদের জন্য সবসময় ফ্রি। ট্রান্সপোর্টাররা নিজের কাজের পরিমাণ অনুযায়ী প্ল্যান বাছেন।"
            : "Free forever for sellers. Transporters choose a plan that fits their volume."}
        </p>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-3">
        {plans.map((p) => {
          const features: string[] = String((bn ? p.features_bn : p.features_en) ?? "").split("\n").filter(Boolean);
          const highlight = p.code === "standard";
          return (
            <div key={p.id} className={`card flex flex-col p-5 ${highlight ? "ring-2 ring-sky-500" : ""}`}>
              <div className="flex items-center justify-between">
                <p className="font-semibold text-navy-900">{bn ? p.name_bn : p.name_en}</p>
                {highlight ? <Badge tone="blue">{bn ? "জনপ্রিয়" : "Popular"}</Badge> : null}
                {p.featured_profile ? <Badge tone="amber">{bn ? "ফিচার্ড" : "Featured"}</Badge> : null}
              </div>
              <p className="mt-3 text-3xl font-bold text-navy-900">
                {money(p.price_bdt, locale)}
                <span className="text-sm font-normal text-slate-500">/{bn ? "মাস" : "month"}</span>
              </p>
              {p.yearly_price_bdt ? (
                <p className="mt-1 text-xs text-slate-500">
                  {bn ? "বাৎসরিক" : "Yearly"}: {money(p.yearly_price_bdt, locale)}
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">{bn ? "মাসিক" : "Monthly"}</p>
              )}
              <p className="mt-2 text-sm font-medium text-sky-700">
                {p.bid_limit === null ? (bn ? "আনলিমিটেড বিড*" : "Unlimited bids*") : `${p.bid_limit} ${bn ? "বিড / মাস" : "bids / month"}`}
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                {features.map((f) => (
                  <li key={f} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> {f}</li>
                ))}
              </ul>
              <Link href="/register/transporter" className={`mt-5 ${highlight ? "btn-accent" : "btn-outline"}`}>
                {bn ? "শুরু করুন" : "Get started"}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mx-auto mt-8 max-w-5xl space-y-3 text-sm text-slate-600">
        <p>{bn ? "* ফেয়ার-ইউজ নীতির অধীন। অপব্যবহার দেখা গেলে সীমাবদ্ধ করা হতে পারে।" : "* Subject to a fair-use policy. Limits may apply if abuse is detected."}</p>
        <p>
          {bn
            ? "পেইড সাবস্ক্রিপশন শুধু যাচাইকৃত পেমেন্টের পর চালু হয়। মেয়াদ শেষে ফ্রি প্ল্যানে ফিরে আসে, কিন্তু চলমান অর্ডার দেখা যায়।"
            : "A paid subscription activates only after a verified payment. When it expires you return to the free plan, but accepted orders stay accessible."}
        </p>
        <p>
          {bn
            ? "ভাড়া সেলার সরাসরি ট্রান্সপোর্টারকে দেন। প্ল্যাটফর্ম শুধু মেম্বারশিপ ফি নেয়।"
            : "Freight is paid by the seller directly to the transporter. The platform collects membership fees only."}
        </p>
      </div>
    </main>
  );
}
