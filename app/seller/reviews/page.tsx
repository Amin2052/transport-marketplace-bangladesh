import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";

export default async function SellerReviewsPage() {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT r.*, o.order_number, o.product_name, tp.company_name, tp.full_name FROM reviews r
     JOIN transport_orders o ON o.id = r.order_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = r.transporter_id
     WHERE r.seller_id = ? ORDER BY r.created_at DESC`, user.id);
  const pending = all<any>(
    `SELECT o.id, o.order_number, o.product_name, o.updated_at FROM transport_orders o
     WHERE o.seller_id = ? AND o.status = 'completed' AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.order_id = o.id)
     ORDER BY o.updated_at DESC`, user.id);

  return (
    <div>
      <PageHeader
        title={bn ? "রিভিউ" : "Reviews"}
        subtitle={bn ? "সম্পন্ন অর্ডারের পরে ট্রান্সপোর্টারকে রেটিং দিন।" : "Rate transporters after a completed order."}
      />
      <div className="space-y-5">
        {pending.length ? (
          <section className="card-pad">
            <h2 className="font-semibold text-navy-900">{bn ? "রিভিউ দেওয়ার অপেক্ষায়" : "Waiting for your review"}</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {pending.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{o.product_name}</p>
                    <p className="text-xs text-slate-500">{o.order_number} · {dt(o.updated_at, locale)}</p>
                  </div>
                  <Link href={`/seller/orders/${o.id}`} className="btn-outline btn-sm">{bn ? "রিভিউ দিন" : "Review"}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="card-pad">
          <h2 className="font-semibold text-navy-900">{bn ? "আপনার দেওয়া রিভিউ" : "Reviews you gave"}</h2>
          {rows.length === 0 ? (
            <div className="mt-3"><Empty title={bn ? "এখনো কোনো রিভিউ নেই।" : "No reviews yet."} /></div>
          ) : (
            <ul className="mt-3 space-y-3">
              {rows.map((r) => (
                <li key={r.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-navy-900">{r.company_name ?? r.full_name}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-600">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></span>
                      {r.status === "hidden" ? <Badge tone="red">{bn ? "লুকানো" : "Hidden"}</Badge> : null}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{r.order_number} · {r.product_name} · {dt(r.created_at, locale)}</p>
                  {r.comment ? <p className="mt-2 text-sm text-slate-700">{r.comment}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
