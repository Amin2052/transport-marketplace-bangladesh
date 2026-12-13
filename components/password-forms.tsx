"use client";

import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/field";
import { forgotPasswordAction, resetPasswordAction } from "@/app/actions/auth";
import type { FormState } from "@/lib/nav";

export function ForgotForm({ locale }: { locale: "en" | "bn" }) {
  const bn = locale === "bn";
  return (
    <ActionForm
      action={forgotPasswordAction}
      locale={locale}
      successText={bn ? "রিসেট লিংক তৈরি হয়েছে (নিচে দেখুন)।" : "Reset link created (see below)."}
    >
      {(state: FormState) => (
        <div className="space-y-4">
          <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
            <input id="email" name="email" type="email" className="input" required autoComplete="email" />
          </Field>
          {state?.message && state.message !== "sent" ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <p className="font-medium text-navy-800">{bn ? "ডেভেলপমেন্ট রিসেট লিংক" : "Development reset link"}</p>
              <Link href={`/reset-password?token=${state.message}`} className="mt-1 block break-all font-mono text-sky-700 hover:underline">
                /reset-password?token={state.message}
              </Link>
            </div>
          ) : null}
          <SubmitButton className="btn-primary w-full">{bn ? "রিসেট লিংক তৈরি করুন" : "Create reset link"}</SubmitButton>
        </div>
      )}
    </ActionForm>
  );
}

export function ResetForm({ locale, token }: { locale: "en" | "bn"; token: string }) {
  const bn = locale === "bn";
  return (
    <ActionForm
      action={resetPasswordAction}
      locale={locale}
      successText={bn ? "পাসওয়ার্ড পরিবর্তন হয়েছে।" : "Password changed."}
    >
      {(state: FormState) => (
        <div className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <Field label={bn ? "নতুন পাসওয়ার্ড" : "New password"} name="password" required hint={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"} error={state?.fieldErrors?.password}>
            <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label={bn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm password"} name="confirm_password" required error={state?.fieldErrors?.confirm_password}>
            <input id="confirm_password" name="confirm_password" type="password" className="input" required minLength={8} autoComplete="new-password" />
          </Field>
          <SubmitButton className="btn-primary w-full">{bn ? "পাসওয়ার্ড সেভ করুন" : "Save password"}</SubmitButton>
          {state?.message === "reset_done" ? (
            <Link href="/login" className="btn-outline w-full">{bn ? "লগইন করুন" : "Go to login"}</Link>
          ) : null}
        </div>
      )}
    </ActionForm>
  );
}
