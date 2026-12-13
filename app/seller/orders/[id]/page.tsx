import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { orderSummary, orderTimeline, canEditOrder, changeOrderStatus } from "@/lib/orders";
import { dt, dtt, label, money, ORDER_STATUS_LABEL, statusTone } from "@/lib/format";
import { Alert, Badge, CardPad, Empty, KeyValue, PageHeader, Section, Timeline } from "@/components/ui";
import { Flash } from "@/components/flash";
import { InlineForm } from "@/components/forms";
import { cancelOrderAction, confirmDeliveryAction, promoteDraftAction, reportIssueAction, reopenBiddingAction, reviewAction } from "@/app/actions/seller";
import { ReviewForm } from "@/components/review-form";

export default async function SellerOrderDetail({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const o = orderSummary(id);
  if (!o || o.seller_id !== user.id) notFound();

  // Deadline enforcement happens on the server, not only in the UI.
  if (o.status === "open_for_bidding" && new Date(o.bidding_deadline).getTime() < Date.now()) {
    changeOrderStatus(id, "open_for_bidding", "bidding_closed", null, "Bidding deadline passed");
    o.status = "bidding_closed";
  }

  const images = all<any>("SELECT oi.id, oi.file_id, f.original_name FROM order_images oi JOIN files f ON f.id = oi.file_id WHERE oi.order_id = ?", id);
  const bids = all<any>(
    `SELECT b.*, tp.company_name, tp.full_name, u.id transporter_user, v.registration_number, vt.name_en vt_en, vt.name_bn vt_bn,
            (SELECT AVG(rating) FROM reviews r WHERE r.transporter_id = b.transporter_id AND r.status='visible') avg_rating
     FROM bids b JOIN transporter_profiles tp ON tp.user_id = b.transporter_id
     JOIN users u ON u.id = b.transporter_id
     JOIN vehicles v ON v.id = b.vehicle_id
     LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE b.order_id = ? ORDER BY b.submitted_at DESC`, id);
  const proofs = all<any>("SELECT p.*, f.original_name FROM proofs p LEFT JOIN files f ON f.id = p.file_id WHERE p.order_id = ? ORDER BY p.created_at", id);
  const timeline = orderTimeline(id);
  const review = get<any>("SELECT * FROM reviews WHERE order_id = ?", id);
  const dispute = get<any>("SELECT * FROM disputes WHERE order_id = ? ORDER BY created_at DESC", id);
  const edit = canEditOrder(id, user.id);
  const assigned = o.assignment_id ? get<any>(
    `SELECT a.*, tp.full_name, tp.company_name, u.phone, u.email, v.registration_number, vt.name_en vt_en, vt.name_bn vt_bn, v.capacity_tons
     FROM order_assignments a JOIN transporter_profiles tp ON tp.user_id = a.transporter_id
     JOIN users u ON u.id = a.transporter_id JOIN vehicles v ON v.id = a.vehicle_id
     LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id WHERE a.order_id = ?`, id) : null;
  const activeBids = bids.filter((b) => b.status === "active").length;

  return (
    <div>
      <PageHeader
        title={o.product_name}
        subtitle={<span className="font-mono text-xs">{o.order_number} · {o.pickup_district} → {o.destination_district}</span>}
        actions={
          <>
            <Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>
            {edit.ok ? <Link href={`/seller/orders/${id}/edit`} className="btn-outline">{bn ? "এডিট" : "Edit"}</Link> : null}
            <Link href={`/seller/orders/${id}/bids`} className="btn-primary">
              {bn ? `বিড দেখুন (${activeBids})` : `View bids (${activeBids})`}
            </Link>
          </>
        }
      />
      <Flash searchParams={searchParams} locale={locale} />

      {!edit.ok && edit.reason === "BIDS_EXIST" ? (
        <div className="mb-4">
          <Alert tone="info">
            {bn ? "বিড পাওয়া গেছে, তাই অর্ডারের মূল তথ্য আর এডিট করা যাবে না।" : "Bids have arrived, so the core order details can no longer be edited."}
          </Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Section title={bn ? "অর্ডারের তথ্য" : "Order details"}>
            <KeyValue
              items={[
                [bn ? "ক্যাটাগরি" : "Category", bn ? o.category_bn : o.category_en],
                [bn ? "ওজন" : "Weight", `${o.weight} ${o.weight_unit === "ton" ? (bn ? "টন" : "ton") : "kg"}`],
                [bn ? "অবস্থা" : "Condition", o.product_condition === "wet" ? (bn ? "ভেজা" : "Wet") : (bn ? "শুকনো" : "Dry")],
                [bn ? "প্যাকেজিং" : "Packaging", `${o.packaging_type} × ${o.package_count}`],
                [bn ? "পিকআপ" : "Pickup", `${o.pickup_area ? o.pickup_area + ", " : ""}${o.pickup_address}, ${o.pickup_district}`],
                [bn ? "গন্তব্য" : "Destination", `${o.destination_area ? o.destination_area + ", " : ""}${o.destination_address}, ${o.destination_district}`],
                [bn ? "পিকআপ তারিখ" : "Pickup date", `${dt(o.pickup_date, locale)} ${o.pickup_time ?? ""}`],
                [bn ? "ডেলিভারি তারিখ" : "Delivery date", dt(o.delivery_deadline, locale)],
                [bn ? "প্রয়োজনীয় গাড়ি" : "Vehicle required", `${bn ? o.vehicle_type_bn : o.vehicle_type_en} · ≥ ${o.min_capacity_tons} ${bn ? "টন" : "t"}`],
                [bn ? "গাড়ি সংখ্যা" : "Vehicles", o.vehicles_required],
                [bn ? "বিড শেষ" : "Bidding deadline", dtt(o.bidding_deadline, locale)],
                [bn ? "বাজেট" : "Expected budget", o.expected_budget ? money(o.expected_budget, locale) : (bn ? "দেওয়া হয়নি" : "Not given")],
                [bn ? "পিকআপ যোগাযোগ" : "Pickup contact", `${o.pickup_contact_name} · ${o.pickup_contact_phone}`],
                [bn ? "গ্রহণকারী" : "Receiver", `${o.receiver_name} · ${o.receiver_phone}`],
              ]}
            />
            {o.special_handling || o.other_requirements ? (
              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                {o.special_handling ? <p><span className="font-medium">{bn ? "বিশেষ নির্দেশনা:" : "Special handling:"}</span> {o.special_handling}</p> : null}
                {o.other_requirements ? <p className="mt-1"><span className="font-medium">{bn ? "অন্যান্য:" : "Other:"}</span> {o.other_requirements}</p> : null}
              </div>
            ) : null}
            {images.length ? (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {images.map((img) => (
                  <a key={img.id} href={`/api/files/${img.file_id}`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${img.file_id}`} alt={img.original_name} className="h-24 w-full object-cover" />
                  </a>
                ))}
              </div>
            ) : null}
          </Section>

          {assigned ? (
            <Section
              title={bn ? "নির্বাচিত ট্রান্সপোর্টার" : "Selected transporter"}
              actions={<Link href={`/seller/transporters/${assigned.transporter_id}`} className="btn-outline btn-sm">{bn ? "প্রোফাইল" : "Profile"}</Link>}
            >
              <KeyValue
                items={[
                  [bn ? "কোম্পানি" : "Company", assigned.company_name],
                  [bn ? "যোগাযোগ" : "Contact", `${assigned.full_name} · ${assigned.phone}`],
                  [bn ? "সহমত ভাড়া" : "Agreed price", <span className="font-semibold">{money(assigned.agreed_price, locale)}</span>],
                  [bn ? "গাড়ি" : "Vehicle", `${bn ? assigned.vt_bn : assigned.vt_en} · ${assigned.registration_number}`],
                  [bn ? "অ্যাসাইন" : "Assigned on", dtt(assigned.assigned_at, locale)],
                ]}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {o.status === "delivered" ? (
                  <InlineForm action={confirmDeliveryAction} confirm={bn ? "ডেলিভারি সফল হয়েছে বলে নিশ্চিত করবেন?" : "Confirm the delivery was successful?"}>
                    <input type="hidden" name="order_id" value={id} />
                    <button className="btn-primary">{bn ? "ডেলিভারি নিশ্চিত করুন" : "Confirm delivery"}</button>
                  </InlineForm>
                ) : null}
                <Link href="/seller/messages" className="btn-outline">{bn ? "বার্তা পাঠান" : "Send a message"}</Link>
              </div>
            </Section>
          ) : null}

          <Section title={bn ? "পিকআপ ও ডেলিভারি প্রমাণ" : "Pickup and delivery proof"}>
            {proofs.length === 0 ? (
              <Empty title={bn ? "এখনো কোনো প্রমাণ নেই।" : "No proof uploaded yet."} hint={bn ? "ট্রান্সপোর্টার পিকআপ ও ডেলিভারির সময় ছবি দিলে এখানে দেখা যাবে।" : "Photos uploaded by the transporter appear here."} />
            ) : (
              <div className="space-y-3">
                {proofs.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={p.kind === "delivery" ? "green" : "blue"}>{p.kind === "delivery" ? (bn ? "ডেলিভারি" : "Delivery") : (bn ? "পিকআপ" : "Pickup")}</Badge>
                      <span className="text-xs text-slate-500">{dtt(p.created_at, locale)}</span>
                    </div>
                    {p.receiver_name ? <p className="mt-2 text-sm">{bn ? "গ্রহণকারী" : "Receiver"}: {p.receiver_name} · {p.receiver_phone}</p> : null}
                    {p.note ? <p className="mt-1 text-sm text-slate-600">{p.note}</p> : null}
                    {p.file_id ? (
                      <a href={`/api/files/${p.file_id}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-sky-700 hover:underline">
                        {bn ? "প্রমাণের ছবি দেখুন" : "View proof image"}
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Section>

          {o.status === "completed" ? (
            <Section title={bn ? "রিভিউ" : "Review"}>
              {review ? (
                <>
                  <p className="text-lg font-semibold text-amber-600">{"★".repeat(review.rating)}<span className="text-slate-300">{"★".repeat(5 - review.rating)}</span></p>
                  <p className="mt-1 text-sm text-slate-600">{review.comment || (bn ? "কোনো মন্তব্য নেই।" : "No comment.")}</p>
                </>
              ) : (
                <ReviewForm action={reviewAction} locale={locale} orderId={id} />
              )}
            </Section>
          ) : null}
        </div>

        <div className="space-y-5">
          <Section title={bn ? "কার্যক্রম" : "Actions"}>
            <div className="space-y-3">
              {o.status === "draft" ? (
                <InlineForm action={promoteDraftAction}>
                  <input type="hidden" name="order_id" value={id} />
                  <button className="btn-primary w-full">{bn ? "খসড়া প্রকাশ করুন" : "Publish draft"}</button>
                </InlineForm>
              ) : null}
              {o.status === "bidding_closed" ? (
                <form action={reopenBiddingAction} className="space-y-2">
                  <input type="hidden" name="order_id" value={id} />
                  <label className="label" htmlFor="bidding_deadline">{bn ? "নতুন বিড শেষ সময়" : "New bidding deadline"}</label>
                  <input id="bidding_deadline" name="bidding_deadline" type="datetime-local" className="input" required />
                  <button className="btn-outline w-full">{bn ? "বিড আবার খুলুন" : "Reopen bidding"}</button>
                </form>
              ) : null}
              {["draft", "open_for_bidding", "bidding_closed", "assigned", "pickup_scheduled"].includes(o.status) ? (
                <form action={cancelOrderAction} className="space-y-2 border-t border-slate-100 pt-3">
                  <input type="hidden" name="order_id" value={id} />
                  <label className="label" htmlFor="reason">{bn ? "অর্ডার বাতিল" : "Cancel order"}</label>
                  <input id="reason" name="reason" className="input" placeholder={bn ? "কারণ লিখুন" : "Reason"} required maxLength={300} />
                  <button className="btn-danger w-full">{bn ? "বাতিল করুন" : "Cancel order"}</button>
                </form>
              ) : null}
              {["assigned", "pickup_scheduled", "picked_up", "in_transit", "delivered"].includes(o.status) ? (
                <form action={reportIssueAction} className="space-y-2 border-t border-slate-100 pt-3">
                  <input type="hidden" name="order_id" value={id} />
                  <label className="label" htmlFor="issue">{bn ? "সমস্যা জানান / বিরোধ" : "Report an issue / dispute"}</label>
                  <select name="reason" className="input" required>
                    <option value="Goods damaged">{bn ? "পণ্য ক্ষতিগ্রস্ত" : "Goods damaged"}</option>
                    <option value="Not delivered">{bn ? "ডেলিভারি হয়নি" : "Not delivered"}</option>
                    <option value="Late delivery">{bn ? "দেরি হয়েছে" : "Late delivery"}</option>
                    <option value="Other">{bn ? "অন্যান্য" : "Other"}</option>
                  </select>
                  <textarea id="issue" name="note" className="input min-h-20" placeholder={bn ? "বিস্তারিত লিখুন" : "Describe the issue"} required />
                  <input name="evidence" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" />
                  <button className="btn-outline w-full">{bn ? "বিরোধ খুলুন" : "Open dispute"}</button>
                </form>
              ) : null}
              {dispute ? (
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-semibold">{bn ? "বিরোধ" : "Dispute"}: {dispute.status}</p>
                  <p className="mt-1">{dispute.reason} — {dispute.description}</p>
                  {dispute.decision ? <p className="mt-1">{bn ? "সিদ্ধান্ত" : "Decision"}: {dispute.decision}</p> : null}
                </div>
              ) : null}
              {o.cancel_reason ? (
                <p className="rounded-lg bg-red-50 p-3 text-xs text-red-800">{bn ? "বাতিলের কারণ" : "Cancellation reason"}: {o.cancel_reason}</p>
              ) : null}
            </div>
          </Section>

          <Section title={bn ? "অর্ডার টাইমলাইন" : "Order timeline"}>
            {timeline.length === 0 ? <Empty title={bn ? "কোনো ইতিহাস নেই।" : "No history yet."} /> : (
              <Timeline items={timeline.map((t) => ({
                status: label(ORDER_STATUS_LABEL, t.to_status, locale),
                at: t.created_at,
                actor: t.seller_name || t.transporter_name || t.actor_email || (bn ? "সিস্টেম" : "System"),
                note: t.note,
              }))} />
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
