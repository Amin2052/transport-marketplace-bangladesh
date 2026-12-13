import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, Pagination } from "@/components/ui";
import { listOrders, type ListParams } from "@/lib/queries";

export async function OrderTable({
  params, basePath, role, emptyTitle, emptyHint, emptyAction, showBids = true, hidePagination,
}: {
  params: ListParams;
  basePath: string;
  role: "seller" | "transporter" | "admin";
  emptyTitle?: string;
  emptyHint?: string;
  emptyAction?: React.ReactNode;
  showBids?: boolean;
  hidePagination?: boolean;
}) {
  const locale = await getLocale();
  const bn = locale === "bn";
  const { rows, total, page, perPage } = listOrders(params);
  const detailsPath = (id: string) =>
    role === "seller" ? `/seller/orders/${id}` : role === "transporter" ? `/transporter/orders/${id}` : `/admin/orders/${id}`;

  if (rows.length === 0) {
    return <Empty title={emptyTitle ?? (bn ? "কোনো অর্ডার নেই।" : "No orders found.")} hint={emptyHint} action={emptyAction} />;
  }

  const q: Record<string, string | undefined> = {
    q: params.q, division: params.division, district: params.district, dest: params.destDistrict,
    category: params.categoryId, vehicle: params.vehicleTypeId, condition: params.condition,
    from: params.from, to: params.to, sort: params.sort,
  };

  return (
    <div>
      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>{bn ? "অর্ডার" : "Order"}</th>
              <th>{bn ? "পণ্য" : "Product"}</th>
              <th>{bn ? "রুট" : "Route"}</th>
              <th>{bn ? "পিকআপ" : "Pickup date"}</th>
              <th>{bn ? "গাড়ি" : "Vehicle"}</th>
              {role === "admin" ? <th>{bn ? "সেলার" : "Seller"}</th> : null}
              {role === "transporter" ? <th>{bn ? "আমার বিড" : "My bid"}</th> : null}
              {showBids && role !== "transporter" ? <th>{bn ? "বিড" : "Bids"}</th> : null}
              <th>{bn ? "স্ট্যাটাস" : "Status"}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td className="whitespace-nowrap font-mono text-xs">{o.order_number}</td>
                <td>
                  <p className="font-medium">{o.product_name}</p>
                  <p className="text-xs text-slate-500">
                    {o.weight} {o.weight_unit === "ton" ? (bn ? "টন" : "ton") : "kg"} · {o.product_condition === "wet" ? (bn ? "ভেজা" : "Wet") : (bn ? "শুকনো" : "Dry")}
                  </p>
                </td>
                <td className="whitespace-nowrap text-sm">{o.pickup_district} → {o.destination_district}</td>
                <td className="whitespace-nowrap text-sm">{dt(o.pickup_date, locale)}</td>
                <td className="text-sm">{bn ? o.vehicle_type_bn : o.vehicle_type_en}</td>
                {role === "admin" ? (
                  <td className="text-sm">
                    <p className="font-medium">{o.seller_name}</p>
                    <p className="text-xs text-slate-500">{o.seller_company ?? "—"}</p>
                  </td>
                ) : null}
                {role === "transporter" ? (
                  <td className="whitespace-nowrap text-sm">
                    {o.my_bid ? <span className="font-semibold">{money(o.my_bid, locale)}</span> : <span className="text-slate-400">—</span>}
                  </td>
                ) : null}
                {showBids && role !== "transporter" ? (
                  <td className="text-sm">{o.bid_count}</td>
                ) : null}
                <td><Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge></td>
                <td className="text-right">
                  <Link href={detailsPath(o.id)} className="btn-outline btn-sm">{bn ? "দেখুন" : "View"}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidePagination ? null : <Pagination page={page} total={total} perPage={perPage} basePath={basePath} query={q} />}
    </div>
  );
}

export async function FilterBar({
  categories, vehicleTypes, divisions, showDivision = true, dest = false, value,
}: {
  categories: any[];
  vehicleTypes: any[];
  divisions: { division: string; division_bn: string }[];
  showDivision?: boolean;
  dest?: boolean;
  value: Record<string, string | undefined>;
}) {
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <form method="get" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="lg:col-span-2">
        <label className="label" htmlFor="q">{bn ? "অর্ডার আইডি বা পণ্য" : "Order ID or product"}</label>
        <input id="q" name="q" defaultValue={value.q ?? ""} className="input" placeholder={bn ? "যেমন: TM-2026-000012" : "e.g. TM-2026-000012"} />
      </div>
      <div>
        <label className="label" htmlFor="category">{bn ? "ক্যাটাগরি" : "Category"}</label>
        <select id="category" name="category" defaultValue={value.category ?? ""} className="input">
          <option value="">{bn ? "সব" : "All"}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{bn ? c.name_bn : c.name_en}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="vehicle">{bn ? "গাড়ির ধরন" : "Vehicle type"}</label>
        <select id="vehicle" name="vehicle" defaultValue={value.vehicle ?? ""} className="input">
          <option value="">{bn ? "সব" : "All"}</option>
          {vehicleTypes.map((c) => <option key={c.id} value={c.id}>{bn ? c.name_bn : c.name_en}</option>)}
        </select>
      </div>
      {showDivision ? (
        <div>
          <label className="label" htmlFor="division">{bn ? "পিকআপ বিভাগ" : "Pickup division"}</label>
          <select id="division" name="division" defaultValue={value.division ?? ""} className="input">
            <option value="">{bn ? "সব" : "All"}</option>
            {divisions.map((d) => <option key={d.division} value={d.division}>{bn ? d.division_bn : d.division}</option>)}
          </select>
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor="condition">{bn ? "অবস্থা" : "Condition"}</label>
        <select id="condition" name="condition" defaultValue={value.condition ?? ""} className="input">
          <option value="">{bn ? "সব" : "All"}</option>
          <option value="dry">{bn ? "শুকনো" : "Dry"}</option>
          <option value="wet">{bn ? "ভেজা" : "Wet"}</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="from">{bn ? "এই তারিখ থেকে পিকআপ" : "Pickup from"}</label>
        <input id="from" name="from" type="date" defaultValue={value.from ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="sort">{bn ? "সাজান" : "Sort by"}</label>
        <select id="sort" name="sort" defaultValue={value.sort ?? ""} className="input">
          <option value="">{bn ? "নতুন আগে" : "Newest first"}</option>
          <option value="pickup">{bn ? "পিকআপ তারিখ" : "Pickup date"}</option>
          <option value="route">{bn ? "রুট" : "Route"}</option>
        </select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button className="btn-primary">{bn ? "ফিল্টার" : "Apply filters"}</button>
        <a href="?" className="btn-outline">{bn ? "রিসেট" : "Reset"}</a>
      </div>
    </form>
  );
}
