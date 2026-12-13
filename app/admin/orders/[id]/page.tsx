import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { orderSummary, orderTimeline } from "@/lib/orders";
import { dt, dtt, label, money, ORDER_STATUS_LABEL, BID_STATUS_LABEL, statusTone } from "@/lib/format";
import { Badge, CardPad, Empty, KeyValue, PageHeader, Section, Timeline } from "@/components/ui";
import { Flash } from "@/components/flash";
import { adminCancelOrderAction } from "@/app/actions/admin";

export default async function AdminOrderDetail({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const o = orderSummary(id);
  if (!o) notFound();
  const bids = all<any>(
    `SELECT b.*, tp.company_name, v.registration_number FROM bids b
     LEFT JOIN transporter_profiles tp ON tp.user_id = b.transporter_id
     JOIN vehicles v ON v.id = b.vehicle_id WHERE b.order_id = ? ORDER BY b.offered_price ASC`, id);
  const proofs = all<any>("SELECT * FROM proofs WHERE order_id = ? ORDER BY created_at", id);
  const disputes = all<any>("SELECT * FROM disputes WHERE order_id = ? ORDER BY created_at DESC", id);
  const timeline = orderTimeline(id);
  const review = get<any>("SELECT * FROM reviews WHERE order_id = ?", id);

  return (
    <div>
      <PageHeader
        title={o.product_name}
        subtitle={<span className="font-mono text-xs">{o.order_number} · {o.pickup_district} → {o.destination_district}</span>}
        actions={<><Badge tone={statusTone(o.status)}>{label(ORDER_STATUS_LABEL, o.status, locale)}</Badge><Link href="/admin/orders" className="btn-outline">{bn ? "ফিরুন" : "Back"}</Link></>}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Section title={bn ? "অর্ডার" : "Order"}>
            <KeyValue items={[
              [bn ? "সেলার" : "Seller", <Link key="s" href={`/admin/users/${o.seller_id}`} className="text-sky-700 hover:underline">{o.seller_company ?? o.seller_name}</Link>],
              [bn ? "ক্যাটাগরি" : "Category", bn ? o.category_bn : o.category_en],
              [bn ? "ওজন" : "Weight", `${o.weight} ${o.weight_unit}`],
              [bn ? "পণ্যের অবস্থা" : "Condition", o.product_condition],
              [bn ? "পিকআপ" : "Pickup", `${o.pickup_address}, ${o.pickup_district}`],
              [bn ? "গন্তব্য" : "Destination", `${o.destination_address}, ${o.destination_district}`],
              [bn ? "পিকআপ তারিখ" : "Pickup date", dt(o.pickup_date, locale)],
              [bn ? "বিড শেষ" : "Bidding deadline", dtt(o.bidding_deadline, locale)],
              [bn ? "বাজেট" : "Expected budget", o.expected_budget ? money(o.expected_budget, locale) : "—"],
              [bn ? "গাড়ি" : "Vehicle", bn ? o.vehicle_type_bn : o.vehicle_type_en],
              [bn ? "অ্যাসাইন" : "Assigned to", o.transporter_company ?? "—"],
              [bn ? "সম্মত ভাড়া" : "Agreed price", o.agreed_price ? money(o.agreed_price, locale) : "—"],
              [bn ? "পিকআপ যোগাযোগ" : "Pickup contact", `${o.pickup_contact_name} · ${o.pickup_contact_phone}`],
              [bn ? "গ্রহণকারী" : "Receiver", `${o.receiver_name} · ${o.receiver_phone}`],
            ]} />
          </Section>

          <Section title={bn ? "বিড" : "Bids"} description={bn ? "অ্যাডমিন বিডের দাম বদলাতে পারেন না, শুধু দেখতে পারেন।" : "Admins can read bids but cannot change a bid price."}>
            {bids.length === 0 ? <Empty title={bn ? "কোনো বিড নেই।" : "No bids."} /> : (
              <div className="table-wrap"><table className="tbl">
                <thead><tr><th>{bn ? "ট্রান্সপোর্টার" : "Transporter"}</th><th>{bn ? "দাম" : "Price"}</th><th>{bn ? "সময়" : "ETA"}</th><th>{bn ? "গাড়ি" : "Vehicle"}</th><th>{bn ? "স্ট্যাটাস" : "Status"}</th><th>{bn ? "জমা" : "Submitted"}</th></tr></thead>
                <tbody>{bids.map((b) => (
                  <tr key={b.id}>
                    <td>{b.company_name}</td>
                    <td className="font-semibold">{money(b.offered_price, locale)}</td>
                    <td>{b.eta_hours}h</td>
                    <td>{b.registration_number}</td>
                    <td><Badge tone={statusTone(b.status)}>{label(BID_STATUS_LABEL, b.status, locale)}</Badge></td>
                    <td>{dt(b.submitted_at, locale)}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </Section>

          <Section title={bn ? "প্রমাণ ও বিরোধ" : "Proof and disputes"}>
            {proofs.length ? (
              <ul className="mb-3 space-y-1 text-sm">
                {proofs.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span>{p.kind} · {dtt(p.created_at, locale)} · {p.receiver_name ?? ""}</span>
                    {p.file_id ? <a href={`/api/files/${p.file_id}`} target="_blank" rel="noreferrer" className="text-xs text-sky-700 hover:underline">{bn ? "দেখুন" : "View"}</a> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="mb-3 text-sm text-slate-500">{bn ? "কোনো প্রমাণ নেই।" : "No proof uploaded."}</p>}
            {disputes.length === 0 ? <p className="text-sm text-slate-500">{bn ? "কোনো বিরোধ নেই।" : "No disputes."}</p> : (
              <ul className="space-y-2 text-sm">
                {disputes.map((d) => (
                  <li key={d.id} className="rounded-lg bg-amber-50 p-3">
                    <p className="font-medium">{d.reason} · <Badge tone={statusTone(d.status)}>{d.status}</Badge></p>
                    <p className="mt-1 text-slate-700">{d.description}</p>
                    {d.decision ? <p className="mt-1 text-xs">{bn ? "সিদ্ধান্ত" : "Decision"}: {d.decision}</p> : null}
                  </li>
                ))}
              </ul>
            )}
            {review ? <p className="mt-3 text-sm">{bn ? "রিভিউ" : "Review"}: {"★".repeat(review.rating)} {review.comment}</p> : null}
          </Section>
        </div>

        <div className="space-y-5">
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "ব্যবস্থাপনা" : "Management"}</h2>
            <p className="mt-1 text-xs text-slate-500">{bn ? "বাতিল করলে কারণ আবশ্যক এবং লগ হবে।" : "Cancellation needs a reason and is audited."}</p>
            <form action={adminCancelOrderAction} className="mt-3 space-y-2">
              <input type="hidden" name="order_id" value={id} />
              <input name="reason" className="input" placeholder={bn ? "বাতিলের কারণ" : "Reason for cancellation"} required maxLength={300} />
              <button className="btn-danger w-full">{bn ? "অর্ডার বাতিল করুন" : "Cancel order"}</button>
            </form>
            <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
              {bn ? "অ্যাডমিন নির্বাচিত ট্রান্সপোর্টার চুপচাপ বদলাতে পারেন না। ব্যতিক্রমী হস্তক্ষেপের কারণ লগ হয়।" : "Admins cannot silently replace the selected transporter. Any intervention is logged with a reason."}
            </p>
          </CardPad>
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "টাইমলাইন" : "Timeline"}</h2>
            <div className="mt-3">
              <Timeline items={timeline.map((t) => ({
                status: label(ORDER_STATUS_LABEL, t.to_status, locale),
                at: t.created_at,
                actor: t.seller_name || t.transporter_name || t.actor_email || "System",
                note: t.note,
              }))} />
            </div>
          </CardPad>
        </div>
      </div>
    </div>
  );
}
