import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { ACCOUNT_STATUS_LABEL, dt, label } from "@/lib/format";
import { ActionForm, SubmitButton } from "@/components/forms";
import { updateSellerProfileAction } from "@/app/actions/seller";
import { Badge, CardPad, Field, KeyValue, PageHeader } from "@/components/ui";

export default async function SellerProfilePage() {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const p = get<any>("SELECT * FROM seller_profiles WHERE user_id = ?", user.id);
  const docs = all<any>("SELECT * FROM verification_documents WHERE owner_id = ? ORDER BY created_at DESC", user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "প্রোফাইল" : "Profile"}
        subtitle={bn ? "আপনার তথ্য ও কাগজপত্র।" : "Your details and documents."}
        actions={<Link href="/account-pending" className="btn-outline">{bn ? "স্ট্যাটাস" : "Status"}</Link>}
      />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <CardPad>
          <ActionForm action={updateSellerProfileAction} locale={locale}>
            
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={bn ? "পূর্ণ নাম" : "Full name"} name="full_name" required>
                  <input id="full_name" name="full_name" className="input" defaultValue={p?.full_name ?? ""} required maxLength={120} />
                </Field>
                <Field label={bn ? "কোম্পানির নাম" : "Company name"} name="company_name">
                  <input id="company_name" name="company_name" className="input" defaultValue={p?.company_name ?? ""} maxLength={120} />
                </Field>
                <Field label={bn ? "ব্যবসার ঠিকানা" : "Business address"} name="business_address" required>
                  <input id="business_address" name="business_address" className="input" defaultValue={p?.business_address ?? ""} required maxLength={300} />
                </Field>
                <Field label={bn ? "বিভাগ" : "Division"} name="division" required>
                  <input id="division" name="division" className="input" defaultValue={p?.division ?? ""} required list="divisions" />
                </Field>
                <Field label={bn ? "জেলা" : "District"} name="district" required>
                  <input id="district" name="district" className="input" defaultValue={p?.district ?? ""} required />
                </Field>
                <Field label={bn ? "উপজেলা" : "Upazila"} name="upazila">
                  <input id="upazila" name="upazila" className="input" defaultValue={p?.upazila ?? ""} />
                </Field>
                <Field label={bn ? "এনআইডি নম্বর" : "NID number"} name="nid_number">
                  <input id="nid_number" name="nid_number" className="input" defaultValue={p?.nid_number ?? ""} maxLength={20} />
                </Field>
                <Field label={bn ? "নতুন প্রোফাইল ছবি" : "New profile photo"}>
                  <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                </Field>
              </div>
              <SubmitButton className="btn-primary">{bn ? "সেভ করুন" : "Save profile"}</SubmitButton>
            </div>
          
          </ActionForm>
        </CardPad>

        <div className="space-y-5">
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "অ্যাকাউন্ট" : "Account"}</h2>
            <div className="mt-3"><KeyValue items={[
              [bn ? "ইমেইল" : "Email", user.email],
              [bn ? " mobাইল" : "Mobile", user.phone],
              [bn ? "স্ট্যাটাস" : "Status", <Badge key="s" tone={user.status === "approved" ? "green" : "amber"}>{label(ACCOUNT_STATUS_LABEL, user.status, locale)}</Badge>],
              [bn ? "যোগদান" : "Joined", dt(user.created_at, locale)],
            ]} /></div>
          </CardPad>
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "কাগজপত্র" : "Documents"}</h2>
            {docs.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "কোনো কাগজ জমা দেওয়া হয়নি।" : "No documents submitted."}</p> : (
              <ul className="mt-3 space-y-2 text-sm">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.kind.replaceAll("_", " ")}</p>
                      {d.review_note ? <p className="truncate text-xs text-slate-500">{d.review_note}</p> : null}
                    </div>
                    <Badge tone={d.status === "approved" ? "green" : d.status === "rejected" ? "red" : "amber"}>{d.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-slate-500">{bn ? "কাগজপত্র শুধু অ্যাডমিন দেখতে পারেন।" : "Only admins can open your documents."}</p>
          </CardPad>
        </div>
      </div>
    </div>
  );
}
