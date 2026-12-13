import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, MapPin, ShieldCheck, Truck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get, getSetting } from "@/lib/db";
import { orderSummary, orderTimeline, transporterEligibility, eligibleVehicles } from "@/lib/orders";
import { bidAllowance } from "@/lib/subscriptions";
import { dt, dtt, label, money, ORDER_STATUS_LABEL, BID_STATUS_LABEL, statusTone } from "@/lib/format";
import { Alert, Badge, CardPad, Empty, KeyValue, PageHeader, Section, Timeline } from "@/components/ui";
import { Flash } from "@/components/flash";
import { BidForm } from "@/components/bid-form";
import { InlineForm } from "@/components/forms";
import { submitBidAction, editBidAction, withdrawBidAction, updateDeliveryAction, raiseTransporterDisputeAction } from "@/app/actions/transporter";

export default async function TransporterOrderDetail({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  const o = orderSummary(id);
  if (!o) notFound();

  const myBid = get<any>(
    `SELECT b.*, v.registration_number, vt.name_en vt_en, vt.name_bn vt_bn FROM bids b
     JOIN vehicles v ON v.id = b.vehicle_id LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE b.order_id = ? AND b.transporter_id = ? AND b.status IN ('active','accepted','not_selected','rejected','withdrawn')
     ORDER BY b.submitted_at DESC LIMIT 1`, id, user.id);
  const isAssigned = o.transporter_id === user.id;
  const elig = o.status === "open_for_bidding" ? transporterEligibility(id, user.id) : { eligible: false, reasons: [] as any[] };
  const vehicles = eligibleVehicles(id, user.id);
  const allow = bidAllowance(user.id);
  const images = all<any>("SELECT file_id, id FROM order_images WHERE order_id = ?", id);
  const proofs = isAssigned ? all<any>("SELECT * FROM proofs WHERE order_id = ? ORDER BY created_at", id) : [];
  const timeline = isAssigned || myBid ? orderTimeline(id) : [];
  const minPrice = Number(getSetting("min_bid_price", "100"));

  return (
    <div>
      <PageHeader
        title={o.product_name}
        subtitle={<span className="font-mono text-xs">{o.order_number} · {o.pickup_district} → {o.destination_district}</span>}
        actions={<Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Section title={bn ? "অর্ডারের তথ্য" : "Order details"}>
            <KeyValue
              items={[
                [bn ? "ক্যাটাগরি" : "Category", bn ? o.category_bn : o.category_en],
                [bn ? "ওজন" : "Weight", `${o.weight} ${o.weight_unit === "ton" ? (bn ? "টন" : "ton") : "kg"}`],
                [bn ? "অবস্থা" : "Condition", o.product_condition === "wet" ? (bn ? "ভেজা" : "Wet") : (bn ? "শুকনো" : "Dry")],
                [bn ? "প্যাকেজিং" : "Packaging", `${o.packaging_type} × ${o.package_count}`],
                [bn ? "পিকআপ" : "Pickup", `${o.pickup_area ? o.pickup_area + ", " : ""}${o.pickup_district}${isAssigned ? ` — ${o.pickup_address}` : ""}`],
                [bn ? "গন্তব্য" : "Destination", `${o.destination_area ? o.destination_area + ", " : ""}${o.destination_district}${isAssigned ? ` — ${o.destination_address}` : ""}`],
                [bn ? "পিকআপ তারিখ" : "Pickup date", `${dt(o.pickup_date, locale)} ${o.pickup_time ?? ""}`],
                [bn ? "ডেলিভারি তারিখ" : "Delivery by", dt(o.delivery_deadline, locale)],
                [bn ? "গাড়ি" : "Vehicle", `${bn ? o.vehicle_type_bn : o.vehicle_type_en} · ≥ ${o.min_capacity_tons} ${bn ? "টন" : "t"}`],
                [bn ? "বিড শেষ" : "Bidding ends", dtt(o.bidding_deadline, locale)],
                [bn ? "বাজেট" : "Seller budget", o.expected_budget ? money(o.expected_budget, locale) : (bn ? "দেওয়া হয়নি" : "Not given")],
                [bn ? "গাড়ি সংখ্যা" : "Vehicles required", o.vehicles_required],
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
                  <a key={img.id} href={`/api/files/${img.file_id}`} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${img.file_id}`} alt="" className="h-24 w-full object-cover" />
                  </a>
                ))}
              </div>
            ) : null}
            {!isAssigned ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                {bn ? "সেলারের যোগাযোগ ও সম্পূর্ণ ঠিকানা বিড গৃহীত হলে দেখা যাবে।" : "The seller's contact and full address are shown after your bid is accepted."}
              </p>
            ) : null}
          </Section>

          {isAssigned ? (
            <>
              <Section title={bn ? "সেলার ও ডেলিভারি" : "Seller and delivery"}>
                <KeyValue
                  items={[
                    [bn ? "সেলার" : "Seller", o.seller_company ?? o.seller_name],
                    [bn ? "পিকআপ যোগাযোগ" : "Pickup contact", `${o.pickup_contact_name} · ${o.pickup_contact_phone}`],
                    [bn ? "গ্রহণকারী" : "Receiver", `${o.receiver_name} · ${o.receiver_phone}`],
                    [bn ? "সম্পূর্ণ ঠিকানা" : "Full address", o.destination_address],
                  ]}
                />
              </Section>

              <Section title={bn ? "ডেলিভারি আপডেট" : "Delivery updates"}>
                <div className="space-y-4">
                  {o.status === "assigned" ? (
                    <InlineForm action={updateDeliveryAction}>
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="action" value="schedule_pickup" />
                      <button className="btn-primary w-full">{bn ? "পিকআপ নিশ্চিত করুন" : "Confirm pickup plan"}</button>
                    </InlineForm>
                  ) : null}

                  {o.status === "pickup_scheduled" ? (
                    <form action={updateDeliveryAction} className="space-y-2">
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="action" value="confirm_pickup" />
                      <label className="label" htmlFor="pickup-note">{bn ? "পিকআপ প্রমাণ (ছবি)" : "Pickup proof (photo)"}</label>
                      <input id="pickup-note" name="note" className="input" placeholder={bn ? "সংক্ষিপ্ত নোট" : "Short note"} />
                      <input name="proof" type="file" accept="image/jpeg,image/png,image/webp" className="input" required />
                      <button className="btn-primary w-full">{bn ? "পণ্য পিকআপ হয়েছে" : "Goods collected"}</button>
                    </form>
                  ) : null}

                  {o.status === "picked_up" ? (
                    <InlineForm action={updateDeliveryAction}>
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="action" value="start_transport" />
                      <button className="btn-primary w-full">{bn ? "পরিবহন শুরু করুন" : "Start transport"}</button>
                    </InlineForm>
                  ) : null}

                  {o.status === "in_transit" ? (
                    <form action={updateDeliveryAction} className="space-y-2">
                      <input type="hidden" name="order_id" value={id} />
                      <input type="hidden" name="action" value="mark_delivered" />
                      <p className="text-sm font-medium text-navy-900">{bn ? "ডেলিভারি সম্পন্ন করুন" : "Mark as delivered"}</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input name="receiver_name" className="input" placeholder={bn ? "গ্রহণকারীর নাম" : "Receiver name"} required defaultValue={o.receiver_name} />
                        <input name="receiver_phone" className="input" placeholder={bn ? "গ্রহণকারীর ফোন" : "Receiver phone"} required defaultValue={o.receiver_phone} />
                      </div>
                      <input name="delivered_at" type="datetime-local" className="input" />
                      <input name="note" className="input" placeholder={bn ? "নোট (ঐচ্ছিক)" : "Note (optional)"} />
                      <input name="proof" type="file" accept="image/jpeg,image/png,image/webp" className="input" required />
                      <button className="btn-primary w-full">{bn ? "ডেলিভারি জমা দিন" : "Submit delivery"}</button>
                    </form>
                  ) : null}

                  {["assigned", "pickup_scheduled", "picked_up", "in_transit"].includes(o.status) ? (
                    <details className="rounded-lg border border-slate-200 p-3">
                      <summary className="cursor-pointer text-sm font-medium text-red-700">{bn ? "সমস্যা বা ব্যর্থ ডেলিভারি জানান" : "Report an issue or failed delivery"}</summary>
                      <div className="mt-3 space-y-2">
                        <form action={updateDeliveryAction} className="space-y-2">
                          <input type="hidden" name="order_id" value={id} />
                          <input type="hidden" name="action" value="failed_delivery" />
                          <input name="note" className="input" placeholder={bn ? "ব্যর্থতার কারণ" : "Reason for failure"} required />
                          <button className="btn-outline w-full">{bn ? "ডেলিভারি ব্যর্থ" : "Mark failed delivery"}</button>
                        </form>
                        <form action={raiseTransporterDisputeAction} className="space-y-2 border-t border-slate-100 pt-2">
                          <input type="hidden" name="order_id" value={id} />
                          <select name="reason" className="input" required>
                            <option value="Seller not reachable">{bn ? "সেলার যোগাযোগে নেই" : "Seller not reachable"}</option>
                            <option value="Receiver refused goods">{bn ? "গ্রহণকারী পণ্য নেননি" : "Receiver refused goods"}</option>
                            <option value="Wrong address">{bn ? "ভুল ঠিকানা" : "Wrong address"}</option>
                            <option value="Other">{bn ? "অন্যান্য" : "Other"}</option>
                          </select>
                          <textarea name="description" className="input min-h-16" placeholder={bn ? "বিস্তারিত" : "Details"} required />
                          <input name="evidence" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="input" />
                          <button className="btn-outline w-full">{bn ? "বিরোধ খুলুন" : "Open dispute"}</button>
                        </form>
                      </div>
                    </details>
                  ) : null}

                  {proofs.length ? (
                    <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2 text-sm">
                      {proofs.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                          <span>{p.kind === "delivery" ? (bn ? "ডেলিভারি প্রমাণ" : "Delivery proof") : (bn ? "পিকআপ প্রমাণ" : "Pickup proof")} · {dtt(p.created_at, locale)}</span>
                          {p.file_id ? <a href={`/api/files/${p.file_id}`} target="_blank" rel="noreferrer" className="text-xs font-medium text-sky-700 hover:underline">{bn ? "দেখুন" : "View"}</a> : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </Section>
            </>
          ) : null}

          {timeline.length ? (
            <Section title={bn ? "অর্ডার টাইমলাইন" : "Order timeline"}>
              <Timeline items={timeline.map((t) => ({
                status: label(ORDER_STATUS_LABEL, t.to_status, locale),
                at: t.created_at,
                actor: t.seller_name || t.transporter_name || t.actor_email || (bn ? "সিস্টেম" : "System"),
                note: t.note,
              }))} />
            </Section>
          ) : null}
        </div>

        <div className="space-y-5">
          <Section title={bn ? "আপনার বিড" : "Your bid"}>
            {myBid ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold text-navy-900">{money(myBid.offered_price, locale)}</p>
                  <Badge tone={statusTone(myBid.status)}>{label(BID_STATUS_LABEL, myBid.status, locale)}</Badge>
                </div>
                <p className="text-sm text-slate-600">{myBid.eta_hours} {bn ? "ঘণ্টায় ডেলিভারি" : "hours delivery"} · {bn ? myBid.vt_bn : myBid.vt_en} · {myBid.registration_number}</p>
                {myBid.valid_until ? <p className="text-xs text-slate-500">{bn ? "বৈধ" : "Valid until"} {dt(myBid.valid_until, locale)}</p> : null}
                {myBid.status === "active" ? (
                  <>
                    <details className="rounded-lg border border-slate-200 p-3">
                      <summary className="cursor-pointer text-sm font-medium text-sky-700">{bn ? "বিড সম্পাদনা" : "Edit bid"}</summary>
                      <div className="mt-3">
                        {o.status === "open_for_bidding" ? (
                          <BidForm action={editBidAction} locale={locale} orderId={id} vehicles={vehicles.map((v) => ({ id: v.id, label: `${bn ? v.vt_bn : v.vt_en} · ${v.registration_number} · ${v.capacity_tons}t` }))} bid={myBid} minPrice={minPrice} />
                        ) : (
                          <p className="text-sm text-slate-500">{bn ? "বিড বন্ধ, তাই সম্পাদনা করা যাবে না।" : "Bidding is closed, so the bid cannot be edited."}</p>
                        )}
                      </div>
                    </details>
                    <InlineForm action={withdrawBidAction} confirm={bn ? "বিড প্রত্যাহার করবেন?" : "Withdraw this bid?"}>
                      <input type="hidden" name="bid_id" value={myBid.id} />
                      <button className="btn-outline w-full text-red-700">{bn ? "বিড প্রত্যাহার" : "Withdraw bid"}</button>
                    </InlineForm>
                  </>
                ) : null}
                {myBid.status === "accepted" ? (
                  <Alert tone="success">{bn ? "অভিনন্দন! আপনার বিড গৃহীত হয়েছে।" : "Congratulations. Your bid was accepted."}</Alert>
                ) : null}
              </div>
            ) : o.status !== "open_for_bidding" ? (
              <Empty title={bn ? "এই অর্ডারে বিড করা যাবে না।" : "This order is not open for bids."} hint={bn ? "বিড শেষ হয়েছে বা অর্ডার এগিয়ে গেছে।" : "Bidding has ended or the order has moved on."} />
            ) : !allow.canBid ? (
              <>
                <Alert tone="warning">{bn ? "এই মাসের বিড সীমা শেষ।" : "Your monthly bid limit is used up."}</Alert>
                <Link href="/transporter/membership" className="btn-primary mt-3 w-full">{bn ? "প্ল্যান আপগ্রেড করুন" : "Upgrade your plan"}</Link>
              </>
            ) : !elig.eligible ? (
              <div className="space-y-2">
                <Alert tone="warning">{bn ? "আপনি এই অর্ডারে বিড করার যোগ্য নন।" : "You are not eligible to bid on this order."}</Alert>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {elig.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" /> {bn ? r.bn : r.en}</li>
                  ))}
                </ul>
                <Link href="/transporter/vehicles" className="btn-outline w-full">{bn ? "গাড়ি দেখুন" : "Manage vehicles"}</Link>
              </div>
            ) : (
              <>
                <BidForm action={submitBidAction} locale={locale} orderId={id} vehicles={vehicles.map((v) => ({ id: v.id, label: `${bn ? v.vt_bn : v.vt_en} · ${v.registration_number} · ${v.capacity_tons}t` }))} minPrice={minPrice} />
                <p className="mt-2 text-xs text-slate-500">
                  {bn ? "এই মাসে" : "This month"}: {allow.used}{allow.limit !== null ? `/${allow.limit}` : ""} {bn ? "বিড ব্যবহৃত।" : "bids used."}
                </p>
              </>
            )}
          </Section>

          <CardPad>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-900"><ShieldCheck size={16} /> {bn ? "নিয়ম" : "Rules"}</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
              <li className="flex gap-1.5"><CheckCircle2 size={13} className="mt-0.5 text-emerald-600" /> {bn ? "একটি অর্ডারে একবারই সক্রিয় বিড রাখা যায়।" : "Only one active bid per order."}</li>
              <li className="flex gap-1.5"><CheckCircle2 size={13} className="mt-0.5 text-emerald-600" /> {bn ? "প্রতিযোগীর দাম দেখা যায় না।" : "Competitor prices are hidden."}</li>
              <li className="flex gap-1.5"><Clock size={13} className="mt-0.5 text-amber-600" /> {bn ? "শেষ সময়ের পরে বিড জমা হয় না।" : "Bids are blocked after the deadline."}</li>
              <li className="flex gap-1.5"><Truck size={13} className="mt-0.5 text-sky-600" /> {bn ? "যাচাইকৃত, উপলব্ধ গাড়ি দিয়েই বিড দিতে হবে।" : "Bid with an approved, available vehicle."}</li>
              <li className="flex gap-1.5"><MapPin size={13} className="mt-0.5 text-slate-500" /> {bn ? "শেষ সময়" : "Deadline"}: {dtt(o.bidding_deadline, locale)}</li>
            </ul>
          </CardPad>
        </div>
      </div>
    </div>
  );
}
