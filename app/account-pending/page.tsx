import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { get } from "@/lib/db";
import { ACCOUNT_STATUS_LABEL, label } from "@/lib/format";
import { resubmitAccountAction } from "@/app/actions/auth";
import { Alert, Badge, CardPad } from "@/components/ui";
import { InlineForm } from "@/components/forms";

export const metadata: Metadata = { title: "Account status" };

export default async function AccountPendingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin" || user.status === "approved") redirect(homeFor(user.role));
  const locale = await getLocale();
  const bn = locale === "bn";
  const profile = user.role === "seller"
    ? get<any>("SELECT * FROM seller_profiles WHERE user_id = ?", user.id)
    : get<any>("SELECT * FROM transporter_profiles WHERE user_id = ?", user.id);
  const docs = get<{ c: number }>("SELECT COUNT(*) c FROM verification_documents WHERE owner_id = ?", user.id)?.c ?? 0;

  return (
    <main className="container-page py-12">
      <div className="mx-auto max-w-xl">
        <CardPad>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock size={22} /></span>
            <div>
              <h1 className="text-xl font-bold text-navy-900">
                {bn ? "আপনার অ্যাকাউন্ট এখনো সক্রিয় নয়" : "Your account is not active yet"}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">{profile?.full_name ?? user.email}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
            <span className="text-slate-600">{bn ? "বর্তমান অবস্থা" : "Current status"}</span>
            <Badge tone={user.status === "rejected" ? "red" : "amber"}>{label(ACCOUNT_STATUS_LABEL, user.status, locale)}</Badge>
          </div>

          {!user.phone_verified || !user.email_verified ? (
            <div className="mt-4">
              <Alert tone="warning">
                {bn ? "প্রথমে মোবাইল ও ইমেইল যাচাই করুন।" : "First verify your mobile number and email."}
              </Alert>
              <Link href="/verify" className="btn-primary mt-3">{bn ? "যাচাই করুন" : "Verify now"}</Link>
            </div>
          ) : null}

          {user.status === "rejected" ? (
            <div className="mt-4 space-y-3">
              <Alert tone="error">
                <span className="font-semibold">{bn ? "প্রত্যাখ্যানের কারণ:" : "Rejection reason:"}</span>{" "}
                {user.rejection_reason || (bn ? "কারণ দেওয়া হয়নি।" : "No reason given.")}
              </Alert>
              <p className="text-sm text-slate-600">
                {bn
                  ? "তথ্য বা কাগজপত্র ঠিক করে আবার জমা দিতে পারেন।"
                  : "Correct your information or documents, then submit again."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href={user.role === "seller" ? "/seller/profile" : "/transporter/profile"} className="btn-outline">
                  {bn ? "প্রোফাইল ঠিক করুন" : "Update profile"}
                </Link>
                <InlineForm action={resubmitAccountAction} confirm={bn ? "পুনরায় জমা দেবেন?" : "Resubmit for review?"}>
                  <button className="btn-primary">{bn ? "পুনরায় জমা দিন" : "Resubmit for review"}</button>
                </InlineForm>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <p>
                {bn
                  ? "অ্যাডমিন আপনার অ্যাকাউন্ট ও কাগজপত্র (মোট " + docs + "টি) পর্যালোচনা করছেন। সাধারণত ১–২ কর্মদিবস লাগে।"
                  : "An admin is reviewing your account and your " + docs + " uploaded document(s). This usually takes 1–2 working days."}
              </p>
              <p>{bn ? "অনুমোদনের পর আপনি ইমেইল ও ইন-অ্যাপ নোটিফিকেশন পাবেন।" : "You will get an email and an in-app notification when it is approved."}</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <Link href="/" className="btn-outline">{bn ? "ওয়েবসাইটে ফিরুন" : "Back to website"}</Link>
            <a href="/api/auth/logout" className="btn-ghost">{bn ? "লগআউট" : "Log out"}</a>
          </div>
        </CardPad>
      </div>
    </main>
  );
}
