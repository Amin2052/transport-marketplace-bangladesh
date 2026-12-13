import Link from "next/link";
import { Car, CheckCircle2, Gavel, Handshake, Package, Timer, Truck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { availableCount, transporterStats } from "@/lib/queries";
import { bidAllowance } from "@/lib/subscriptions";
import { dt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader, Stat } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function TransporterDashboard({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const s = transporterStats(user.id);
  const available = availableCount(user.id);
  const allow = bidAllowance(user.id);
  const running = all<any>(
    `SELECT a.*, o.id order_id, o.order_number, o.product_name, o.status, o.pickup_district, o.destination_district, o.pickup_date
     FROM order_assignments a JOIN transport_orders o ON o.id = a.order_id
     WHERE a.transporter_id = ? AND o.status IN ('assigned','pickup_scheduled','picked_up','in_transit','delivered')
     ORDER BY o.pickup_date ASC LIMIT 5`, user.id);
  const myActiveBids = all<any>(
    `SELECT b.*, o.order_number, o.product_name, o.pickup_district, o.destination_district, o.bidding_deadline
     FROM bids b JOIN transport_orders o ON o.id = b.order_id
     WHERE b.transporter_id = ? AND b.status = 'active' ORDER BY b.submitted_at DESC LIMIT 5`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "ট্রান্সপোর্টার ড্যাশবোর্ড" : "Transporter dashboard"}
        subtitle={bn ? "অর্ডার, বিড ও ডেলিভারি এক নজরে।" : "Orders, bids and deliveries at a glance."}
        actions={<Link href="/transporter/orders" className="btn-primary"><Package size={16} /> {bn ? "অর্ডার খুঁজুন" : "Find orders"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <span className="font-semibold">{bn ? "প্ল্যান" : "Plan"}:</span> {bn ? allow.plan.name_bn : allow.plan.name_en} ·{" "}
            {allow.limit === null
              ? (bn ? "আনলিমিটেড বিড*" : "Unlimited bids*")
              : `${allow.used}/${allow.limit} ${bn ? "বিড ব্যবহৃত" : "bids used"}`}
          </p>
          <Link href="/transporter/membership" className="font-semibold underline">{bn ? "মেম্বারশিপ" : "Membership"}</Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={bn ? "যোগ্য অর্ডার" : "Eligible orders"} value={available} tone="sky" icon={<Package size={18} />} />
        <Stat label={bn ? "সক্রিয় বিড" : "Active bids"} value={s.activeBids} icon={<Gavel size={18} />} />
        <Stat label={bn ? "গৃহীত বিড" : "Accepted bids"} value={s.acceptedBids} tone="green" icon={<Handshake size={18} />} />
        <Stat label={bn ? "অ্যাসাইন করা" : "Assigned"} value={s.assigned} icon={<Truck size={18} />} />
        <Stat label={bn ? "চলমান" : "Running"} value={s.running} tone="amber" icon={<Timer size={18} />} />
        <Stat label={bn ? "সম্পন্ন" : "Completed"} value={s.completed} tone="green" icon={<CheckCircle2 size={18} />} />
        <Stat label={bn ? "অনুমোদিত গাড়ি" : "Approved vehicles"} value={s.vehicles} icon={<Car size={18} />} />
        <Stat label={bn ? "আয় (সম্পন্ন)" : "Earned (completed)"} value={money(s.earnings, locale)} tone="green" />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "চলমান ডেলিভারি" : "Running deliveries"}</h2>
            <Link href="/transporter/orders/accepted" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "সব" : "All"}</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {running.length === 0 ? <div className="p-4"><Empty title={bn ? "কোনো চলমান ডেলিভারি নেই।" : "No running deliveries."} /></div> : running.map((o) => (
              <Link key={o.order_id} href={`/transporter/orders/${o.order_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{o.product_name}</p>
                  <p className="truncate text-xs text-slate-500">{o.order_number} · {o.pickup_district} → {o.destination_district} · {dt(o.pickup_date, locale)}</p>
                </div>
                <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-navy-900">{bn ? "আমার সক্রিয় বিড" : "My active bids"}</h2>
            <Link href="/transporter/bids" className="text-sm font-medium text-sky-700 hover:underline">{bn ? "সব" : "All"}</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {myActiveBids.length === 0 ? <div className="p-4"><Empty title={bn ? "কোনো সক্রিয় বিড নেই।" : "No active bids."} hint={bn ? "যোগ্য অর্ডারে বিড দিন।" : "Bid on an eligible order."} /></div> : myActiveBids.map((b) => (
              <Link key={b.id} href={`/transporter/orders/${b.order_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{b.product_name}</p>
                  <p className="truncate text-xs text-slate-500">{b.order_number} · {b.pickup_district} → {b.destination_district}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{money(b.offered_price, locale)}</p>
                  <p className="text-xs text-slate-500">{bn ? "শেষ" : "Ends"} {dt(b.bidding_deadline, locale)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
