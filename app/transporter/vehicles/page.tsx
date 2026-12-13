import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { ActionForm, InlineForm, SubmitButton } from "@/components/forms";
import { addVehicleAction, deleteVehicleAction, updateVehicleAction } from "@/app/actions/transporter";
import { Badge, CardPad, Empty, Field, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function VehiclesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const vehicles = all<any>(
    `SELECT v.*, vt.name_en, vt.name_bn FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE v.transporter_id = ? ORDER BY v.created_at DESC`, user.id);
  const types = all<any>("SELECT * FROM vehicle_types WHERE active=1 ORDER BY sort_order");

  return (
    <div>
      <PageHeader
        title={bn ? "আমার গাড়ি" : "My vehicles"}
        subtitle={bn ? "গাড়ি যোগ করুন। অনুমোদনের পরই বিড করা যাবে।" : "Add vehicles. Admin approval is needed before bidding."}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          {vehicles.length === 0 ? (
            <Empty title={bn ? "এখনো কোনো গাড়ি নেই।" : "No vehicles yet."} hint={bn ? "ডান দিকের ফর্মে প্রথম গাড়ি যোগ করুন।" : "Add your first vehicle with the form."} />
          ) : vehicles.map((v) => (
            <div key={v.id} className="card-pad">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-900">{bn ? v.name_bn : v.name_en}</p>
                  <p className="text-sm text-slate-600">{v.registration_number} · {v.capacity_tons} {bn ? "টন" : "t"} · {v.quantity} {bn ? "টি" : "unit(s)"}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {v.covered ? (bn ? "কভারড" : "Covered") : (bn ? "খোলা" : "Open")}
                    {v.refrigerated ? ` · ${bn ? "রেফ্রিজারেটেড" : "Refrigerated"}` : ""} · {bn ? "যোগ" : "Added"} {dt(v.created_at, locale)}
                  </p>
                </div>
                <Badge tone={v.status === "approved" ? "green" : v.status === "rejected" ? "red" : "amber"}>
                  {v.status === "approved" ? (bn ? "অনুমোদিত" : "Approved") : v.status === "rejected" ? (bn ? "প্রত্যাখ্যাত" : "Rejected") : (bn ? "যাচাই বাকি" : "Pending")}
                </Badge>
              </div>
              {v.review_note ? <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-800">{v.review_note}</p> : null}
              {v.registration_doc_id ? (
                <a href={`/api/files/${v.registration_doc_id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-medium text-sky-700 hover:underline">
                  {bn ? "গাড়ির কাগজ দেখুন" : "View registration document"}
                </a>
              ) : null}

              <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3">
                <form action={updateVehicleAction} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="vehicle_id" value={v.id} />
                  <div>
                    <label className="label" htmlFor={`avail-${v.id}`}>{bn ? "উপলব্ধতা" : "Availability"}</label>
                    <select id={`avail-${v.id}`} name="availability" defaultValue={v.availability} className="input">
                      <option value="available">{bn ? "উপলব্ধ" : "Available"}</option>
                      <option value="busy">{bn ? "ব্যস্ত" : "Busy"}</option>
                      <option value="inactive">{bn ? "নিষ্ক্রিয়" : "Inactive"}</option>
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor={`cap-${v.id}`}>{bn ? "ধারণক্ষমতা (টন)" : "Capacity (t)"}</label>
                    <input id={`cap-${v.id}`} name="capacity_tons" type="number" min="0.1" step="0.1" defaultValue={v.capacity_tons} className="input w-28" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`qty-${v.id}`}>{bn ? "সংখ্যা" : "Count"}</label>
                    <input id={`qty-${v.id}`} name="quantity" type="number" min="1" step="1" defaultValue={v.quantity} className="input w-20" />
                  </div>
                  <label className="flex items-center gap-1.5 pb-2 text-sm">
                    <input type="checkbox" name="covered" value="1" defaultChecked={!!v.covered} className="h-4 w-4 rounded border-slate-300" /> {bn ? "কভারড" : "Covered"}
                  </label>
                  <label className="flex items-center gap-1.5 pb-2 text-sm">
                    <input type="checkbox" name="refrigerated" value="1" defaultChecked={!!v.refrigerated} className="h-4 w-4 rounded border-slate-300" /> {bn ? "ফ্রিজ" : "Fridge"}
                  </label>
                  <button className="btn-outline btn-sm mb-1">{bn ? "আপডেট" : "Update"}</button>
                </form>
                <InlineForm action={deleteVehicleAction} confirm={bn ? "গাড়ি মুছে ফেলবেন?" : "Remove this vehicle?"} className="ml-auto">
                  <input type="hidden" name="vehicle_id" value={v.id} />
                  <button className="btn-ghost btn-sm text-red-700">{bn ? "মুছুন" : "Remove"}</button>
                </InlineForm>
              </div>
            </div>
          ))}
        </div>

        <CardPad>
          <h2 className="font-semibold text-navy-900">{bn ? "নতুন গাড়ি যোগ করুন" : "Add a vehicle"}</h2>
          <ActionForm action={addVehicleAction} locale={locale} className="mt-3">
            {(state) => (
              <div className="space-y-3">
                <Field label={bn ? "গাড়ির ধরন" : "Vehicle type"} name="vehicle_type_id" required error={state?.fieldErrors?.vehicle_type_id}>
                  <select id="vehicle_type_id" name="vehicle_type_id" className="input" required defaultValue="">
                    <option value="">{bn ? "বাছাই করুন" : "Select"}</option>
                    {types.map((t) => <option key={t.id} value={t.id}>{bn ? t.name_bn : t.name_en}</option>)}
                  </select>
                </Field>
                <Field label={bn ? "রেজিস্ট্রেশন নম্বর" : "Registration number"} name="registration_number" required error={state?.fieldErrors?.registration_number}>
                  <input id="registration_number" name="registration_number" className="input" required maxLength={30} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={bn ? "ধারণক্ষমতা (টন)" : "Capacity (t)"} name="capacity_tons" required error={state?.fieldErrors?.capacity_tons}>
                    <input id="capacity_tons" name="capacity_tons" type="number" min="0.1" step="0.1" className="input" required />
                  </Field>
                  <Field label={bn ? "সংখ্যা" : "Count"} name="quantity">
                    <input id="quantity" name="quantity" type="number" min="1" step="1" defaultValue={1} className="input" />
                  </Field>
                </div>
                <Field label={bn ? "গাড়ির কাগজ" : "Registration document"} name="registration_doc" required error={state?.fieldErrors?.registration_doc}>
                  <input id="registration_doc" name="registration_doc" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" required />
                </Field>
                <Field label={bn ? "গাড়ির ছবি" : "Vehicle photo"}>
                  <input name="image_1" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
                </Field>
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" name="covered" value="1" className="h-4 w-4 rounded border-slate-300" /> {bn ? "কভারড" : "Covered"}</label>
                  <label className="flex items-center gap-2"><input type="checkbox" name="refrigerated" value="1" className="h-4 w-4 rounded border-slate-300" /> {bn ? "রেফ্রিজারেটেড" : "Refrigerated"}</label>
                </div>
                <SubmitButton className="btn-primary w-full">{bn ? "গাড়ি যোগ করুন" : "Add vehicle"}</SubmitButton>
              </div>
            )}
          </ActionForm>
        </CardPad>
      </div>
    </div>
  );
}
