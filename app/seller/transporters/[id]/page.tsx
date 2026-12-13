import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Mail, MapPin, Phone, Star, Truck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all, get } from "@/lib/db";
import { dt, label, ACCOUNT_STATUS_LABEL } from "@/lib/format";
import { Badge, CardPad, Empty, KeyValue, PageHeader } from "@/components/ui";

export default async function TransporterProfileForSeller({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const t = get<any>(
    `SELECT u.*, p.*, u.id AS user_id FROM users u JOIN transporter_profiles p ON p.user_id = u.id
     WHERE u.id = ? AND u.role = 'transporter'`, id);
  if (!t) notFound();

  const stats = get<any>(
    `SELECT (SELECT COUNT(*) FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id WHERE a.transporter_id=? AND o.status='completed') completed,
            (SELECT AVG(rating) FROM reviews r WHERE r.transporter_id=? AND r.status='visible') avg_rating,
            (SELECT COUNT(*) FROM reviews r WHERE r.transporter_id=? AND r.status='visible') review_count,
            (SELECT COUNT(*) FROM vehicles v WHERE v.transporter_id=? AND v.status='approved') vehicles`,
    id, id, id, id);
  const vehicles = all<any>(
    `SELECT v.*, vt.name_en, vt.name_bn FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE v.transporter_id = ? AND v.status = 'approved'`, id);
  const reviews = all<any>(
    "SELECT * FROM reviews WHERE transporter_id = ? AND status='visible' ORDER BY created_at DESC LIMIT 10", id);

  return (
    <div>
      <PageHeader
        title={t.company_name}
        subtitle={<span>{t.full_name} · {t.district}, {t.division}</span>}
        actions={<Link href="/seller/bids" className="btn-outline">{bn ? "বিডে ফিরুন" : "Back to bids"}</Link>}
      />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <CardPad>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="green"><BadgeCheck size={13} /> {bn ? "যাচাইকৃত" : "Verified"}</Badge>
            <Badge tone={t.status === "approved" ? "green" : "amber"}>{label(ACCOUNT_STATUS_LABEL, t.status, locale)}</Badge>
            {t.approved_at ? <span className="text-xs text-slate-500">{bn ? "অনুমোদিত" : "Approved"} {dt(t.approved_at, locale)}</span> : null}
          </div>
          <div className="mt-4"><KeyValue items={[
            [bn ? "কোম্পানি" : "Company", t.company_name],
            [bn ? "যোগাযোগ" : "Contact person", t.full_name],
            [bn ? "অভিজ্ঞতা" : "Business description", t.business_description || "—"],
            [bn ? "সদস্য" : "Member since", dt(t.created_at, locale)],
            [bn ? "ঠিকানা" : "Address", `${t.business_address}, ${t.upazila ? t.upazila + ", " : ""}${t.district}`],
            [bn ? "সম্পন্ন ডেলিভারি" : "Completed deliveries", stats.completed],
          ]} /></div>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-sm">
            <span className="inline-flex items-center gap-1.5 text-slate-700"><Star size={15} className="text-amber-500" />
              {stats.avg_rating ? Number(stats.avg_rating).toFixed(1) : "—"} ({stats.review_count} {bn ? "রিভিউ" : "reviews"})
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-700"><MapPin size={15} /> {t.district}</span>
          </div>
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
            <p className="flex items-center gap-2"><Phone size={15} /> {t.phone}</p>
            <p className="mt-1 flex items-center gap-2"><Mail size={15} /> {t.email}</p>
            <p className="mt-2 text-xs text-slate-500">
              {bn ? "যোগাযোগের তথ্য শুধু অর্ডারের কাজে ব্যবহার করুন।" : "Use these contact details only for order work."}
            </p>
          </div>
        </CardPad>

        <div className="space-y-5">
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "গাড়ি" : "Vehicles"} ({vehicles.length})</h2>
            {vehicles.length === 0 ? <div className="mt-3"><Empty title={bn ? "কোনো অনুমোদিত গাড়ি নেই।" : "No approved vehicles."} /></div> : (
              <ul className="mt-3 space-y-2">
                {vehicles.map((v) => (
                  <li key={v.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium"><Truck size={15} /> {bn ? v.name_bn : v.name_en}</p>
                    <p className="mt-1 text-xs text-slate-500">{v.registration_number} · {v.capacity_tons} {bn ? "টন" : "t"} · {v.covered ? (bn ? "কভারড" : "Covered") : (bn ? "খোলা" : "Open")}{v.refrigerated ? ` · ${bn ? "রেফ্রিজারেটেড" : "Refrigerated"}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardPad>
          <CardPad>
            <h2 className="font-semibold text-navy-900">{bn ? "রিভিউ" : "Reviews"}</h2>
            {reviews.length === 0 ? <div className="mt-3"><Empty title={bn ? "কোনো রিভিউ নেই।" : "No reviews yet."} /></div> : (
              <ul className="mt-3 space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="text-sm">
                    <p className="text-amber-600">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></p>
                    {r.comment ? <p className="text-slate-700">{r.comment}</p> : null}
                    <p className="text-xs text-slate-400">{dt(r.created_at, locale)}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardPad>
        </div>
      </div>
    </div>
  );
}
