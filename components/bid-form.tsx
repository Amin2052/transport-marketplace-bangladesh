"use client";

import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/field";
import type { FormState } from "@/lib/nav";

export function BidForm({
  action, locale, orderId, vehicles, bid, minPrice,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  locale: "en" | "bn";
  orderId: string;
  vehicles: { id: string; label: string }[];
  bid?: any;
  minPrice: number;
}) {
  const bn = locale === "bn";
  return (
    <ActionForm action={action} locale={locale}>
      {(state) => (
        <div className="space-y-4">
          <input type="hidden" name="order_id" value={orderId} />
          {bid?.id ? <input type="hidden" name="bid_id" value={bid.id} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={bn ? "প্রস্তাবিত মোট ভাড়া (৳)" : "Total offered price (৳)"} name="offered_price" required error={state?.fieldErrors?.offered_price} hint={`${bn ? "সর্বনিম্ন" : "Minimum"}: ৳${minPrice}`}>
              <input id="offered_price" name="offered_price" type="number" min={minPrice} step="1" className="input" required defaultValue={bid?.offered_price ?? ""} />
            </Field>
            <Field label={bn ? "আনুমানিক ডেলিভারি সময় (ঘণ্টা)" : "Estimated delivery time (hours)"} name="eta_hours" required error={state?.fieldErrors?.eta_hours}>
              <input id="eta_hours" name="eta_hours" type="number" min="1" step="1" className="input" required defaultValue={bid?.eta_hours ?? ""} />
            </Field>
          </div>
          <Field label={bn ? "কোন গাড়ি ব্যবহার করবেন" : "Vehicle you will use"} name="vehicle_id" required error={state?.fieldErrors?.vehicle_id}>
            <select id="vehicle_id" name="vehicle_id" className="input" required defaultValue={bid?.vehicle_id ?? ""}>
              <option value="">{bn ? "গাড়ি বাছাই করুন" : "Select a vehicle"}</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </Field>
          <Field label={bn ? "বার্তা (ঐচ্ছিক)" : "Message to the seller (optional)"}>
            <textarea id="additional_message" name="additional_message" className="input min-h-20" maxLength={500} defaultValue={bid?.additional_message ?? ""} placeholder={bn ? "যেমন: সকালে পিকআপ করতে পারব" : "e.g. I can pick up in the morning"} />
          </Field>
          <Field label={bn ? "বিডের বৈধতা (ঐচ্ছিক)" : "Bid validity (optional)"} hint={bn ? "এই তারিখের পরে বিড গ্রহণ করা যাবে না।" : "The seller cannot accept the bid after this date."}>
            <input id="valid_until" name="valid_until" type="date" className="input" defaultValue={bid?.valid_until ? String(bid.valid_until).slice(0, 10) : ""} />
          </Field>
          <SubmitButton className="btn-primary" pendingText={bn ? "জমা হচ্ছে…" : "Submitting…"}>
            {bid?.id ? (bn ? "বিড হালনাগাদ করুন" : "Update bid") : (bn ? "বিড জমা দিন" : "Submit bid")}
          </SubmitButton>
        </div>
      )}
    </ActionForm>
  );
}
