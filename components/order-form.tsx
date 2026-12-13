"use client";

import { ActionForm, SubmitButton } from "@/components/forms";
import { Field } from "@/components/field";
import { LocationFields } from "@/components/location-fields";
import type { FormState } from "@/lib/nav";

type Cat = { id: string; name_en: string; name_bn: string };
type Loc = { division: string; division_bn: string; district: string; district_bn: string };
type Order = Record<string, any> | undefined;

export function OrderForm({
  action, locale, categories, vehicleTypes, locations, order, mode,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  locale: "en" | "bn";
  categories: Cat[];
  vehicleTypes: Cat[];
  locations: Loc[];
  order?: Order;
  mode: "create" | "edit";
}) {
  const bn = locale === "bn";
  const dateVal = (v: any) => (v ? String(v).slice(0, 10) : "");
  const dtVal = (v: any) => (v ? new Date(v).toISOString().slice(0, 16) : "");

  return (
    <ActionForm action={action} locale={locale}>
      {(state: FormState) => (
        <div className="space-y-6">
          {order?.id ? <input type="hidden" name="order_id" value={order.id} /> : null}

          <section className="card-pad">
            <h2 className="section-title">{bn ? "১. পণ্যের তথ্য" : "1. Product information"}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={bn ? "পণ্যের নাম" : "Product name"} name="product_name" required error={state?.fieldErrors?.product_name}>
                <input id="product_name" name="product_name" className="input" required maxLength={160} defaultValue={order?.product_name ?? ""} />
              </Field>
              <Field label={bn ? "ক্যাটাগরি" : "Category"} name="category_id" required error={state?.fieldErrors?.category_id}>
                <select id="category_id" name="category_id" className="input" required defaultValue={order?.category_id ?? ""}>
                  <option value="">{bn ? "বাছাই করুন" : "Select category"}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{bn ? c.name_bn : c.name_en}</option>)}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label={bn ? "পণ্যের বিবরণ" : "Product description"}>
                  <textarea id="product_description" name="product_description" className="input min-h-24" maxLength={2000} defaultValue={order?.product_description ?? ""} />
                </Field>
              </div>
              <Field label={bn ? "ওজন" : "Weight"} name="weight" required error={state?.fieldErrors?.weight}>
                <input id="weight" name="weight" type="number" min="0.01" step="0.01" className="input" required defaultValue={order?.weight ?? ""} />
              </Field>
              <Field label={bn ? "ওজনের একক" : "Weight unit"} name="weight_unit" required>
                <select id="weight_unit" name="weight_unit" className="input" required defaultValue={order?.weight_unit ?? "ton"}>
                  <option value="kg">{bn ? "কেজি" : "KG"}</option>
                  <option value="ton">{bn ? "টন" : "Ton"}</option>
                </select>
              </Field>
              <Field label={bn ? "পণ্যের অবস্থা" : "Product condition"} name="product_condition" required>
                <select id="product_condition" name="product_condition" className="input" required defaultValue={order?.product_condition ?? "dry"}>
                  <option value="dry">{bn ? "শুকনো" : "Dry"}</option>
                  <option value="wet">{bn ? "ভেজা" : "Wet"}</option>
                </select>
              </Field>
              <Field label={bn ? "প্যাকেজিং" : "Packaging"} name="packaging_type" required>
                <select id="packaging_type" name="packaging_type" className="input" required defaultValue={order?.packaging_type ?? "Bag"}>
                  {["Bag", "Box", "Drum", "Other"].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label={bn ? "প্যাকেজ সংখ্যা" : "Number of packages"} name="package_count">
                <input id="package_count" name="package_count" type="number" min="1" step="1" className="input" defaultValue={order?.package_count ?? 1} />
              </Field>
              <Field label={bn ? "বিশেষ নির্দেশনা" : "Special handling"} hint={bn ? "যেমন: ভাঙা যাবে না, ঠান্ডা রাখতে হবে" : "e.g. fragile, keep cool"}>
                <input id="special_handling" name="special_handling" className="input" maxLength={300} defaultValue={order?.special_handling ?? ""} />
              </Field>
              <div className="sm:col-span-2">
                <Field label={bn ? "পণ্যের ছবি" : "Product images"} hint={bn ? "একাধিক ছবি দেওয়া যায় (JPG/PNG/WebP, ৫MB পর্যন্ত)" : "You can add several images (JPG/PNG/WebP, up to 5 MB each)"}>
                  <input id="images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" className="input" />
                </Field>
              </div>
            </div>
          </section>

          <section className="card-pad">
            <h2 className="section-title">{bn ? "২. পিকআপ" : "2. Pickup"}</h2>
            <div className="mt-4 space-y-4">
              <LocationFields locations={locations} locale={locale} prefix="pickup_" values={{ division: order?.pickup_division, district: order?.pickup_district, upazila: order?.pickup_upazila }} errors={state?.fieldErrors} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={bn ? "এলাকা" : "Area"} name="pickup_area">
                  <input id="pickup_area" name="pickup_area" className="input" maxLength={120} defaultValue={order?.pickup_area ?? ""} />
                </Field>
                <Field label={bn ? "সম্পূর্ণ ঠিকানা" : "Full pickup address"} name="pickup_address" required error={state?.fieldErrors?.pickup_address}>
                  <input id="pickup_address" name="pickup_address" className="input" required maxLength={300} defaultValue={order?.pickup_address ?? ""} />
                </Field>
                <Field label={bn ? "পিকআপ যোগাযোগ" : "Pickup contact person"} name="pickup_contact_name" required error={state?.fieldErrors?.pickup_contact_name}>
                  <input id="pickup_contact_name" name="pickup_contact_name" className="input" required maxLength={120} defaultValue={order?.pickup_contact_name ?? ""} />
                </Field>
                <Field label={bn ? "পিকআপ ফোন" : "Pickup contact number"} name="pickup_contact_phone" required error={state?.fieldErrors?.pickup_contact_phone}>
                  <input id="pickup_contact_phone" name="pickup_contact_phone" className="input" required inputMode="tel" maxLength={20} defaultValue={order?.pickup_contact_phone ?? ""} />
                </Field>
                <Field label={bn ? "পিকআপ তারিখ" : "Preferred pickup date"} name="pickup_date" required error={state?.fieldErrors?.pickup_date}>
                  <input id="pickup_date" name="pickup_date" type="date" className="input" required defaultValue={dateVal(order?.pickup_date)} />
                </Field>
                <Field label={bn ? "পিকআপ সময়" : "Preferred pickup time"} name="pickup_time">
                  <input id="pickup_time" name="pickup_time" type="time" className="input" defaultValue={order?.pickup_time ?? ""} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card-pad">
            <h2 className="section-title">{bn ? "৩. গন্তব্য" : "3. Destination"}</h2>
            <div className="mt-4 space-y-4">
              <LocationFields locations={locations} locale={locale} prefix="destination_" values={{ division: order?.destination_division, district: order?.destination_district, upazila: order?.destination_upazila }} errors={state?.fieldErrors} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={bn ? "এলাকা" : "Area"} name="destination_area">
                  <input id="destination_area" name="destination_area" className="input" maxLength={120} defaultValue={order?.destination_area ?? ""} />
                </Field>
                <Field label={bn ? "সম্পূর্ণ ডেলিভারি ঠিকানা" : "Full delivery address"} name="destination_address" required error={state?.fieldErrors?.destination_address}>
                  <input id="destination_address" name="destination_address" className="input" required maxLength={300} defaultValue={order?.destination_address ?? ""} />
                </Field>
                <Field label={bn ? "গ্রহণকারীর নাম" : "Receiver name"} name="receiver_name" required error={state?.fieldErrors?.receiver_name}>
                  <input id="receiver_name" name="receiver_name" className="input" required maxLength={120} defaultValue={order?.receiver_name ?? ""} />
                </Field>
                <Field label={bn ? "গ্রহণকারীর ফোন" : "Receiver phone"} name="receiver_phone" required error={state?.fieldErrors?.receiver_phone}>
                  <input id="receiver_phone" name="receiver_phone" className="input" required inputMode="tel" maxLength={20} defaultValue={order?.receiver_phone ?? ""} />
                </Field>
                <Field label={bn ? "প্রত্যাশিত ডেলিভারি তারিখ" : "Expected delivery date"} name="delivery_deadline">
                  <input id="delivery_deadline" name="delivery_deadline" type="date" className="input" defaultValue={dateVal(order?.delivery_deadline)} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card-pad">
            <h2 className="section-title">{bn ? "৪. গাড়ির চাহিদা" : "4. Vehicle requirements"}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={bn ? "প্রয়োজনীয় গাড়ির ধরন" : "Required vehicle type"} name="vehicle_type_id" required error={state?.fieldErrors?.vehicle_type_id}>
                <select id="vehicle_type_id" name="vehicle_type_id" className="input" required defaultValue={order?.vehicle_type_id ?? ""}>
                  <option value="">{bn ? "বাছাই করুন" : "Select vehicle type"}</option>
                  {vehicleTypes.map((v) => <option key={v.id} value={v.id}>{bn ? v.name_bn : v.name_en}</option>)}
                </select>
              </Field>
              <Field label={bn ? "সর্বনিম্ন ধারণক্ষমতা (টন)" : "Minimum capacity (tons)"}>
                <input id="min_capacity_tons" name="min_capacity_tons" type="number" min="0" step="0.1" className="input" defaultValue={order?.min_capacity_tons ?? 0} />
              </Field>
              <Field label={bn ? "কতটি গাড়ি দরকার" : "Vehicles required"} name="vehicles_required">
                <input id="vehicles_required" name="vehicles_required" type="number" min="1" step="1" className="input" defaultValue={order?.vehicles_required ?? 1} />
              </Field>
              <div className="flex flex-col justify-center gap-2 pt-2">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" name="covered_required" value="1" defaultChecked={!!order?.covered_required} className="h-4 w-4 rounded border-slate-300" />
                  {bn ? "কভারড গাড়ি দরকার" : "Covered vehicle required"}
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" name="refrigerated_required" value="1" defaultChecked={!!order?.refrigerated_required} className="h-4 w-4 rounded border-slate-300" />
                  {bn ? "রেফ্রিজারেটেড গাড়ি দরকার" : "Refrigerated vehicle required"}
                </label>
              </div>
              <div className="sm:col-span-2">
                <Field label={bn ? "অন্যান্য শর্ত" : "Other requirements"}>
                  <textarea id="other_requirements" name="other_requirements" className="input min-h-20" maxLength={500} defaultValue={order?.other_requirements ?? ""} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card-pad">
            <h2 className="section-title">{bn ? "৫. দাম ও বিডিং" : "5. Price and bidding"}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={bn ? "প্রত্যাশিত বাজেট (ঐচ্ছিক)" : "Expected budget (optional)"} hint={bn ? "না দিলেও চলবে। ট্রান্সপোর্টাররা নিজের দাম দেবে।" : "Optional. Transporters offer their own price."}>
                <input id="expected_budget" name="expected_budget" type="number" min="1" step="1" className="input" defaultValue={order?.expected_budget ?? ""} />
              </Field>
              <Field label={bn ? "বিডের শেষ সময়" : "Bidding deadline"} name="bidding_deadline" required error={state?.fieldErrors?.bidding_deadline}>
                <input id="bidding_deadline" name="bidding_deadline" type="datetime-local" className="input" required defaultValue={dtVal(order?.bidding_deadline)} />
              </Field>
              <Field label={bn ? "অর্ডারের মেয়াদ (ঐচ্ছিক)" : "Order expiry (optional)"}>
                <input id="expiry_date" name="expiry_date" type="date" className="input" defaultValue={dateVal(order?.expiry_date)} />
              </Field>
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:mt-6">
                {bn
                  ? "বিডিং খোলা থাকবে। বিড এলে অর্ডারের বড় পরিবর্তন বন্ধ হয়ে যাবে।"
                  : "Bidding stays open until the deadline. Once bids arrive, major edits are blocked."}
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {mode === "create" ? (
              <SubmitButton className="btn-outline" pendingText={bn ? "সেভ হচ্ছে…" : "Saving…"}> 
                <input type="hidden" name="intent" value="draft" />
                {bn ? "খসড়া সেভ করুন" : "Save as draft"}
              </SubmitButton>
            ) : null}
            <SubmitButton className="btn-primary" pendingText={bn ? "প্রকাশ হচ্ছে…" : "Publishing…"}>
              {mode === "create" ? (bn ? "অর্ডার প্রকাশ করুন" : "Publish order") : (bn ? "পরিবর্তন সেভ করুন" : "Save changes")}
            </SubmitButton>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
