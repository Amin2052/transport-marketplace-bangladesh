import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/forms";
import { registerSellerAction } from "@/app/actions/auth";
import { Field } from "@/components/ui";
import { LocationFields } from "@/components/location-fields";

export const metadata: Metadata = { title: "Seller registration" };

export default async function RegisterSellerPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  let locations: any[] = [];
  try {
    locations = all<any>("SELECT * FROM locations WHERE active=1 ORDER BY division, district");
  } catch { /* first boot */ }

  return (
    <main className="container-page py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{bn ? "সেলার রেজিস্ট্রেশন" : "Seller registration"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {bn ? "ফ্রি অ্যাকাউন্ট। যাচাইয়ের পর অর্ডার পোস্ট করতে পারবেন।" : "Free account. You can post orders after verification."}
        </p>

        <div className="card-pad mt-6">
          <ActionForm action={registerSellerAction} locale={locale}>
            
            <div className="space-y-7">
              <section>
                <h2 className="text-base font-semibold text-navy-900">{bn ? "ব্যক্তিগত তথ্য" : "Your details"}</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "পূর্ণ নাম" : "Full name"} name="full_name" required>
                    <input id="full_name" name="full_name" className="input" required maxLength={120} autoComplete="name" />
                  </Field>
                  <Field label={bn ? "মোবাইল নম্বর" : "Mobile number"} name="phone" required hint="01XXXXXXXXX">
                    <input id="phone" name="phone" className="input" required inputMode="tel" autoComplete="tel" placeholder="017XXXXXXXX" />
                  </Field>
                  <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
                    <input id="email" name="email" type="email" className="input" required autoComplete="email" />
                  </Field>
                  <Field label={bn ? "এনআইডি নম্বর" : "NID number"} name="nid_number">
                    <input id="nid_number" name="nid_number" className="input" inputMode="numeric" maxLength={20} />
                  </Field>
                  <Field label={bn ? "পাসওয়ার্ড" : "Password"} name="password" required hint={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}>
                    <input id="password" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" />
                  </Field>
                  <Field label={bn ? "পাসওয়ার্ড নিশ্চিত করুন" : "Confirm password"} name="confirm_password" required>
                    <input id="confirm_password" name="confirm_password" type="password" className="input" required minLength={8} autoComplete="new-password" />
                  </Field>
                </div>
              </section>

              <section>
                <h2 className="text-base font-semibold text-navy-900">{bn ? "ব্যবসার তথ্য" : "Business details"}</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "কোম্পানির নাম" : "Company name"} name="company_name">
                    <input id="company_name" name="company_name" className="input" maxLength={120} />
                  </Field>
                  <Field label={bn ? "ব্যবসার ঠিকানা" : "Business address"} name="business_address" required>
                    <input id="business_address" name="business_address" className="input" required maxLength={300} />
                  </Field>
                </div>
                <div className="mt-4">
                  <LocationFields locations={locations} locale={locale} />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label={bn ? "প্রোফাইল ছবি" : "Profile photo"} name="photo" hint="JPG/PNG/WebP, max 5 MB">
                    <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                  </Field>
                  <Field label={bn ? "এনআইডি কপি" : "NID document"} name="nid_document" hint="JPG/PNG/PDF, max 8 MB">
                    <input id="nid_document" name="nid_document" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" />
                  </Field>
                </div>
              </section>

              <label className="flex items-start gap-2.5 text-sm text-slate-700">
                <input type="checkbox" name="agree" value="1" className="mt-1 h-4 w-4 rounded border-slate-300" required />
                <span>
                  {bn ? "আমি " : "I agree to the "}
                  <Link href="/terms" className="font-medium text-sky-700 hover:underline">{bn ? "শর্তাবলী" : "terms"}</Link>
                  {bn ? " ও " : " and "}
                  <Link href="/privacy-policy" className="font-medium text-sky-700 hover:underline">{bn ? "গোপনীয়তা নীতি" : "privacy policy"}</Link>
                  {bn ? " মেনে নিচ্ছি।" : "."}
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
