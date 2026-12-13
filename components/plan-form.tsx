"use client";

import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/field";
import type { FormState } from "@/lib/nav";

export function PlanForm({
  action, locale, plan,
}: { action: (prev: FormState, fd: FormData) => Promise<FormState>; locale: "en" | "bn"; plan?: any }) {
  const bn = locale === "bn";
  return (
    <ActionForm action={action} locale={locale}>
      {(state) => (
        <div className="space-y-3">
          {plan?.id ? <input type="hidden" name="plan_id" value={plan.id} /> : null}
          <div className="grid gap-3 sm:grid-cols-2">
            {!plan ? (
              <Field label={bn ? "কোড" : "Code"} name="code" required error={state?.fieldErrors?.code} hint="e.g. pro">
                <input id="code" name="code" className="input" required maxLength={30} />
              </Field>
            ) : null}
            <Field label={bn ? "নাম (English)" : "Name (English)"} name="name_en" required error={state?.fieldErrors?.name_en}>
              <input id="name_en" name="name_en" className="input" required defaultValue={plan?.name_en ?? ""} maxLength={60} />
            </Field>
            <Field label={bn ? "নাম (বাংলা)" : "Name (Bangla)"} name="name_bn" required error={state?.fieldErrors?.name_bn}>
              <input id="name_bn" name="name_bn" className="input" required defaultValue={plan?.name_bn ?? ""} maxLength={60} />
            </Field>
            <Field label={bn ? "মাসিক দাম (৳)" : "Monthly price (৳)"} name="price_bdt" required>
              <input id="price_bdt" name="price_bdt" type="number" min="0" step="1" className="input" required defaultValue={plan?.price_bdt ?? 0} />
            </Field>
            <Field label={bn ? "বাৎসরিক দাম (৳)" : "Yearly price (৳)"}>
              <input name="yearly_price_bdt" type="number" min="0" step="1" className="input" defaultValue={plan?.yearly_price_bdt ?? ""} />
            </Field>
            <Field label={bn ? "সময়কাল (দিন)" : "Duration (days)"} name="duration_days" required>
              <input id="duration_days" name="duration_days" type="number" min="1" step="1" className="input" required defaultValue={plan?.duration_days ?? 30} />
            </Field>
            <Field label={bn ? "মাসিক বিড সীমা" : "Monthly bid limit"} hint={bn ? "খালি রাখলে আনলিমিটেড" : "Leave blank for unlimited"}>
              <input name="bid_limit" type="number" min="1" step="1" className="input" defaultValue={plan?.bid_limit ?? ""} />
            </Field>
          </div>
          <Field label={bn ? "সুবিধা (English, প্রতি লাইনে একটি)" : "Features (English, one per line)"}>
            <textarea name="features_en" className="input min-h-20" defaultValue={plan?.features_en ?? ""} />
          </Field>
          <Field label={bn ? "সুবিধা (বাংলা)" : "Features (Bangla)"}>
            <textarea name="features_bn" className="input min-h-20" defaultValue={plan?.features_bn ?? ""} />
          </Field>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="featured_profile" value="1" defaultChecked={!!plan?.featured_profile} className="h-4 w-4 rounded border-slate-300" /> {bn ? "ফিচার্ড প্রোফাইল" : "Featured profile"}</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="active" value="1" defaultChecked={plan ? !!plan.active : true} className="h-4 w-4 rounded border-slate-300" /> {bn ? "সক্রিয়" : "Active"}</label>
          </div>
          <SubmitButton className="btn-outline w-full">{plan ? (bn ? "প্ল্যান সেভ" : "Save plan") : (bn ? "প্ল্যান তৈরি" : "Create plan")}</SubmitButton>
        </div>
      )}
    </ActionForm>
  );
}
