import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dtt } from "@/lib/format";
import { Empty, PageHeader } from "@/components/ui";
import { markNotificationsReadAction } from "@/app/actions/auth";

export default async function SellerNotificationsPage() {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const rows = all<any>("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100", user.id);
  return (
    <div>
      <PageHeader
        title={bn ? "নোটিফিকেশন" : "Notifications"}
        subtitle={bn ? "বিড, অর্ডার ও ডেলিভারির সর্বশেষ খবর।" : "Latest news about bids, orders and deliveries."}
        actions={
          <form action={markNotificationsReadAction}>
            <input type="hidden" name="all" value="1" />
            <input type="hidden" name="next" value="/seller/notifications" />
            <button className="btn-outline">{bn ? "সব পঠিত করুন" : "Mark all read"}</button>
          </form>
        }
      />
      {rows.length === 0 ? (
        <Empty title={bn ? "কোনো নোটিফিকেশন নেই।" : "No notifications yet."} />
      ) : (
        <div className="card divide-y divide-slate-100">
          {rows.map((n) => (
            <div key={n.id} className={`flex items-start justify-between gap-3 px-4 py-3 ${n.read_at ? "" : "bg-sky-50/50"}`}>
              <div className="min-w-0">
                <p className="text-sm text-navy-900">{bn ? n.title_bn : n.title_en}</p>
                <p className="mt-0.5 text-xs text-slate-500">{dtt(n.created_at, locale)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link ? <Link href={n.link} className="text-xs font-medium text-sky-700 hover:underline">{bn ? "দেখুন" : "Open"}</Link> : null}
                {!n.read_at ? (
                  <form action={markNotificationsReadAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="next" value="/seller/notifications" />
                    <button className="text-xs text-slate-500 hover:underline">{bn ? "পঠিত" : "Mark read"}</button>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
