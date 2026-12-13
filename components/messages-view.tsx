import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt, dtt } from "@/lib/format";
import { Badge, Empty } from "@/components/ui";
import { InlineForm } from "@/components/forms";
import { sendMessageAction } from "@/app/actions/seller";
import Link from "next/link";

export async function MessagesView({ userId, role }: { userId: string; role: "seller" | "transporter" }) {
  const locale = await getLocale();
  const bn = locale === "bn";
  const convs = all<any>(
    `SELECT c.*, o.order_number, o.product_name, o.status order_status,
            sp.full_name seller_name, sp.company_name seller_company,
            tp.full_name transporter_name, tp.company_name transporter_company,
            (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_at IS NULL) unread
     FROM conversations c JOIN transport_orders o ON o.id = c.order_id
     LEFT JOIN seller_profiles sp ON sp.user_id = c.seller_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = c.transporter_id
     WHERE ${role === "seller" ? "c.seller_id" : "c.transporter_id"} = ?
     ORDER BY c.created_at DESC`, userId, userId);

  if (convs.length === 0) {
    return (
      <Empty
        title={bn ? "কোনো বার্তা নেই।" : "No messages yet."}
        hint={bn ? "বিড বা অর্ডার নিয়ে বার্তা পাঠালে এখানে দেখা যাবে।" : "Messages about bids and orders appear here."}
      />
    );
  }

  return (
    <div className="space-y-4">
      {convs.map((c) => {
        const messages = all<any>(
          `SELECT m.*, f.original_name FROM messages m LEFT JOIN files f ON f.id = m.file_id
           WHERE m.conversation_id = ? ORDER BY m.created_at ASC LIMIT 100`, c.id);
        const partner = role === "seller" ? (c.transporter_company ?? c.transporter_name) : (c.seller_company ?? c.seller_name);
        return (
          <div key={c.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-navy-900">{partner}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-mono">{c.order_number}</span> · {c.product_name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {c.unread > 0 ? <Badge tone="red">{c.unread} {bn ? "নতুন" : "new"}</Badge> : null}
                <Link
                  href={role === "seller" ? `/seller/orders/${c.order_id}` : `/transporter/orders/${c.order_id}`}
                  className="text-xs font-medium text-sky-700 hover:underline"
                >
                  {bn ? "অর্ডার দেখুন" : "View order"}
                </Link>
              </div>
            </div>
            <div className="max-h-80 space-y-2 overflow-y-auto bg-slate-50/60 px-4 py-3">
              {messages.length === 0 ? <p className="text-sm text-slate-500">{bn ? "এখনো কোনো বার্তা নেই।" : "No messages yet."}</p> : null}
              {messages.map((m) => {
                const mine = m.sender_id === userId;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${mine ? "bg-navy-800 text-white" : "bg-white text-navy-900 ring-1 ring-slate-200"}`}>
                      {m.body ? <p className="whitespace-pre-wrap break-words">{m.body}</p> : null}
                      {m.file_id ? (
                        <a href={`/api/files/${m.file_id}`} target="_blank" rel="noreferrer" className={`mt-1 block text-xs underline ${mine ? "text-sky-200" : "text-sky-700"}`}>
                          {m.original_name ?? (bn ? "সংযুক্তি" : "Attachment")}
                        </a>
                      ) : null}
                      <p className={`mt-1 text-[10px] ${mine ? "text-navy-200" : "text-slate-400"}`}>{dtt(m.created_at, locale)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <InlineForm
              action={sendMessageAction}
              className="flex flex-col gap-2 border-t border-slate-100 p-3 sm:flex-row sm:items-end"
            >
              <input type="hidden" name="order_id" value={c.order_id} />
              {role === "seller" ? <input type="hidden" name="transporter_id" value={c.transporter_id} /> : null}
              <input type="hidden" name="next" value={role === "seller" ? "/seller/messages" : "/transporter/messages"} />
              <div className="flex-1">
                <label className="sr-only" htmlFor={`msg-${c.id}`}>{bn ? "বার্তা" : "Message"}</label>
                <textarea id={`msg-${c.id}`} name="body" rows={2} className="input min-h-11" placeholder={bn ? "বার্তা লিখুন…" : "Write a message…"} maxLength={2000} />
              </div>
              <div className="flex items-center gap-2">
                <label className="btn-outline btn-sm cursor-pointer">
                  {bn ? "ফাইল" : "File"}
                  <input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" />
                </label>
                <button className="btn-primary btn-sm">{bn ? "পাঠান" : "Send"}</button>
              </div>
            </InlineForm>
            <p className="px-4 pb-2 text-[11px] text-slate-400">{bn ? "শেষ বার্তা" : "Started"} {dt(c.created_at, locale)}</p>
          </div>
        );
      })}
    </div>
  );
}
