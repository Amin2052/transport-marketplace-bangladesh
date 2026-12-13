import Link from "next/link";
import { CheckCircle2, Clock, Gavel, Package, PlusCircle, Truck, XCircle } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { sellerStats } from "@/lib/queries";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function SellerDashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const s = sellerStats(user.id);
  const recent = all<any>(
    `SELECT o.*, c.name_en category_en, c.name_bn category_bn FROM transport_orders o
     LEFT JOIN product_categories c ON c.id = o.category_id
     WHERE o.seller_id = ? ORDER BY o.created_at DESC LIMIT 6`, user.id);
  const newBids = all<any>(
    `SELECT b.*, o.order_number, o.id order_id, o.product_name, tp.company_name, tp.full_name
     FROM bids b JOIN transport_orders o ON o.id = b.order_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = b.transporter_id
     WHERE o.seller_id = ? AND b.status = 'active' ORDER BY b.submitted_at DESC LIMIT 5`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "সেলার ড্যাশবোর্ড" : "Seller dashboard"}
        subtitle={bn ? `স্বাগতম। আপনার অর্ডার ও বিড এক নজরে।` : "Welcome. Your orders and bids at a glance."}
        actions={<Link href="/seller/orders/create" className="btn-primary"><PlusCircle size={16} /> {bn ? "নতুন অর্ডার" : "New order"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={bn ? "মোট অর্ডার" : "Orders posted"} value={s.posted} icon={<Package size={18} />} />
        <Stat label={bn ? "খোলা অর্ডার" : "Open orders"} value={s.open} tone="sky" icon={<Clock size={18} />} />
        <Stat label={bn ? "বিড পাওয়া অর্ডার" : "Orders with bids"} value={s.withBids} tone="amber" icon={<Gavel size={18} />} />
        <Stat label={bn ? "মোট বিড" : "Bids received"} value={s.bids} tone="sky" icon={<Gavel size={18} />} />
        <Stat label={bn ? "অ্যাসাইন করা" : "Assigned"} value={s.assigned} icon={<Truck size={18} />} />
        <Stat label={bn ? "সম্পন্ন" : "Completed"} value={s.completed} tone="green" icon={<CheckCircle2 size={18} />} />
        <Stat label={bn ? "বাতিল" : "Cancelled"} value={s.cancelled} tone="red" icon={<XCircle size={18} />} />
        <Stat label={bn ? "বিড দেওয়া ট্রান্সপোর্টার" : "Bidding transporters"} value={s.bids > 0 ? all<any>("SELECT DISTINCT b.transporter_id FROM bids b JOIN transport_orders o ON o.id=b.order_id WHERE o.seller_id = ?", user.id).length : 0} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "সাম্প্রতিক অর্ডার" : "Recent orders"}</h2>
            <Link href="/seller/orders" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "সব দেখুন" : "View all"}</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent.length === 0 ? (
              <div className="p-4">
                <Empty
                  title={bn ? "এখনো কোনো অর্ডার নেই।" : "No orders yet."}
                  hint={bn ? "প্রথম পরিবহন অর্ডার পোস্ট করুন।" : "Post your first transport order."}
                  action={<Link href="/seller/orders/create" className="btn-primary btn-sm">{bn ? "অর্ডার তৈরি করুন" : "Create order"}</Link>}
                />
              </div>
            ) : recent.map((o) => (
              <Link key={o.id} href={`/seller/orders/${o.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-navy-900">{o.product_name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {o.order_number} · {o.pickup_district} → {o.destination_district} · {dt(o.pickup_date, locale)}
                  </p>
                </div>
                <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "সক্রিয় বিড" : "Active bids"}</h2>
            <Link href="/seller/bids" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "তুলনা করুন" : "Compare"}</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {newBids.length === 0 ? (
              <div className="p-4">
                <Empty title={bn ? "কোনো বিড নেই।" : "No bids yet."} hint={bn ? "অর্ডার প্রকাশ করলে যোগ্য ট্রান্সপোর্টাররা বিড দেবে।" : "Eligible transporters bid after you publish an order."} />
              </div>
            ) : newBids.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-navy-900">{b.company_name ?? b.full_name}</p>
                  <p className="truncate text-xs text-slate-500">{b.order_number} · {b.product_name}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-navy-900">{money(b.offered_price, locale)}</p>
                  <Link href={`/seller/orders/${b.order_id}/bids`} className="text-xs font-medium text-sky-700 hover:underline">
                    {bn ? "বিড দেখুন" : "View bid"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
