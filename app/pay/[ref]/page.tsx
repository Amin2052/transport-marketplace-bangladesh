import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { money } from "@/lib/format";
import { sandboxPayAction } from "@/app/actions/payment";
import { Alert, Badge, KeyValue } from "@/components/ui";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const locale = await getLocale();
  const bn = locale === "bn";
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/pay/${ref}`);
  const txn = get<any>(
    `SELECT t.*, p.name_en, p.name_bn, p.duration_days FROM subscription_transactions t
     JOIN subscription_plans p ON p.id = t.plan_id WHERE t.txn_ref = ?`, ref);
  const forbidden = !txn || txn.transporter_id !== user.id || user.role !== "transporter";

  return (
    <main className="grid min-h-dvh place-items-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-3 flex items-center justify-between">
          <Link href="/transporter/membership" className="text-sm font-semibold text-navy-700 hover:underline">
            ← {bn ? "মেম্বারশিপে ফিরুন" : "Back to membership"}
          </Link>
          <Badge tone="amber">{bn ? "স্যান্ডবক্স গেটওয়ে" : "Sandbox gateway"}</Badge>
        </div>
        <div className="card overflow-hidden">
          <div className="bg-navy-900 px-5 py-4 text-white">
            <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={16} /> {bn ? "নিরাপদ চেকআউট" : "Secure checkout"}</p>
            <p className="mt-1 text-xs text-navy-200">
              {bn ? "পেমেন্ট সার্ভারে যাচাই না হওয়া পর্যন্ত সাবস্ক্রিপশন চালু হয় না।" : "The subscription activates only after server-side verification."}
            </p>
          </div>
          <div className="p-5">
            {forbidden ? (
              <Alert tone="error">{bn ? "এই পেমেন্টটি আপনার নয়।" : "This payment does not belong to you."}</Alert>
            ) : txn.status !== "pending" ? (
              <Alert tone={txn.status === "success" ? "success" : "error"}>
                {txn.status === "success"
                  ? (bn ? "এই পেমেন্ট সম্পন্ন হয়েছে।" : "This payment is already complete.")
                  : (bn ? "এই পেমেন্ট ব্যর্থ হয়েছে। নতুন পেমেন্ট শুরু করুন।" : "This payment failed. Start a new payment.")}
              </Alert>
            ) : (
              <>
                <KeyValue
                  items={[
                    [bn ? "প্ল্যান" : "Plan", bn ? txn.name_bn : txn.name_en],
                    [bn ? "সময়কাল" : "Billing cycle", txn.billing_cycle === "yearly" ? (bn ? "বাৎসরিক" : "Yearly") : (bn ? "মাসিক" : "Monthly")],
                    [bn ? "ট্রানজেকশন" : "Transaction", <span className="font-mono text-xs">{txn.txn_ref}</span>],
                    [bn ? "মেয়াদ" : "Duration", `${txn.duration_days} ${bn ? "দিন" : "days"}`],
                  ]}
                />
                <div className="mt-5 flex items-baseline justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm text-slate-600">{bn ? "মোট" : "Total"}</span>
                  <span className="text-2xl font-bold text-navy-900">{money(txn.amount, locale)}</span>
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock size={13} /> {bn ? "এই পাতাটি টেস্ট পেমেন্টের জন্য। আসল গেটওয়ে সংযুক্ত হলে এখানেই রিডাইরেক্ট হবে।" : "This page is for test payments. A live gateway will redirect from here."}
                </p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  <form action={sandboxPayAction}>
                    <input type="hidden" name="txn_ref" value={txn.txn_ref} />
                    <input type="hidden" name="outcome" value="success" />
                    <button className="btn-primary w-full">{bn ? "পেমেন্ট সফল করুন" : "Pay now (success)"}</button>
                  </form>
                  <form action={sandboxPayAction}>
                    <input type="hidden" name="txn_ref" value={txn.txn_ref} />
                    <input type="hidden" name="outcome" value="fail" />
                    <button className="btn-outline w-full">{bn ? "ব্যর্থ পেমেন্ট পরীক্ষা" : "Simulate failure"}</button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
