import "server-only";
import { all, get, run, tx, newId, nextSequence } from "./db";
import { notify, notifySellerOfOrder } from "./notify";

export const ORDER_STATUSES = [
  "draft", "open_for_bidding", "bidding_closed", "assigned", "pickup_scheduled",
  "picked_up", "in_transit", "delivered", "completed", "cancelled", "expired",
  "disputed", "failed_delivery",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Allowed status transitions. Every change is validated against this map. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["open_for_bidding", "cancelled"],
  open_for_bidding: ["bidding_closed", "assigned", "cancelled", "expired", "disputed"],
  bidding_closed: ["open_for_bidding", "assigned", "cancelled", "expired", "disputed"],
  assigned: ["pickup_scheduled", "cancelled", "disputed", "failed_delivery"],
  pickup_scheduled: ["picked_up", "cancelled", "disputed", "failed_delivery"],
  picked_up: ["in_transit", "disputed", "failed_delivery"],
  in_transit: ["delivered", "disputed", "failed_delivery"],
  delivered: ["completed", "disputed"],
  completed: ["disputed"],
  cancelled: [],
  expired: [],
  disputed: ["assigned", "completed", "cancelled", "picked_up", "in_transit", "delivered"],
  failed_delivery: ["disputed", "cancelled", "assigned"],
};

export function canTransition(from: string, to: string) {
  return (TRANSITIONS[from as OrderStatus] ?? []).includes(to as OrderStatus);
}

export function recordStatus(
  orderId: string,
  from: string | null,
  to: OrderStatus,
  actorId: string | null,
  note?: string | null,
) {
  run(
    "INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)",
    newId(), orderId, from, to, actorId, note ?? null,
  );
}

/** Atomic status change: validates the expected current status inside the write transaction. */
export function changeOrderStatus(
  orderId: string,
  expectedFrom: OrderStatus | OrderStatus[],
  to: OrderStatus,
  actorId: string | null,
  note?: string | null,
): { ok: boolean; error?: string; from?: string } {
  const froms = Array.isArray(expectedFrom) ? expectedFrom : [expectedFrom];
  return tx((db) => {
    const row = db.prepare("SELECT status FROM transport_orders WHERE id = ?").get(orderId) as { status: OrderStatus } | undefined;
    if (!row) return { ok: false, error: "NOT_FOUND" };
    if (!froms.includes(row.status)) return { ok: false, error: "INVALID_STATE", from: row.status };
    if (!canTransition(row.status, to)) return { ok: false, error: "TRANSITION_NOT_ALLOWED", from: row.status };
    db.prepare("UPDATE transport_orders SET status = ?, updated_at = ? WHERE id = ? AND status = ?")
      .run(to, new Date().toISOString(), orderId, row.status);
    db.prepare(
      "INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)",
    ).run(newId(), orderId, row.status, to, actorId, note ?? null);
    return { ok: true, from: row.status };
  });
}

export function publishOrder(orderId: string, sellerId: string) {
  return tx((db) => {
    const o = db.prepare("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?").get(orderId, sellerId) as any;
    if (!o) return { ok: false, error: "NOT_FOUND" as const };
    if (!["draft", "expired", "bidding_closed"].includes(o.status)) return { ok: false, error: "INVALID_STATE" as const };
    const num = `TM-${new Date().getFullYear()}-${String(nextSequence("order")).padStart(6, "0")}`;
    db.prepare(
      "UPDATE transport_orders SET status = 'open_for_bidding', order_number = ?, published_at = ?, updated_at = ? WHERE id = ?",
    ).run(num, new Date().toISOString(), new Date().toISOString(), orderId);
    db.prepare(
      "INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)",
    ).run(newId(), orderId, o.status, "open_for_bidding", sellerId, "Order published");
    return { ok: true, orderNumber: num };
  });
}

/* ---------------- transporter eligibility ---------------- */

export type Eligibility = { eligible: boolean; reasons: { en: string; bn: string }[] };

export function transporterEligibility(orderId: string, transporterId: string): Eligibility {
  const reasons: Eligibility["reasons"] = [];
  const order = get<any>(
    `SELECT o.*, vt.name_en vt_en, vt.name_bn vt_bn FROM transport_orders o
     LEFT JOIN vehicle_types vt ON vt.id = o.vehicle_type_id WHERE o.id = ?`, orderId);
  if (!order) return { eligible: false, reasons: [{ en: "Order not found", bn: "অর্ডার পাওয়া যায়নি" }] };
  if (order.seller_id === transporterId)
    reasons.push({ en: "You cannot bid on your own order.", bn: "নিজের অর্ডারে বিড করা যায় না।" });
  if (!["open_for_bidding"].includes(order.status))
    reasons.push({ en: "Bidding is not open for this order.", bn: "এই অর্ডারে বিড খোলা নেই।" });
  if (new Date(order.bidding_deadline).getTime() < Date.now())
    reasons.push({ en: "The bidding deadline has passed.", bn: "বিডের শেষ সময় পেরিয়ে গেছে।" });

  const vehicles = all<any>(
    `SELECT v.*, vt.name_en vt_en FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE v.transporter_id = ? AND v.status = 'approved' AND v.availability = 'available'`, transporterId);
  const routeOk = vehicles.filter((v) => {
    if (order.vehicle_type_id && v.vehicle_type_id !== order.vehicle_type_id) return false;
    if (Number(v.capacity_tons) < Number(order.min_capacity_tons)) return false;
    if (order.covered_required && !v.covered) return false;
    if (order.refrigerated_required && !v.refrigerated) return false;
    return true;
  });
  if (vehicles.length === 0)
    reasons.push({ en: "You have no approved, available vehicle.", bn: "আপনার কোনো অনুমোদিত ও উপলব্ধ গাড়ি নেই।" });
  else if (routeOk.length === 0)
    reasons.push({ en: "None of your vehicles meets this order's type, capacity or handling needs.", bn: "আপনার কোনো গাড়ি এই অর্ডারের ধরন, ধারণক্ষমতা বা প্রয়োজন পূরণ করে না।" });

  if (get<any>("SELECT 1 FROM disputes WHERE order_id = ? AND status = 'open'", orderId))
    reasons.push({ en: "This order is under dispute.", bn: "এই অর্ডারটি বিরোধের অধীনে।" });

  return { eligible: reasons.length === 0, reasons };
}

