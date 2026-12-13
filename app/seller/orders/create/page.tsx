import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { OrderForm } from "@/components/order-form";
import { createOrderAction } from "@/app/actions/seller";

export default async function CreateOrderPage() {
  await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const categories = all<any>("SELECT * FROM product_categories WHERE active=1 ORDER BY sort_order, name_en");
  const vehicleTypes = all<any>("SELECT * FROM vehicle_types WHERE active=1 ORDER BY sort_order, name_en");
  const locations = all<any>("SELECT * FROM locations WHERE active=1 ORDER BY division, district");

  return (
    <div>
      <PageHeader
        title={bn ? "নতুন পরিবহন অর্ডার" : "Post a transport order"}
        subtitle={bn ? "পাঁচ ধাপে তথ্য দিন। প্রকাশের পর যোগ্য ট্রান্সপোর্টাররা বিড দেবে।" : "Fill in five sections. Eligible transporters bid after you publish."}
      />
      <OrderForm action={createOrderAction} locale={locale} categories={categories} vehicleTypes={vehicleTypes} locations={locations} mode="create" />
    </div>
  );
}
