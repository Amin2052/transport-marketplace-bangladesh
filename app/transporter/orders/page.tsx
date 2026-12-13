import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { FilterBar, OrderTable } from "@/components/order-table";
import { Flash } from "@/components/flash";
import { transporterEligibility } from "@/lib/orders";

export default async function TransporterOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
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
        title={bn ? "উপলব্ধ অর্ডার" : "Available orders"}
        subtitle={bn ? "শুধু আপনার অনুমোদিত গাড়ির সাথে মেলে এমন অর্ডার দেখানো হচ্ছে।" : "Only orders that match your approved vehicles are shown."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="card-pad mb-5">
        <FilterBar
          categories={categories}
          vehicleTypes={vehicleTypes}
          divisions={divisions}
          value={{ q: val("q"), category: val("category"), vehicle: val("vehicle"), division: val("division"), condition: val("condition"), from: val("from"), sort: val("sort") }}
        />
      </div>
      <div className="card p-4 sm:p-5">
        <OrderTable
          role="transporter"
          basePath="/transporter/orders"
          params={{
            role: "transporter", userId: user.id, onlyEligibleFor: user.id, q: val("q"), division: val("division"),
            categoryId: val("category"), vehicleTypeId: val("vehicle"), condition: val("condition"),
            from: val("from"), sort: val("sort"), page,
          }}
          emptyTitle={bn ? "এখন কোনো যোগ্য অর্ডার নেই।" : "No eligible orders right now."}
          emptyHint={bn ? "গাড়ি অনুমোদিত ও উপলব্ধ কিনা দেখুন, অথবা ফিল্টার বদলান।" : "Check that a vehicle is approved and available, or change the filters."}
        />
        {all<any>("SELECT * FROM vehicles WHERE transporter_id = ? AND status = 'approved'", user.id).length === 0 ? (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {bn ? "আপনার কোনো অনুমোদিত গাড়ি নেই। গাড়ি যোগ করুন বা অ্যাডমিন অনুমোদনের অপেক্ষা করুন।" : "You have no approved vehicle yet. Add a vehicle or wait for admin approval."}
          </p>
        ) : null}
      </div>
    </div>
  );
}
