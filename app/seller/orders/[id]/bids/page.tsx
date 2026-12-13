import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Truck, User } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { orderSummary } from "@/lib/orders";
import { dt, label, money, BID_STATUS_LABEL, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { InlineForm } from "@/components/forms";
import { acceptBidAction, rejectBidAction } from "@/app/actions/seller";

export default async function CompareBidsPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const o = orderSummary(id);
  if (!o || o.seller_id !== user.id) notFound();

  const bids = all<any>(
    `SELECT b.*, tp.company_name, tp.full_name, tp.business_description, u.created_at member_since,
            v.registration_number, v.capacity_tons, vt.name_en vt_en, vt.name_bn vt_bn,
            (SELECT AVG(rating) FROM reviews r WHERE r.transporter_id = b.transporter_id AND r.status='visible') avg_rating,
            (SELECT COUNT(*) FROM reviews r WHERE r.transporter_id = b.transporter_id AND r.status='visible') review_count,
            (SELECT COUNT(*) FROM order_assignments a JOIN transport_orders oo ON oo.id = a.order_id
              WHERE a.transporter_id = b.transporter_id AND oo.status = 'completed') completed_count
     FROM bids b JOIN transporter_profiles tp ON tp.user_id = b.transporter_id
     JOIN users u ON u.id = b.transporter_id
     JOIN vehicles v ON v.id = b.vehicle_id
     LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE b.order_id = ? ORDER BY b.offered_price ASC`, id);

  const canAccept = ["open_for_bidding", "bidding_closed"].includes(o.status) && !o.assignment_id;

  return (
    <div>
      <PageHeader
        title={bn ? "বিড তুলনা" : "Compare bids"}
        subtitle={
          <span>
            <span className="font-mono text-xs">{o.order_number}</span> · {o.product_name} · {o.pickup_district} → {o.destination_district} ·{" "}
            {bn ? "বাজেট" : "Budget"}: {o.expected_budget ? money(o.expected_budget, locale) : (bn ? "দেওয়া হয়নি" : "not given")}
          </span>
        }
        actions={<Link href={`/seller/orders/${id}`} className="btn-outline">{bn ? "অর্ডারে ফিরুন" : "Back to order"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      {bids.length === 0 ? (
        <Empty
          title={bn ? "এখনো কোনো বিড নেই।" : "No bids yet."}
          hint={bn ? "যোগ্য ট্রান্সপোর্টাররা বিড দিলে এখানে তুলনা করতে পারবেন।" : "Bids from eligible transporters will appear here."}
        />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            {bn
              ? "দাম, রেটিং, গাড়ি ও সময় দেখে নিজের পছন্দে একটি বিড গ্রহণ করুন। সবচেয়ে কম দাম স্বয়ংক্রিয়ভাবে জেতে না।"
              : "Compare price, rating, vehicle and time, then accept one bid. The lowest price never wins automatically."}
          </p>
          {bids.map((b) => (
            <div key={b.id} className="card p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-900">{b.company_name ?? b.full_name}</p>
                    <Badge tone={statusTone(b.status)}>{label(BID_STATUS_LABEL, b.status, locale)}</Badge>
                    {b.status === "active" && canAccept ? <Badge tone="green">{bn ? "গ্রহণ করা যাবে" : "Can be accepted"}</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{b.full_name} · {bn ? "সদস্য" : "Member since"} {dt(b.member_since, locale)}</p>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-500">{bn ? "দাম" : "Price"}</p>
                      <p className="text-lg font-bold text-navy-900">{money(b.offered_price, locale)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{bn ? "রেটিং" : "Rating"}</p>
                      <p className="flex items-center gap-1 font-semibold">
                        <Star size={14} className="text-amber-500" /> {b.avg_rating ? Number(b.avg_rating).toFixed(1) : "—"}
                        <span className="text-xs font-normal text-slate-500">({b.review_count})</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{bn ? "সম্পন্ন অর্ডার" : "Completed"}</p>
                      <p className="font-semibold">{b.completed_count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">{bn ? "ডেলিভারি সময়" : "Delivery time"}</p>
                      <p className="font-semibold">{b.eta_hours} {bn ? "ঘণ্টা" : "hours"}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><Truck size={15} /> {bn ? b.vt_bn : b.vt_en} · {b.registration_number} · {b.capacity_tons} {bn ? "টন" : "t"}</span>
                    <span>{bn ? "বিড জমা" : "Submitted"} {dt(b.submitted_at, locale)}{b.revision > 1 ? ` · v${b.revision}` : ""}</span>
                    {b.valid_until ? <span>{bn ? "বৈধতা" : "Valid until"} {dt(b.valid_until, locale)}</span> : null}
                  </div>

                  {b.additional_message ? (
                    <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">“{b.additional_message}”</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2 lg:w-44 lg:flex-col">
                  <Link href={`/seller/transporters/${b.transporter_id}`} className="btn-outline btn-sm w-full">
                    <User size={14} /> {bn ? "প্রোফাইল" : "Profile"}
                  </Link>
                  {b.status === "active" && canAccept ? (
                    <InlineForm action={acceptBidAction} confirm={bn ? "এই বিড গ্রহণ করলে অন্য সব বিড বন্ধ হবে। নিশ্চিত?" : "Accepting this bid closes every other bid. Continue?"} className="w-full">
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="bid_id" value={b.id} />
                      <button className="btn-primary btn-sm w-full">{bn ? "বিড গ্রহণ করুন" : "Accept bid"}</button>
                    </InlineForm>
                  ) : null}
                  {b.status === "active" ? (
                    <InlineForm action={rejectBidAction} confirm={bn ? "এই বিড প্রত্যাখ্যান করবেন?" : "Decline this bid?"} className="w-full">
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="bid_id" value={b.id} />
                      <button className="btn-ghost btn-sm w-full">{bn ? "প্রত্যাখ্যান" : "Decline"}</button>
                    </InlineForm>
                  ) : null}
                </div>
              </div>
            </div>
          ))}

          {!canAccept ? (
            <p className="text-sm text-slate-500">
              {o.assignment_id
                ? (bn ? "এই অর্ডারে ইতিমধ্যে একটি বিড গৃহীত হয়েছে।" : "A bid is already accepted for this order.")
                : (bn ? "এই মুহূর্তে বিড গ্রহণ করা যায় না।" : "Bids cannot be accepted in the current order status.")}{" "}
              <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
