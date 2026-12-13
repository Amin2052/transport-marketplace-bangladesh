import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { ActionForm, SubmitButton } from "@/components/forms";
import { changePasswordAction } from "@/app/actions/auth";
import { CardPad, Field, PageHeader } from "@/components/ui";
import { LangSwitch } from "@/components/lang-switch";
import { setLocaleAction } from "@/app/actions/auth";

export default async function SellerSettingsPage() {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <div>
      <PageHeader title={bn ? "সেটিংস" : "Settings"} subtitle={bn ? "পাসওয়ার্ড ও ভাষা।" : "Password and language."} />
      <div className="grid gap-5 lg:grid-cols-2">
        <CardPad>
          <h2 className="font-semibold text-navy-900">{bn ? "পাসওয়ার্ড বদলান" : "Change password"}</h2>
          <ActionForm action={changePasswordAction} locale={locale} className="mt-3" successText={bn ? "পাসওয়ার্ড বদলানো হয়েছে। অন্য ডিভাইস থেকে লগআউট হয়েছে।" : "Password changed. Other devices were logged out."}>
            
            <div className="space-y-4">
              <Field label={bn ? "বর্তমান পাসওয়ার্ড" : "Current password"} name="current_password" required>
                <input id="current_password" name="current_password" type="password" className="input" required autoComplete="current-password" />
              </Field>
              <Field label={bn ? "নতুন পাসওয়ার্ড" : "New password"} name="new_password" required hint={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}>
                <input id="new_password" name="new_password" type="password" className="input" required minLength={8} autoComplete="new-password" />
              </Field>
              <SubmitButton className="btn-primary">{bn ? "পাসওয়ার্ড সেভ করুন" : "Save password"}</SubmitButton>
            </div>
          
          </ActionForm>
        </CardPad>
        <CardPad>
          <h2 className="font-semibold text-navy-900">{bn ? "ভাষা" : "Language"}</h2>
          <p className="mt-1 text-sm text-slate-600">{bn ? "ইন্টারফেসের ভাষা বদলান।" : "Switch the interface language."}</p>
          <div className="mt-3 rounded-lg border border-slate-200 px-3 py-2"><LangSwitch locale={locale} action={setLocaleAction} /></div>
          <h2 className="mt-6 font-semibold text-navy-900">{bn ? "অ্যাকাউন্ট" : "Account"}</h2>
          <p className="mt-1 text-sm text-slate-600">{user.email} · {user.phone}</p>
          <p className="mt-1 text-xs text-slate-500">{bn ? "ইমেইল বা মোবাইল বদলাতে সাপোর্টে যোগাযোগ করুন।" : "Contact support to change your email or mobile number."}</p>
        </CardPad>
      </div>
    </div>
  );
}
