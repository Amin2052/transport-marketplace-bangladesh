import "server-only";
import { all, get } from "./db";

export type ListParams = {
  role: "seller" | "transporter" | "admin";
  userId: string;
  statuses?: string[];
  q?: string;
  division?: string;
  district?: string;
  destDistrict?: string;
  categoryId?: string;
  vehicleTypeId?: string;
  condition?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  perPage?: number;
  onlyEligibleFor?: string;
};

export function listOrders(p: ListParams) {
  const where: string[] = [];
  const args: any[] = [];
  const perPage = p.perPage ?? 12;
  const page = Math.max(1, p.page ?? 1);

  if (p.role === "seller") {
    where.push("o.seller_id = ?");
    args.push(p.userId);
  }
  if (p.role === "transporter") {
    where.push("o.status IN ('open_for_bidding','bidding_closed','expired')");
    where.push("o.seller_id <> ?");
    args.push(p.userId);
  }
  if (p.statuses?.length) {
    where.push(`o.status IN (${p.statuses.map(() => "?").join(",")})`);
    args.push(...p.statuses);
  }
  if (p.q) {
    where.push("(o.order_number LIKE ? OR o.product_name LIKE ? OR o.pickup_district LIKE ? OR o.destination_district LIKE ?)");
    const like = `%${p.q}%`;
    args.push(like, like, like, like);
  }
  if (p.division) { where.push("o.pickup_division = ?"); args.push(p.division); }
  if (p.district) { where.push("o.pickup_district = ?"); args.push(p.district); }
  if (p.destDistrict) { where.push("o.destination_district = ?"); args.push(p.destDistrict); }
  if (p.categoryId) { where.push("o.category_id = ?"); args.push(p.categoryId); }
  if (p.vehicleTypeId) { where.push("o.vehicle_type_id = ?"); args.push(p.vehicleTypeId); }
  if (p.condition) { where.push("o.product_condition = ?"); args.push(p.condition); }
  if (p.from) { where.push("o.pickup_date >= ?"); args.push(p.from); }
  if (p.to) { where.push("o.pickup_date <= ?"); args.push(p.to); }

  if (p.role === "transporter" && p.onlyEligibleFor) {
    // Eligibility is enforced in SQL so ineligible orders never reach the client.
    where.push(`(o.bidding_deadline >= ? AND EXISTS (
      SELECT 1 FROM vehicles v WHERE v.transporter_id = ? AND v.status = 'approved' AND v.availability = 'available'
        AND v.vehicle_type_id = o.vehicle_type_id AND v.capacity_tons >= o.min_capacity_tons
        AND (o.covered_required = 0 OR v.covered = 1) AND (o.refrigerated_required = 0 OR v.refrigerated = 1)))`);
    args.push(new Date().toISOString(), p.onlyEligibleFor);
  }

  const orderBy = p.sort === "pickup" ? "o.pickup_date ASC"
    : p.sort === "route" ? "o.pickup_district ASC, o.destination_district ASC"
    : "o.created_at DESC";

  const sqlWhere = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = get<{ c: number }>(`SELECT COUNT(*) c FROM transport_orders o ${sqlWhere}`, ...args)?.c ?? 0;
  const rows = all<any>(
    `SELECT o.*, c.name_en category_en, c.name_bn category_bn, vt.name_en vehicle_type_en, vt.name_bn vehicle_type_bn,
            s.full_name seller_name, s.company_name seller_company,
            (SELECT COUNT(*) FROM bids b WHERE b.order_id = o.id AND b.status IN ('active','accepted','not_selected','rejected','withdrawn')) bid_count,
            (SELECT b.offered_price FROM bids b WHERE b.order_id = o.id AND b.transporter_id = ? AND b.status IN ('active','accepted') ORDER BY b.submitted_at DESC LIMIT 1) my_bid,
            (SELECT b.id FROM bids b WHERE b.order_id = o.id AND b.transporter_id = ? AND b.status = 'active' LIMIT 1) my_bid_id,
            a.transporter_id, a.agreed_price, tp.company_name transporter_company
     FROM transport_orders o
     LEFT JOIN product_categories c ON c.id = o.category_id
     LEFT JOIN vehicle_types vt ON vt.id = o.vehicle_type_id
     LEFT JOIN seller_profiles s ON s.user_id = o.seller_id
     LEFT JOIN order_assignments a ON a.order_id = o.id
     LEFT JOIN transporter_profiles tp ON tp.user_id = a.transporter_id
     ${sqlWhere} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    p.userId, p.userId, ...args, perPage, (page - 1) * perPage);
  return { rows, total, page, perPage };
}

export function sellerStats(userId: string) {
  const s = (sql: string, ...a: any[]) => get<{ c: number }>(sql, ...a)?.c ?? 0;
  return {
    posted: s("SELECT COUNT(*) c FROM transport_orders WHERE seller_id = ? AND status <> 'draft'", userId),
    open: s("SELECT COUNT(*) c FROM transport_orders WHERE seller_id = ? AND status = 'open_for_bidding'", userId),
    withBids: s("SELECT COUNT(DISTINCT order_id) c FROM bids b JOIN transport_orders o ON o.id=b.order_id WHERE o.seller_id = ? AND b.status IN ('active','accepted')", userId),
    bids: s("SELECT COUNT(*) c FROM bids b JOIN transport_orders o ON o.id=b.order_id WHERE o.seller_id = ?", userId),
    assigned: s("SELECT COUNT(*) c FROM transport_orders WHERE seller_id = ? AND status IN ('assigned','pickup_scheduled','picked_up','in_transit','delivered')", userId),
    completed: s("SELECT COUNT(*) c FROM transport_orders WHERE seller_id = ? AND status = 'completed'", userId),
    cancelled: s("SELECT COUNT(*) c FROM transport_orders WHERE seller_id = ? AND status = 'cancelled'", userId),
  };
}

export function transporterStats(userId: string) {
  const s = (sql: string, ...a: any[]) => get<{ c: number }>(sql, ...a)?.c ?? 0;
  return {
    activeBids: s("SELECT COUNT(*) c FROM bids WHERE transporter_id = ? AND status = 'active'", userId),
    acceptedBids: s("SELECT COUNT(*) c FROM bids WHERE transporter_id = ? AND status = 'accepted'", userId),
    assigned: s("SELECT COUNT(*) c FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id WHERE a.transporter_id = ? AND o.status IN ('assigned','pickup_scheduled')", userId),
    running: s("SELECT COUNT(*) c FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id WHERE a.transporter_id = ? AND o.status IN ('picked_up','in_transit','delivered')", userId),
    completed: s("SELECT COUNT(*) c FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id WHERE a.transporter_id = ? AND o.status = 'completed'", userId),
    notSelected: s("SELECT COUNT(*) c FROM bids WHERE transporter_id = ? AND status = 'not_selected'", userId),
    vehicles: s("SELECT COUNT(*) c FROM vehicles WHERE transporter_id = ? AND status = 'approved'", userId),
    earnings: get<{ v: number }>(
      `SELECT COALESCE(SUM(a.agreed_price),0) v FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id
       WHERE a.transporter_id = ? AND o.status = 'completed'`, userId)?.v ?? 0,
    pendingEarnings: get<{ v: number }>(
      `SELECT COALESCE(SUM(a.agreed_price),0) v FROM order_assignments a JOIN transport_orders o ON o.id=a.order_id
       WHERE a.transporter_id = ? AND o.status IN ('assigned','pickup_scheduled','picked_up','in_transit','delivered')`, userId)?.v ?? 0,
  };
}

export function availableCount(userId: string) {
  return get<{ c: number }>(
    `SELECT COUNT(*) c FROM transport_orders o
     WHERE o.status = 'open_for_bidding' AND o.seller_id <> ? AND o.bidding_deadline >= ?
       AND EXISTS (SELECT 1 FROM vehicles v WHERE v.transporter_id = ? AND v.status='approved' AND v.availability='available'
         AND v.vehicle_type_id = o.vehicle_type_id AND v.capacity_tons >= o.min_capacity_tons
         AND (o.covered_required = 0 OR v.covered = 1) AND (o.refrigerated_required = 0 OR v.refrigerated = 1))`,
    userId, new Date().toISOString(), userId)?.c ?? 0;
}

export function adminStats() {
  const s = (sql: string, ...a: any[]) => get<{ c: number }>(sql, ...a)?.c ?? 0;
  return {
    users: s("SELECT COUNT(*) c FROM users WHERE role <> 'admin'"),
    sellers: s("SELECT COUNT(*) c FROM users WHERE role = 'seller'"),
    transporters: s("SELECT COUNT(*) c FROM users WHERE role = 'transporter'"),
    pending: s("SELECT COUNT(*) c FROM users WHERE status IN ('pending_verification','under_review')"),
    openOrders: s("SELECT COUNT(*) c FROM transport_orders WHERE status = 'open_for_bidding'"),
    activeBids: s("SELECT COUNT(*) c FROM bids WHERE status = 'active'"),
    assigned: s("SELECT COUNT(*) c FROM transport_orders WHERE status IN ('assigned','pickup_scheduled','picked_up','in_transit','delivered')"),
    completed: s("SELECT COUNT(*) c FROM transport_orders WHERE status = 'completed'"),
    cancelled: s("SELECT COUNT(*) c FROM transport_orders WHERE status = 'cancelled'"),
    activeSubs: s("SELECT COUNT(*) c FROM subscriptions WHERE status = 'active' AND expiry_date > ?", new Date().toISOString()),
    revenue: get<{ v: number }>(
      "SELECT COALESCE(SUM(amount),0) v FROM subscription_transactions WHERE status='success' AND paid_at >= ?",
      new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString())?.v ?? 0,
    revenueTotal: get<{ v: number }>("SELECT COALESCE(SUM(amount),0) v FROM subscription_transactions WHERE status='success'")?.v ?? 0,
    disputesOpen: s("SELECT COUNT(*) c FROM disputes WHERE status IN ('open','under_review')"),
    docsPending: s("SELECT COUNT(*) c FROM verification_documents WHERE status = 'pending'"),
    vehiclesPending: s("SELECT COUNT(*) c FROM vehicles WHERE status = 'pending'"),
    reviewsPendingReport: s("SELECT COUNT(*) c FROM reviews WHERE status = 'hidden'"),
  };
}

export function monthlySeries() {
  const months: { label: string; users: number; orders: number; completed: number; cancelled: number; revenue: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(1);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCMonth(d.getUTCMonth() - i);
    const end = new Date(d);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const startIso = d.toISOString();
    const endIso = end.toISOString();
    months.push({
      label: d.toLocaleDateString("en-GB", { month: "short" }),
      users: get<{ c: number }>("SELECT COUNT(*) c FROM users WHERE created_at >= ? AND created_at < ?", startIso, endIso)?.c ?? 0,
      orders: get<{ c: number }>("SELECT COUNT(*) c FROM transport_orders WHERE created_at >= ? AND created_at < ?", startIso, endIso)?.c ?? 0,
      completed: get<{ c: number }>("SELECT COUNT(*) c FROM transport_orders WHERE status='completed' AND updated_at >= ? AND updated_at < ?", startIso, endIso)?.c ?? 0,
      cancelled: get<{ c: number }>("SELECT COUNT(*) c FROM transport_orders WHERE status='cancelled' AND updated_at >= ? AND updated_at < ?", startIso, endIso)?.c ?? 0,
      revenue: get<{ v: number }>(
        "SELECT COALESCE(SUM(amount),0) v FROM subscription_transactions WHERE status='success' AND paid_at >= ? AND paid_at < ?",
        startIso, endIso)?.v ?? 0,
    });
  }
  return months;
}
