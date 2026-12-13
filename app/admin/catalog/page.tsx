import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { Badge, CardPad, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { saveCategoryAction, saveVehicleTypeAction } from "@/app/actions/admin";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const categories = all<any>("SELECT * FROM product_categories ORDER BY sort_order, name_en");
  const types = all<any>("SELECT * FROM vehicle_types ORDER BY sort_order, name_en");

  return (
    <div>
      <PageHeader
        title={bn ? "ক্যাটাগরি ও গাড়ির ধরন" : "Categories and vehicle types"}
        subtitle={bn ? "সেলার অর্ডারে এই তালিকা দেখে। নিষ্ক্রিয় করলে নতুন অর্ডারে দেখা যাবে না।" : "Sellers pick from these lists. Inactive items stop appearing on new orders."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="grid gap-5 lg:grid-cols-2">
        <CardPad>
          <h2 className="section-title">{bn ? "পণ্য ক্যাটাগরি" : "Product categories"}</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {categories.map((c) => (
              <li key={c.id} className="py-2">
                <details>
                  <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                    <span>{bn ? c.name_bn : c.name_en} <span className="text-xs text-slate-400">({c.name_en})</span></span>
                    <Badge tone={c.active ? "green" : "slate"}>{c.active ? (bn ? "সক্রিয়" : "active") : (bn ? "নিষ্ক্রিয়" : "off")}</Badge>
                  </summary>
                  <form action={saveCategoryAction} className="mt-2 grid gap-2 sm:grid-cols-4">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name_en" className="input" defaultValue={c.name_en} required />
                    <input name="name_bn" className="input" defaultValue={c.name_bn} required />
                    <input name="sort_order" type="number" className="input" defaultValue={c.sort_order} />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" value="1" defaultChecked={!!c.active} className="h-4 w-4 rounded border-slate-300" /> active</label>
                      <button className="btn-outline btn-sm">{bn ? "সেভ" : "Save"}</button>
                    </div>
                  </form>
                </details>
              </li>
            ))}
          </ul>
          <form action={saveCategoryAction} className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <input name="name_en" className="input" placeholder="Name (EN)" required />
            <input name="name_bn" className="input" placeholder="নাম (বাংলা)" required />
            <input name="sort_order" type="number" className="input" placeholder="Order" defaultValue={categories.length} />
            <button className="btn-primary">{bn ? "যোগ করুন" : "Add"}</button>
          </form>
        </CardPad>

        <CardPad>
          <h2 className="section-title">{bn ? "গাড়ির ধরন" : "Vehicle types"}</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {types.map((c) => (
              <li key={c.id} className="py-2">
                <details>
                  <summary className="flex cursor-pointer items-center justify-between gap-2 text-sm">
                    <span>{bn ? c.name_bn : c.name_en} <span className="text-xs text-slate-400">({c.name_en})</span></span>
                    <Badge tone={c.active ? "green" : "slate"}>{c.active ? (bn ? "সক্রিয়" : "active") : (bn ? "নিষ্ক্রিয়" : "off")}</Badge>
                  </summary>
                  <form action={saveVehicleTypeAction} className="mt-2 grid gap-2 sm:grid-cols-4">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name_en" className="input" defaultValue={c.name_en} required />
                    <input name="name_bn" className="input" defaultValue={c.name_bn} required />
                    <input name="sort_order" type="number" className="input" defaultValue={c.sort_order} />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" value="1" defaultChecked={!!c.active} className="h-4 w-4 rounded border-slate-300" /> active</label>
                      <button className="btn-outline btn-sm">{bn ? "সেভ" : "Save"}</button>
                    </div>
                  </form>
                </details>
              </li>
            ))}
          </ul>
          <form action={saveVehicleTypeAction} className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <input name="name_en" className="input" placeholder="Name (EN)" required />
            <input name="name_bn" className="input" placeholder="নাম (বাংলা)" required />
            <input name="sort_order" type="number" className="input" placeholder="Order" defaultValue={types.length} />
            <button className="btn-primary">{bn ? "যোগ করুন" : "Add"}</button>
          </form>
        </CardPad>
      </div>
    </div>
  );
}
