import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { Alert, CardPad, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { saveGatewaysAction, saveSettingsAction } from "@/app/actions/admin";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const settings = Object.fromEntries(all<any>("SELECT key, value FROM system_settings").map((r) => [r.key, r.value]));
  const gatewayLabel = settings.gateway_label ?? (bn ? "স্যান্ডবক্স গেটওয়ে" : "Sandbox gateway");
  const configuredGateway = process.env.PAYMENT_GATEWAY ?? "sandbox";

  return (
    <div>
      <PageHeader
        title={bn ? "সিস্টেম সেটিংস" : "System settings"}
        subtitle={bn ? "সাইটের তথ্য, নোটিফিকেশন নীতি ও রক্ষণাবেক্ষণ মোড।" : "Site details, notification policy and maintenance mode."}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <form action={saveSettingsAction} className="space-y-5">
        <CardPad>
          <h2 className="section-title">{bn ? "সাইট তথ্য" : "Site details"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="site_name_en">Site name (EN)</label>
              <input id="site_name_en" name="site_name_en" className="input" defaultValue={settings.site_name_en ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="site_name_bn">সাইটের নাম (বাংলা)</label>
              <input id="site_name_bn" name="site_name_bn" className="input" defaultValue={settings.site_name_bn ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="contact_phone">{bn ? "ফোন" : "Phone"}</label>
              <input id="contact_phone" name="contact_phone" className="input" defaultValue={settings.contact_phone ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="contact_email">{bn ? "ইমেইল" : "Email"}</label>
              <input id="contact_email" name="contact_email" type="email" className="input" defaultValue={settings.contact_email ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="contact_address_en">Address (EN)</label>
              <input id="contact_address_en" name="contact_address_en" className="input" defaultValue={settings.contact_address_en ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="contact_address_bn">ঠিকানা (বাংলা)</label>
              <input id="contact_address_bn" name="contact_address_bn" className="input" defaultValue={settings.contact_address_bn ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="facebook_url">Facebook URL</label>
              <input id="facebook_url" name="facebook_url" className="input" defaultValue={settings.facebook_url ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="linkedin_url">LinkedIn URL</label>
              <input id="linkedin_url" name="linkedin_url" className="input" defaultValue={settings.linkedin_url ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="support_hours">{bn ? "সাপোর্ট সময়" : "Support hours"}</label>
              <input id="support_hours" name="support_hours" className="input" defaultValue={settings.support_hours ?? ""} />
            </div>
          </div>
        </CardPad>

        <CardPad>
          <h2 className="section-title">{bn ? "বিডিং ও অর্ডার নীতি" : "Bidding and order policy"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="min_bid_price">{bn ? "সর্বনিম্ন বিড (৳)" : "Minimum bid (৳)"}</label>
              <input id="min_bid_price" name="min_bid_price" type="number" min="1" className="input" defaultValue={settings.min_bid_price ?? "100"} />
            </div>
            <div>
              <label className="label" htmlFor="auto_complete_days">{bn ? "স্বয়ংক্রিয় সম্পন্নকরণ (দিন, ০ = বন্ধ)" : "Auto-complete (days, 0 = off)"}</label>
              <input id="auto_complete_days" name="auto_complete_days" type="number" min="0" className="input" defaultValue={settings.auto_complete_days ?? "0"} />
              <p className="mt-1 text-xs text-slate-500">{bn ? "০ রাখলে শুধু সেলার নিশ্চিত করলেই অর্ডার সম্পন্ন হয়।" : "With 0, only seller confirmation completes an order."}</p>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="withdrawn_bids_count" value="1" defaultChecked={settings.withdrawn_bids_count === "1"} className="mt-1 h-4 w-4 rounded border-slate-300" />
              <span>{bn ? "প্রত্যাহৃত বিডও মাসিক সীমায় গণনা হবে" : "Withdrawn bids count toward the monthly limit"}</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="maintenance_mode_value" value="1" defaultChecked={settings.maintenance_mode === "1"} className="mt-1 h-4 w-4 rounded border-slate-300" />
              <span>{bn ? "রক্ষণাবেক্ষণ মোড (পাবলিক সাইট বন্ধ)" : "Maintenance mode (public site closed)"}</span>
            </label>
          </div>
        </CardPad>

        <div className="flex justify-end">
          <button className="btn-primary">{bn ? "সেটিংস সেভ করুন" : "Save settings"}</button>
        </div>
      </form>

      <CardPad className="mt-5">
        <h2 className="section-title">{bn ? "পেমেন্ট গেটওয়ে" : "Payment gateway"}</h2>
        <Alert tone="info">
          {bn
            ? `বর্তমানে "${configuredGateway}" গেটওয়ে সক্রিয়। আসল গেটওয়ে (SSLCommerz/bKash) চালু করতে PAYMENT_GATEWAY ও GATEWAY_CALLBACK_SECRET এনভায়রনমেন্ট ভেরিয়েবল সেট করুন। গোপন চাবি কখনো ডেটাবেজে সেভ হয় না।`
            : `The "${configuredGateway}" gateway is active. To go live with SSLCommerz or bKash, set PAYMENT_GATEWAY and GATEWAY_CALLBACK_SECRET environment variables. Secrets are never stored in the database.`}
        </Alert>
        <form action={saveGatewaysAction} className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="gateway_label">{bn ? "প্রদর্শিত নাম" : "Display label"}</label>
            <input id="gateway_label" name="gateway_label" className="input" defaultValue={gatewayLabel} />
          </div>
          <button className="btn-outline">{bn ? "সেভ" : "Save"}</button>
        </form>
        <p className="mt-3 text-xs text-slate-500">
          Callback endpoint: <code className="rounded bg-slate-100 px-1">POST /api/v1/payments/callback</code> — HMAC signature, amount check, replay protection.
        </p>
      </CardPad>

      <CardPad className="mt-5">
        <h2 className="section-title">{bn ? "নোটিফিকেশন চ্যানেল" : "Notification channels"}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {bn
            ? `SMS ও ইমেইল ডেলিভারি মোড: ${process.env.OTP_DELIVERY ?? "screen"}. প্রোডাকশনে OTP_DELIVERY=sms এবং SMS/email API কী সেট করুন; না থাকলে কোড স্ক্রিনে দেখানো হয় (শুধু টেস্টের জন্য)।`
            : `SMS and email delivery mode: ${process.env.OTP_DELIVERY ?? "screen"}. In production set OTP_DELIVERY=sms and the SMS/email API keys; without keys the code is shown on screen for testing only.`}
        </p>
      </CardPad>
    </div>
  );
}
