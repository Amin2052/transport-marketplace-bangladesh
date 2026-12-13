import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getCurrentUser, latestScreenOtp, otpDeliveryMode } from "@/lib/auth";
import { ActionForm, InlineForm, SubmitButton } from "@/components/forms";
import { completeVerificationAction, resendOtpAction, verifyOtpAction } from "@/app/actions/auth";
import { Alert, Field } from "@/components/ui";

export const metadata: Metadata = { title: "Verify your account" };

export default async function VerifyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = await getLocale();
  const bn = locale === "bn";
  const phoneOtp = latestScreenOtp(user.id, "phone");
  const emailOtp = latestScreenOtp(user.id, "email");
  const screenMode = otpDeliveryMode() === "screen";
  const done = user.phone_verified && user.email_verified;

  return (
    <main className="container-page py-10">
      <div className="mx-auto max-w-lg">
        <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200">
          <ShieldCheck size={14} /> {bn ? "অ্যাকাউন্ট যাচাই" : "Account verification"}
        </span>
        <h1 className="mt-4 text-2xl font-bold text-navy-900 sm:text-3xl">
          {bn ? "মোবাইল ও ইমেইল যাচাই করুন" : "Verify your mobile and email"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{user.email} · {user.phone}</p>

        {screenMode ? (
          <div className="mt-5">
            <Alert tone="warning">
              {bn
                ? "SMS ও ইমেইল প্রদানকারী এখনো সংযুক্ত নয়। টেস্টের জন্য কোড নিচে দেখানো হয়েছে।"
                : "The SMS and email providers are not connected yet. The codes are shown below for testing."}
            </Alert>
          </div>
        ) : null}

        <div className="mt-6 space-y-4">
          <div className="card-pad">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-navy-900">{bn ? "মোবাইল ওটিপি" : "Mobile OTP"}</h2>
              <span className={`pill ${user.phone_verified ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"}`}>
                {user.phone_verified ? (bn ? "যাচাই হয়েছে" : "Verified") : (bn ? "বাকি" : "Pending")}
              </span>
            </div>
            {user.phone_verified ? null : (
              <>
                {phoneOtp?.display_code ? (
                  <p className="mt-2 rounded-lg bg-slate-100 px-3 py-2 font-mono text-lg tracking-[0.3em] text-navy-900">{phoneOtp.display_code}</p>
                ) : null}
                <ActionForm action={verifyOtpAction} locale={locale} className="mt-3" successText={bn ? "মোবাইল যাচাই হয়েছে।" : "Mobile verified."}>
                  
                  <>
                    <input type="hidden" name="channel" value="phone" />
                    <Field label={bn ? "৬ সংখ্যার কোড" : "6-digit code"} name="phone_code">
                      <input id="phone_code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} className="input tracking-[0.3em]" required />
                    </Field>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <SubmitButton className="btn-primary">{bn ? "যাচাই করুন" : "Verify"}</SubmitButton>
                    </div>
                  </>
                
                </ActionForm>
                <InlineForm action={resendOtpAction} className="mt-2">
                  <input type="hidden" name="channel" value="phone" />
                  <button className="text-sm font-medium text-sky-700 hover:underline">{bn ? "নতুন কোড পাঠান" : "Send a new code"}</button>
                </InlineForm>
              </>
            )}
          </div>

          <div className="card-pad">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-navy-900">{bn ? "ইমেইল ওটিপি" : "Email OTP"}</h2>
              <span className={`pill ${user.email_verified ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"}`}>
                {user.email_verified ? (bn ? "যাচাই হয়েছে" : "Verified") : (bn ? "বাকি" : "Pending")}
              </span>
            </div>
            {user.email_verified ? null : (
              <>
                {emailOtp?.display_code ? (
                  <p className="mt-2 rounded-lg bg-slate-100 px-3 py-2 font-mono text-lg tracking-[0.3em] text-navy-900">{emailOtp.display_code}</p>
                ) : null}
                <ActionForm action={verifyOtpAction} locale={locale} className="mt-3" successText={bn ? "ইমেইল যাচাই হয়েছে।" : "Email verified."}>
                  
                  <>
                    <input type="hidden" name="channel" value="email" />
                    <Field label={bn ? "৬ সংখ্যার কোড" : "6-digit code"} name="email_code">
                      <input id="email_code" name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} className="input tracking-[0.3em]" required />
                    </Field>
                    <div className="mt-3">
                      <SubmitButton className="btn-primary">{bn ? "যাচাই করুন" : "Verify"}</SubmitButton>
                    </div>
                  </>
                
                </ActionForm>
                <InlineForm action={resendOtpAction} className="mt-2">
                  <input type="hidden" name="channel" value="email" />
                  <button className="text-sm font-medium text-sky-700 hover:underline">{bn ? "নতুন কোড পাঠান" : "Send a new code"}</button>
                </InlineForm>
              </>
            )}
          </div>

          <div className="card-pad">
            <h2 className="font-semibold text-navy-900">{bn ? "পরবর্তী ধাপ" : "Next step"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {bn
                ? "দুই চ্যানেল যাচাই হলে অ্যাডমিন আপনার তথ্য ও কাগজপত্র পর্যালোচনা করবেন।"
                : "After both channels are verified, an admin reviews your details and documents."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <InlineForm action={completeVerificationAction}>
                <button className={`btn-primary ${done ? "" : "pointer-events-none opacity-50"}`} disabled={!done}>
                  {bn ? "পর্যালোচনায় পাঠান" : "Send for review"}
                </button>
              </InlineForm>
              <Link href="/account-pending" className="btn-outline">{bn ? "অ্যাকাউন্ট স্ট্যাটাস" : "Account status"}</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
