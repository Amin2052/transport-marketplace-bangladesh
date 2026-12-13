import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { adminStats, monthlySeries } from "@/lib/queries";
import { money } from "@/lib/format";
import { CardPad, PageHeader, Stat } from "@/components/ui";

export default async function ReportsPage() {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const s = adminStats();
  const series = monthlySeries();
  const topRoutes = all<any>(
    `SELECT pickup_district, destination_district, COUNT(*) c FROM transport_orders
     GROUP BY pickup_district, destination_district ORDER BY c DESC LIMIT 8`);
  const topCategories = all<any>(
    `SELECT c.name_en, c.name_bn, COUNT(o.id) c FROM product_categories c
     LEFT JOIN transport_orders o ON o.category_id = c.id GROUP BY c.id ORDER BY c DESC LIMIT 8`);
  const topDistricts = all<any>(
    `SELECT district, SUM(weight) w, COUNT(*) c FROM transport_orders o
     JOIN locations l ON l.district = o.pickup_district GROUP BY district ORDER BY c DESC LIMIT 8`);
  const maxRoute = Math.max(1, ...topRoutes.map((r) => r.c));
  const maxCat = Math.max(1, ...topCategories.map((r) => r.c));

  return (
    <div>
      <PageHeader
        title={bn ? "রাজস্ব ও কার্যক্রম রিপোর্ট" : "Revenue and activity reports"}
        subtitle={bn ? "সব সংখ্যা ডেটাবেজ থেকে সরাসরি।" : "All figures come directly from the database."}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={bn ? "মোট রাজস্ব" : "Total revenue"} value={money(s.revenueTotal, locale)} tone="green" />
        <Stat label={bn ? "এই মাস" : "This month"} value={money(s.revenue, locale)} />
        <Stat label={bn ? "সক্রিয় সাবস্ক্রিপশন" : "Active subscriptions"} value={s.activeSubs} />
        <Stat label={bn ? "সম্পন্ন অর্ডার" : "Completed orders"} value={s.completed} />
      </div>

      <CardPad className="mt-5">
        <h2 className="section-title">{bn ? "মাসিক সারসংক্ষেপ" : "Monthly summary"}</h2>
        <div className="table-wrap mt-3">
          <table className="tbl">
            <thead><tr>
              <th>{bn ? "মাস" : "Month"}</th><th>{bn ? "নতুন ইউজার" : "New users"}</th><th>{bn ? "অর্ডার" : "Orders"}</th>
              <th>{bn ? "সম্পন্ন" : "Completed"}</th><th>{bn ? "বাতিল" : "Cancelled"}</th><th>{bn ? "রাজস্ব" : "Revenue"}</th>
            </tr></thead>
            <tbody>{series.map((m) => (
              <tr key={m.label}>
                <td className="font-medium">{m.label}</td>
                <td>{m.users}</td><td>{m.orders}</td><td>{m.completed}</td><td>{m.cancelled}</td>
                <td className="font-semibold">{money(m.revenue, locale)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </CardPad>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <CardPad>
          <h2 className="font-semibold text-navy-900">{bn ? "জনপ্রিয় রুট" : "Popular routes"}</h2>
          {topRoutes.length === 0 ? <p className="mt-2 text-sm text-slate-500">{bn ? "তথ্য নেই।" : "No data."}</p> : (
            <ul className="mt-3 space-y-2">
              {topRoutes.map((r) => (
                <li key={`${r.pickup_district}-${r.destination_district}`} className="flex items-center gap-3 text-sm">
                  <span className="w-40 shrink-0 truncate text-slate-600">{r.pickup_district} → {r.destination_district}</span>
                  <div className="h-4 flex-1 rounded bg-slate-100"><div className="h-4 rounded bg-navy-700" style={{ width: `${(r.c / maxRoute) * 100}%` }} /></div>
                  <span className="w-8 text-right text-xs">{r.c}</span>
                </li>
              ))}
            </ul>
          )}
        </CardPad>
        <CardPad>
          <h2 className="font-semibold text-navy-900">{bn ? "জনপ্রিয় ক্যাটাগরি" : "Popular categories"}</h2>
          <ul className="mt-3 space-y-2">
            {topCategories.map((c) => (
              <li key={c.name_en} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0 truncate text-slate-600">{bn ? c.name_bn : c.name_en}</span>
                <div className="h-4 flex-1 rounded bg-slate-100"><div className="h-4 rounded bg-sky-500" style={{ width: `${(c.c / maxCat) * 100}%` }} /></div>
                <span className="w-8 text-right text-xs">{c.c}</span>
              </li>
            ))}
          </ul>
        </CardPad>
      </div>

      <CardPad className="mt-5">
        <h2 className="font-semibold text-navy-900">{bn ? "পিকআপ জেলা" : "Pickup districts"}</h2>
        <div className="table-wrap mt-3">
          <table className="tbl">
            <thead><tr><th>{bn ? "জেলা" : "District"}</th><th>{bn ? "অর্ডার" : "Orders"}</th><th>{bn ? "মোট ওজন" : "Total weight"}</th></tr></thead>
            <tbody>{topDistricts.map((d) => (
              <tr key={d.district}><td>{d.district}</td><td>{d.c}</td><td>{Math.round(d.w ?? 0)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </CardPad>
    </div>
  );
}
