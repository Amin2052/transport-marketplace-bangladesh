import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { canEditOrder } from "@/lib/orders";
import { Alert, PageHeader } from "@/components/ui";
import { OrderForm } from "@/components/order-form";
import { updateOrderAction, deleteOrderImageAction } from "@/app/actions/seller";

export default async function EditOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const check = canEditOrder(id, user.id);
  if (!check.ok && check.reason === "NOT_FOUND") notFound();
  const order = all<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", id, user.id)[0];
  const categories = all<any>("SELECT * FROM product_categories WHERE active=1 ORDER BY sort_order, name_en");
  const vehicleTypes = all<any>("SELECT * FROM vehicle_types WHERE active=1 ORDER BY sort_order, name_en");
  const locations = all<any>("SELECT * FROM locations WHERE active=1 ORDER BY division, district");
  const images = all<any>("SELECT oi.id, oi.file_id, f.original_name FROM order_images oi JOIN files f ON f.id=oi.file_id WHERE oi.order_id = ?", id);

  return (
    <div>
      <PageHeader
        title={bn ? "অর্ডার এডিট" : "Edit order"}
        subtitle={<span className="font-mono text-xs">{order.order_number}</span>}
        actions={<Link href={`/seller/orders/${id}`} className="btn-outline">{bn ? "ফিরুন" : "Back"}</Link>}
      />
      {!check.ok ? (
        <div className="mb-4">
          <Alert tone="warning">
            {bn ? "এই অর্ডার এখন এডিট করা যাবে না, কারণ বিড জমা পড়েছে বা অর্ডার ইতিমধ্যে এগিয়ে গেছে।" : "This order can no longer be edited because bids have arrived or the order has progressed."}
          </Alert>
        </div>
      ) : null}

      {images.length ? (
        <div className="card-pad mb-5">
          <p className="label">{bn ? "বর্তমান ছবি" : "Current images"}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((img) => (
              <div key={img.id} className="overflow-hidden rounded-lg border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/files/${img.file_id}`} alt={img.original_name} className="h-24 w-full object-cover" />
                <form action={deleteOrderImageAction} className="p-1.5">
                  <input type="hidden" name="order_id" value={id} />
                  <input type="hidden" name="image_id" value={img.id} />
                  <button className="btn-ghost btn-sm w-full text-red-700">{bn ? "মুছুন" : "Remove"}</button>
                </form>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <fieldset disabled={!check.ok} className="disabled:opacity-60">
        <OrderForm action={updateOrderAction} locale={locale} categories={categories} vehicleTypes={vehicleTypes} locations={locations} order={order} mode="edit" />
      </fieldset>
    </div>
  );
}
