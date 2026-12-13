import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { moderateReviewAction } from "@/app/actions/admin";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>(
    `SELECT r.*, o.order_number, o.product_name, sp.full_name seller_name, tp.company_name
     FROM reviews r JOIN transport_orders o ON o.id = r.order_id
     LEFT JOIN seller_profiles sp ON sp.user_id = r.seller_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = r.transporter_id
     ORDER BY r.created_at DESC LIMIT 200`);

  return (
    <div>
      <PageHeader
        title={bn ? "রিভিউ ও রেটিং" : "Reviews and ratings"}
        subtitle={bn ? "সম্পন্ন অর্ডারের রিভিউ। অনুপযুক্ত রিভিউ লুকানো যায়।" : "Reviews from completed orders. Hide inappropriate ones."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      {rows.length === 0 ? <Empty title={bn ? "কোনো রিভিউ নেই।" : "No reviews."} /> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-amber-600">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span>
                    <span className="ml-2 text-xs text-slate-500">{r.rating}/5</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{r.comment || (bn ? "কোনো মন্তব্য নেই।" : "No comment.")}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {r.seller_name} → {r.company_name} · <Link href={`/admin/orders/${r.order_id}`} className="text-sky-700 hover:underline">{r.order_number}</Link> · {dt(r.created_at, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={r.status === "visible" ? "green" : "red"}>{r.status}</Badge>
                  <form action={moderateReviewAction} className="flex items-center gap-1">
                    <input type="hidden" name="review_id" value={r.id} />
                    <input type="hidden" name="action" value={r.status === "visible" ? "hide" : "show"} />
                    <input name="reason" className="input h-8 w-32 py-1 text-xs" placeholder={bn ? "কারণ" : "Reason"} />
                    <button className="btn-outline btn-sm">{r.status === "visible" ? (bn ? "লুকান" : "Hide") : (bn ? "দেখান" : "Show")}</button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
