import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar, OrderTable } from "@/components/order-table";
import { Flash } from "@/components/flash";

export const metadata = { title: "My orders" };

export default async function SellerOrdersPage({
  searchParams,
}: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const val = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const page = Number(val("page") ?? 1) || 1;
  const categories = all<any>("SELECT * FROM product_categories WHERE active=1 ORDER BY name_en");
  const vehicleTypes = all<any>("SELECT * FROM vehicle_types WHERE active=1 ORDER BY name_en");
  const divisions = all<any>("SELECT DISTINCT division, division_bn FROM locations ORDER BY division");

  return (
    <div>
      <PageHeader
        title={bn ? "আমার অর্ডার" : "My orders"}
        subtitle={bn ? "সব অর্ডার, বিড ও স্ট্যাটাস।" : "All orders, bids and statuses."}
        actions={<Link href="/seller/orders/create" className="btn-primary">{bn ? "নতুন অর্ডার" : "New order"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="card-pad mb-5">
        <FilterBar categories={categories} vehicleTypes={vehicleTypes} divisions={divisions} value={{
          q: val("q"), category: val("category"), vehicle: val("vehicle"), division: val("division"),
          condition: val("condition"), from: val("from"), sort: val("sort"),
        }} />
      </div>
      <div className="card p-4 sm:p-5">
        <OrderTable
          role="seller"
          basePath="/seller/orders"
          params={{
            role: "seller", userId: user.id, q: val("q"), division: val("division"),
            categoryId: val("category"), vehicleTypeId: val("vehicle"), condition: val("condition"),
            from: val("from"), sort: val("sort"), page,
          }}
          emptyTitle={bn ? "কোনো অর্ডার পাওয়া যায়নি।" : "No orders found."}
          emptyHint={bn ? "ফিল্টার বদলান অথবা নতুন অর্ডার দিন।" : "Change the filters or post a new order."}
          emptyAction={<Link href="/seller/orders/create" className="btn-primary btn-sm">{bn ? "নতুন অর্ডার" : "New order"}</Link>}
        />
      </div>
    </div>
  );
}
