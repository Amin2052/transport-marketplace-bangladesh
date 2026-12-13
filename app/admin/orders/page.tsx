import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar, OrderTable } from "@/components/order-table";
import { Flash } from "@/components/flash";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const val = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const page = Math.max(1, Number(val("page") ?? 1));
  const status = val("status");
  const categories = all<any>("SELECT * FROM product_categories ORDER BY name_en");
  const vehicleTypes = all<any>("SELECT * FROM vehicle_types ORDER BY name_en");
  const divisions = all<any>("SELECT DISTINCT division, division_bn FROM locations ORDER BY division");

  return (
    <div>
      <PageHeader title={bn ? "সব অর্ডার" : "All orders"} subtitle={bn ? "সব সেলারের অর্ডার, স্ট্যাটাস ও বিড।" : "Every seller's order, status and bids."} />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="card-pad mb-5">
        <form method="get" className="mb-3 flex flex-wrap items-end gap-2">
          <div>
            <label className="label" htmlFor="status">{bn ? "স্ট্যাটাস" : "Status"}</label>
            <select id="status" name="status" defaultValue={status ?? ""} className="input">
              <option value="">{bn ? "সব" : "All"}</option>
              {["open_for_bidding","bidding_closed","assigned","pickup_scheduled","picked_up","in_transit","delivered","completed","cancelled","expired","disputed","failed_delivery","draft"].map((s) => (
                <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
              ))}
            </select>
          </div>
          <button className="btn-outline">{bn ? "ফিল্টার" : "Filter"}</button>
        </form>
        <FilterBar
          categories={categories} vehicleTypes={vehicleTypes} divisions={divisions}
          value={{ q: val("q"), category: val("category"), vehicle: val("vehicle"), division: val("division"), condition: val("condition"), from: val("from"), sort: val("sort") }}
        />
      </div>
      <div className="card p-4 sm:p-5">
        <OrderTable
          role="admin" basePath="/admin/orders"
          params={{
            role: "admin", userId: user.id, statuses: status ? [status] : undefined,
            q: val("q"), division: val("division"), categoryId: val("category"), vehicleTypeId: val("vehicle"),
            condition: val("condition"), from: val("from"), sort: val("sort"), page,
          }}
          emptyTitle={bn ? "কোনো অর্ডার নেই।" : "No orders."}
        />
      </div>
    </div>
  );
}
