"use client";

import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/field";
import type { FormState } from "@/lib/nav";

export function ReviewForm({
  action, locale, orderId,
}: { action: (prev: FormState, fd: FormData) => Promise<FormState>; locale: "en" | "bn"; orderId: string }) {
  const bn = locale === "bn";
  return (
    <ActionForm action={action} locale={locale} successText={bn ? "রিভিউ সেভ হয়েছে।" : "Review saved."}>
      {(state) => (
        <div className="space-y-3">
          <input type="hidden" name="order_id" value={orderId} />
          <Field label={bn ? "রেটিং" : "Rating"} name="rating" required error={state?.fieldErrors?.rating}>
            <select id="rating" name="rating" className="input" required defaultValue="5">
              {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{"★".repeat(r)} ({r})</option>)}
            </select>
          </Field>
          <Field label={bn ? "মন্তব্য" : "Comment"} name="comment">
            <textarea id="comment" name="comment" className="input min-h-20" maxLength={1000} placeholder={bn ? "ডেলিভারি কেমন ছিল?" : "How was the delivery?"} />
          </Field>
          <SubmitButton className="btn-primary">{bn ? "রিভিউ জমা দিন" : "Submit review"}</SubmitButton>
        </div>
      )}
    </ActionForm>
  );
}
