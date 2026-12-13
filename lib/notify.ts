import "server-only";
import { all, run, newId, get } from "./db";

export type NotificationInput = {
  type: string;
  titleEn: string;
  titleBn: string;
  link?: string;
};

export function notify(userIds: string[], n: NotificationInput) {
  const stmt = "INSERT INTO notifications (id,user_id,type,title_en,title_bn,link) VALUES (?,?,?,?,?,?)";
  for (const id of [...new Set(userIds.filter(Boolean))]) run(stmt, newId(), id, n.type, n.titleEn, n.titleBn, n.link ?? null);
}

export function notifyAdmins(n: NotificationInput) {
  const admins = all<{ id: string }>("SELECT id FROM users WHERE role = 'admin' AND status = 'approved'");
  notify(admins.map((a) => a.id), n);
}

export function unreadCount(userId: string) {
  return get<{ c: number }>("SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND read_at IS NULL", userId)?.c ?? 0;
}

export async function notifySellerOfOrder(orderId: string, n: NotificationInput) {
  const o = get<{ seller_id: string }>("SELECT seller_id FROM transport_orders WHERE id = ?", orderId);
  if (o) notify([o.seller_id], n);
}
