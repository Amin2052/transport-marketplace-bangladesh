import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { ACCOUNT_STATUS_LABEL, dt, label } from "@/lib/format";
import { ActionForm, SubmitButton } from "@/components/forms";
import { updateTransporterProfileAction, uploadVerificationDocumentAction } from "@/app/actions/transporter";
import { Badge, CardPad, Field, KeyValue, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function TransporterProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const p = get<any>("SELECT * FROM transporter_profiles WHERE user_id = ?", user.id);
  const docs = all<any>("SELECT * FROM verification_documents WHERE owner_id = ? ORDER BY created_at DESC", user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "ব্যবসার প্রোফাইল" : "Business profile"}
        subtitle={bn ? "যে তথ্য সেলাররা বিড তুলনার সময় দেখেন।" : "This is what sellers see when they compare bids."}
        actions={<Badge tone={user.status === "approved" ? "green" : "amber"}>{label(ACCOUNT_STATUS_LABEL, user.status, locale)}</Badge>}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <CardPad>
          <ActionForm action={updateTransporterProfileAction} locale={locale}>
            
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={bn ? "পূর্ণ নাম" : "Full name"} name="full_name" required>
                  <input id="full_name" name="full_name" className="input" defaultValue={p?.full_name ?? ""} required maxLength={120} />
                </Field>
                <Field label={bn ? "কোম্পানির নাম" : "Company name"} name="company_name" required>
                  <input id="company_name" name="company_name" className="input" defaultValue={p?.company_name ?? ""} required maxLength={120} />
                </Field>
                <Field label={bn ? "ব্যবসার ঠিকানা" : "Business address"} name="business_address" required>
                  <input id="business_address" name="business_address" className="input" defaultValue={p?.business_address ?? ""} required maxLength={300} />
                </Field>
                <Field label={bn ? "ট্রেড লাইসেন্স নম্বর" : "Trade licence number"} name="trade_license_number">
                  <input id="trade_license_number" name="trade_license_number" className="input" defaultValue={p?.trade_license_number ?? ""} maxLength={60} />
                </Field>
                <Field label={bn ? "বিভাগ" : "Division"} name="division" required>
                  <input id="division" name="division" className="input" defaultValue={p?.division ?? ""} required />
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
                <Field label={bn ? "নতুন ছবি" : "New profile photo"}>
                  <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                </Field>
              </div>
              <Field label={bn ? "ব্যবসার বিবরণ" : "Business description"}>
                <textarea id="business_description" name="business_description" className="input min-h-24" maxLength={1000} defaultValue={p?.business_description ?? ""} />
              </Field>
              <SubmitButton className="btn-primary">{bn ? "সেভ করুন" : "Save profile"}</SubmitButton>
            </div>
          
          </ActionForm>
        </CardPad>

        <div className="space-y-5">
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "অ্যাকাউন্ট" : "Account"}</h2>
            <div className="mt-3"><KeyValue items={[
              [bn ? "ইমেইল" : "Email", user.email],
              [bn ? "মোবাইল" : "Mobile", user.phone],
              [bn ? "যোগদান" : "Member since", dt(user.created_at, locale)],
              [bn ? "অনুমোদন" : "Approved on", p?.approved_at ? dt(p.approved_at, locale) : "—"],
            ]} /></div>
          </CardPad>

          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "কাগজপত্র" : "Documents"}</h2>
            {docs.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "কোনো কাগজ নেই।" : "No documents."}</p> : (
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
            <div className="mt-4 border-t border-slate-100 pt-3">
              <ActionForm action={uploadVerificationDocumentAction} locale={locale} successText={bn ? "কাগজ জমা হয়েছে। অ্যাডমিন পর্যালোচনা করবেন।" : "Document submitted. An admin will review it."}>
                
                <div className="space-y-2">
                  <Field label={bn ? "নতুন কাগজ" : "Add a document"} name="kind" required>
                    <select id="kind" name="kind" className="input" required>
                      <option value="trade_license">{bn ? "ট্রেড লাইসেন্স" : "Trade licence"}</option>
                      <option value="nid_front">{bn ? "এনআইডি সামনে" : "NID front"}</option>
                      <option value="nid_back">{bn ? "এনআইডি পেছনে" : "NID back"}</option>
                      <option value="vehicle_registration">{bn ? "গাড়ির কাগজ" : "Vehicle registration"}</option>
                    </select>
                  </Field>
                  <input name="document" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" required />
                  <SubmitButton className="btn-outline w-full">{bn ? "আপলোড" : "Upload"}</SubmitButton>
                </div>
              
              </ActionForm>
              <p className="mt-2 text-xs text-slate-500">{bn ? "কাগজপত্র শুধু অ্যাডমিন দেখতে পারেন।" : "Only admins can open documents."}</p>
            </div>
          </CardPad>
        </div>
      </div>
    </div>
  );
}
