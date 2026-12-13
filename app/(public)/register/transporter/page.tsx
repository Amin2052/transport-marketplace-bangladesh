import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/forms";
import { registerTransporterAction } from "@/app/actions/auth";
import { Field } from "@/components/ui";
import { LocationFields } from "@/components/location-fields";

export const metadata: Metadata = { title: "Transporter registration" };

export default async function RegisterTransporterPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  let locations: any[] = [];
  let vehicleTypes: any[] = [];
  try {
    locations = all<any>("SELECT * FROM locations WHERE active=1 ORDER BY division, district");
    vehicleTypes = all<any>("SELECT * FROM vehicle_types WHERE active=1 ORDER BY sort_order");
  } catch { /* first boot */ }

  return (
    <main className="container-page py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{bn ? "ট্রান্সপোর্টার রেজিস্ট্রেশন" : "Transporter registration"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {bn ? "ফ্রি প্ল্যানে শুরু করুন। যাচাইয়ের পর বিড করতে পারবেন।" : "Start on the free plan. You can bid after verification."}
        </p>

        <div className="card-pad mt-6">
          <ActionForm action={registerTransporterAction} locale={locale}>
            
            <div className="space-y-8">
              <section>
                <h2 className="text-base font-semibold text-navy-900">{bn ? "ব্যক্তিগত তথ্য" : "Personal information"}</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "পূর্ণ নাম" : "Full name"} name="full_name" required>
                    <input id="full_name" name="full_name" className="input" required maxLength={120} autoComplete="name" />
                  </Field>
                  <Field label={bn ? "মোবাইল নম্বর" : "Mobile number"} name="phone" required hint="01XXXXXXXXX">
                    <input id="phone" name="phone" className="input" required inputMode="tel" autoComplete="tel" />
                  </Field>
                  <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
                    <input id="email" name="email" type="email" className="input" required autoComplete="email" />
                  </Field>
                  <Field label={bn ? "এনআইডি নম্বর" : "NID number"} name="nid_number">
                    <input id="nid_number" name="nid_number" className="input" maxLength={20} inputMode="numeric" />
                  </Field>
                  <Field label={bn ? "পাসওয়ার্ড" : "Password"} name="password" required hint={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}>
                    <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
                  </Field>
                  <Field label={bn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm password"} name="confirm_password" required>
                    <input id="confirm_password" name="confirm_password" type="password" className="input" required minLength={8} autoComplete="new-password" />
                  </Field>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <Field label={bn ? "এনআইডি সামনের দিক" : "NID front"} name="nid_front" required>
                    <input id="nid_front" name="nid_front" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" required />
                  </Field>
                  <Field label={bn ? "এনআইডি পেছনের দিক" : "NID back"} name="nid_back" required>
                    <input id="nid_back" name="nid_back" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" required />
                  </Field>
                  <Field label={bn ? "প্রোফাইল ছবি" : "Profile photo"}>
                    <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                  </Field>
                </div>
              </section>

              <section>
                <h2 className="text-base font-semibold text-navy-900">{bn ? "ব্যবসার তথ্য" : "Business information"}</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "কোম্পানির নাম" : "Transport company name"} name="company_name" required>
                    <input id="company_name" name="company_name" className="input" required maxLength={120} />
                  </Field>
                  <Field label={bn ? "ট্রেড লাইসেন্স নম্বর" : "Trade licence number"} name="trade_license_number">
                    <input id="trade_license_number" name="trade_license_number" className="input" maxLength={60} />
                  </Field>
                  <Field label={bn ? "ব্যবসার ঠিকানা" : "Business address"} name="business_address" required>
                    <input id="business_address" name="business_address" className="input" required maxLength={300} />
                  </Field>
                  <Field label={bn ? "ট্রেড লাইসেন্স কপি" : "Trade licence document"}>
                    <input name="trade_license" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" />
                  </Field>
                </div>
                <div className="mt-4">
                  <LocationFields locations={locations} locale={locale} />
                </div>
                <div className="mt-4">
                  <Field label={bn ? "ব্যবসার বিবরণ" : "Business description"}>
                    <textarea name="business_description" className="input min-h-24" maxLength={1000} placeholder={bn ? "কোন রুটে কাজ করেন, অভিজ্ঞতা ইত্যাদি" : "Routes you cover, years of experience, and so on"} />
                  </Field>
                </div>
              </section>

              <section>
                <h2 className="text-base font-semibold text-navy-900">{bn ? "প্রথম গাড়ি" : "First vehicle"}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {bn ? "পরে ড্যাশবোর্ড থেকে আরও গাড়ি যোগ করতে পারবেন।" : "You can add more vehicles from your dashboard later."}
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "গাড়ির ধরন" : "Vehicle type"} name="vehicle_type_id" required>
                    <select id="vehicle_type_id" name="vehicle_type_id" className="input" required defaultValue="">
                      <option value="">{bn ? "বাছাই করুন" : "Select vehicle type"}</option>
                      {vehicleTypes.map((v) => (
                        <option key={v.id} value={v.id}>{bn ? v.name_bn : v.name_en}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={bn ? "রেজিস্ট্রেশন নম্বর" : "Registration number"} name="registration_number" required>
                    <input id="registration_number" name="registration_number" className="input" required maxLength={30} placeholder="Dhaka Metro-T 11-1234" />
                  </Field>
                  <Field label={bn ? "ধারণক্ষমতা (টন)" : "Capacity (tons)"} name="capacity_tons" required>
                    <input id="capacity_tons" name="capacity_tons" type="number" min="0.1" step="0.1" className="input" required />
                  </Field>
                  <Field label={bn ? "গাড়ির সংখ্যা" : "Number of vehicles"} name="quantity">
                    <input id="quantity" name="quantity" type="number" min="1" step="1" defaultValue={1} className="input" />
                  </Field>
                  <Field label={bn ? "গাড়ির কাগজ" : "Vehicle registration document"}>
                    <input name="vehicle_registration" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" />
                  </Field>
                  <Field label={bn ? "গাড়ির ছবি" : "Vehicle image"}>
                    <input name="vehicle_photo_1" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                  </Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-5 text-sm text-slate-700">
                  <label className="flex items-center gap-2"><input type="checkbox" name="covered" value="1" className="h-4 w-4 rounded border-slate-300" /> {bn ? "কভারড" : "Covered"}</label>
                  <label className="flex items-center gap-2"><input type="checkbox" name="refrigerated" value="1" className="h-4 w-4 rounded border-slate-300" /> {bn ? "রেফ্রিজারেটেড" : "Refrigerated"}</label>
                </div>
              </section>

              <label className="flex items-start gap-2.5 text-sm text-slate-700">
                <input type="checkbox" name="agree" value="1" className="mt-1 h-4 w-4 rounded border-slate-300" required />
                <span>
                  {bn ? "আমি " : "I agree to the "}
                  <Link href="/terms" className="font-medium text-sky-700 hover:underline">{bn ? "শর্তাবলী" : "terms"}</Link>
                  {bn ? " ও " : " and "}
                  <Link href="/privacy-policy" className="font-medium text-sky-700 hover:underline">{bn ? "গোপনীয়তা নীতি" : "privacy policy"}</Link>
                  {bn ? " মেনে নিচ্ছি। তথ্য সত্য।" : ". The information is true."}
                </span>
              </label>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <Link href="/login" className="btn-ghost">{bn ? "আগে থেকেই অ্যাকাউন্ট আছে?" : "Already have an account?"}</Link>
                <SubmitButton className="btn-primary sm:ml-auto" pendingText={bn ? "অ্যাকাউন্ট তৈরি হচ্ছে…" : "Creating account…"}>
                  {bn ? "রেজিস্টার করুন" : "Create account"}
                </SubmitButton>
              </div>
            </div>
          
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