export function eligibleVehicles(orderId: string, transporterId: string) {
  const order = get<any>("SELECT * FROM transport_orders WHERE id = ?", orderId);
  if (!order) return [];
  return all<any>(
    `SELECT v.*, vt.name_en vt_en, vt.name_bn vt_bn FROM vehicles v JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE v.transporter_id = ? AND v.status = 'approved' AND v.availability = 'available'
       AND (? IS NULL OR v.vehicle_type_id = ?)
       AND v.capacity_tons >= ? AND (? = 0 OR v.covered = 1) AND (? = 0 OR v.refrigerated = 1)
     ORDER BY v.capacity_tons DESC`,
    transporterId, order.vehicle_type_id, order.vehicle_type_id, order.min_capacity_tons,
    order.covered_required, order.refrigerated_required);
}

/** Counts bids used in the current billing month, honouring the withdrawn-bid policy setting. */
export function bidsUsedThisMonth(transporterId: string, countWithdrawn = true) {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const row = get<{ c: number }>(
    `SELECT COUNT(DISTINCT order_id) c FROM bids WHERE transporter_id = ? AND submitted_at >= ?
     ${countWithdrawn ? "" : "AND status NOT IN ('withdrawn')"}`,
    transporterId, start.toISOString());
  return row?.c ?? 0;
}

export function orderTimeline(orderId: string) {
  return all<any>(
    `SELECT h.*, u.email actor_email, sp.full_name seller_name, tp.full_name transporter_name
     FROM order_status_history h
     LEFT JOIN users u ON u.id = h.actor_id
     LEFT JOIN seller_profiles sp ON sp.user_id = h.actor_id
     LEFT JOIN transporter_profiles tp ON tp.user_id = h.actor_id
     WHERE h.order_id = ? ORDER BY h.created_at ASC`, orderId);
}

export function expireStaleOrders() {
  // Deadline enforcement is lazy but server-side: called before lists and bid writes.
  const now = new Date().toISOString();
  const rows = all<{ id: string; status: string }>(
    "SELECT id,status FROM transport_orders WHERE status IN ('open_for_bidding','bidding_closed') AND bidding_deadline < ?", now);
  for (const r of rows) {
    if (r.status === "open_for_bidding") {
      changeOrderStatus(r.id, "open_for_bidding", "bidding_closed", null, "Bidding deadline passed");
      run("UPDATE bids SET status = 'expired' WHERE order_id = ? AND status = 'active'", r.id);
    }
    if (get<any>("SELECT expiry_date FROM transport_orders WHERE id = ?", r.id)?.expiry_date < now) {
      changeOrderStatus(r.id, "bidding_closed", "expired", null, "Order expiry date passed");
    }
  }
}

export function orderSummary(orderId: string) {
  return get<any>(
    `SELECT o.*, s.full_name seller_name, s.company_name seller_company, c.name_en category_en, c.name_bn category_bn,
            vt.name_en vehicle_type_en, vt.name_bn vehicle_type_bn,
            (SELECT COUNT(*) FROM bids b WHERE b.order_id = o.id AND b.status IN ('active','withdrawn','not_selected','accepted')) bid_count,
            a.transporter_id, a.agreed_price, a.id assignment_id,
            tp.full_name transporter_name, tp.company_name transporter_company
     FROM transport_orders o
     LEFT JOIN seller_profiles s ON s.user_id = o.seller_id
     LEFT JOIN product_categories c ON c.id = o.category_id
     LEFT JOIN vehicle_types vt ON vt.id = o.vehicle_type_id
     LEFT JOIN order_assignments a ON a.order_id = o.id
     LEFT JOIN transporter_profiles tp ON tp.user_id = a.transporter_id
     WHERE o.id = ?`, orderId);
}

export function publicOrderNumber(id: string) {
  return get<{ order_number: string }>("SELECT order_number FROM transport_orders WHERE id = ?", id)?.order_number ?? id;
}

export function canEditOrder(orderId: string, sellerId: string) {
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, sellerId);
  if (!o) return { ok: false, reason: "NOT_FOUND" };
  const bids = get<{ c: number }>("SELECT COUNT(*) c FROM bids WHERE order_id = ? AND status <> 'withdrawn'", orderId)?.c ?? 0;
  if (bids > 0) return { ok: false, reason: "BIDS_EXIST" };
  if (!["draft", "open_for_bidding", "bidding_closed"].includes(o.status)) return { ok: false, reason: "INVALID_STATE" };
  return { ok: true, order: o };
}
