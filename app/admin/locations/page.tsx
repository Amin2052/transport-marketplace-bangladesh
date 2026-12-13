import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { Badge, CardPad, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { addLocationAction, toggleLocationAction } from "@/app/actions/admin";

export default async function LocationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const divisions = all<any>("SELECT DISTINCT division, division_bn FROM locations ORDER BY division");
  const districts = all<any>("SELECT division, district, district_bn FROM locations GROUP BY division, district ORDER BY division, district");
  const upazilas = all<any>("SELECT * FROM locations WHERE upazila IS NOT NULL ORDER BY division, district, upazila");

  return (
    <div>
      <PageHeader
        title={bn ? "লোকেশন" : "Locations"}
        subtitle={bn ? "৮ বিভাগ ও ৬৪ জেলা সিড করা আছে। উপজেলা যোগ করুন।" : "8 divisions and 64 districts are seeded. Add upazilas here."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <CardPad>
          <h2 className="section-title">{bn ? "উপজেলা যোগ করুন" : "Add an upazila"}</h2>
          <form action={addLocationAction} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="division">{bn ? "বিভাগ" : "Division"}</label>
                <select id="division" name="division" className="input" required>
                  <option value="">{bn ? "বাছাই" : "Select"}</option>
                  {divisions.map((d) => <option key={d.division} value={d.division}>{bn ? d.division_bn : d.division}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="district">{bn ? "জেলা" : "District"}</label>
                <select id="district" name="district" className="input" required>
                  <option value="">{bn ? "বাছাই" : "Select"}</option>
                  {districts.map((d) => <option key={`${d.division}-${d.district}`} value={d.district}>{d.district}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="upazila">{bn ? "উপজেলা (English)" : "Upazila (English)"}</label>
                <input id="upazila" name="upazila" className="input" required maxLength={80} />
              </div>
              <div>
                <label className="label" htmlFor="upazila_bn">{bn ? "উপজেলা (বাংলা)" : "Upazila (Bangla)"}</label>
                <input id="upazila_bn" name="upazila_bn" className="input" maxLength={80} />
              </div>
            </div>
            <button className="btn-primary">{bn ? "যোগ করুন" : "Add location"}</button>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            {bn ? "সেলার ও ট্রান্সপোর্টার ফর্মে উপজেলা লেখা যায়, তাই সব উপজেলা সিড করা নেই।" : "Forms allow free-text upazila entry, so not all 495 upazilas are seeded."}
          </p>
        </CardPad>

        <CardPad>
          <h2 className="section-title">{bn ? "উপজেলা তালিকা" : "Upazila list"} ({upazilas.length})</h2>
          {upazilas.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "এখনো কোনো উপজেলা যোগ করা হয়নি।" : "No upazilas added yet."}</p> : (
            <ul className="mt-3 max-h-96 divide-y divide-slate-100 overflow-y-auto text-sm">
              {upazilas.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-2 py-2">
                  <span>{bn ? u.upazila_bn : u.upazila} <span className="text-xs text-slate-500">· {u.district}</span></span>
                  <span className="flex items-center gap-2">
                    <Badge tone={u.active ? "green" : "slate"}>{u.active ? "on" : "off"}</Badge>
                    <form action={toggleLocationAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <button className="text-xs text-sky-700 hover:underline">{u.active ? (bn ? "বন্ধ" : "disable") : (bn ? "চালু" : "enable")}</button>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardPad>
      </div>
    </div>
  );
}
