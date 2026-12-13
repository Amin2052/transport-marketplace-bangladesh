import "server-only";
import crypto from "node:crypto";
import { all, get, run, tx, newId, nextSequence, getSetting } from "./db";

export type Plan = {
  id: string; code: string; name_en: string; name_bn: string; price_bdt: number;
  duration_days: number; bid_limit: number | null; yearly_price_bdt: number | null;
  features_en: string; features_bn: string; featured_profile: number; active: number; sort_order: number;
};

export const FREE_PLAN_CODE = "free";

export function getPlan(id: string) {
  return get<Plan>("SELECT * FROM subscription_plans WHERE id = ?", id);
}
export function getFreePlan() {
  return get<Plan>("SELECT * FROM subscription_plans WHERE code = ?", FREE_PLAN_CODE)!;
}
export function activePlans() {
  return all<Plan>("SELECT * FROM subscription_plans WHERE active = 1 ORDER BY sort_order, price_bdt");
}

/** The effective plan: paid subscription if unexpired, otherwise the free plan. */
export function effectivePlan(transporterId: string): { plan: Plan; sub: any | null; expired: boolean } {
  const sub = get<any>(
    `SELECT s.*, p.code, p.name_en, p.name_bn, p.price_bdt, p.duration_days, p.bid_limit,
            p.features_en, p.features_bn, p.featured_profile
     FROM subscriptions s JOIN subscription_plans p ON p.id = s.plan_id
     WHERE s.transporter_id = ? AND s.status = 'active' ORDER BY s.expiry_date DESC LIMIT 1`, transporterId);
  if (sub && new Date(sub.expiry_date).getTime() > Date.now()) {
    return { plan: sub as Plan, sub, expired: false };
  }
  if (sub) return { plan: getFreePlan(), sub, expired: true };
  return { plan: getFreePlan(), sub: null, expired: false };
}

export function syncExpiredSubscriptions() {
  const now = new Date().toISOString();
  const rows = all<any>("SELECT id, transporter_id FROM subscriptions WHERE status = 'active' AND expiry_date < ?", now);
  for (const r of rows) run("UPDATE subscriptions SET status = 'expired' WHERE id = ?", r.id);
  return rows.length;
}

export function subscribe(transporterId: string, planId: string, transactionId: string) {
  return tx((db) => {
    const plan = db.prepare("SELECT * FROM subscription_plans WHERE id = ? AND active = 1").get(planId) as Plan | undefined;
    if (!plan) return { ok: false as const, error: "PLAN_NOT_FOUND" };
    const now = new Date();
    const existing = db.prepare(
      "SELECT * FROM subscriptions WHERE transporter_id = ? AND status = 'active'").get(transporterId) as any;
    // Renewal extends from the later of now and the current expiry; upgrade replaces the plan.
    const base = existing && new Date(existing.expiry_date) > now ? new Date(existing.expiry_date) : now;
    const expiry = new Date(base.getTime() + plan.duration_days * 864e5);
    if (existing) db.prepare("UPDATE subscriptions SET status = 'cancelled' WHERE id = ?").run(existing.id);
    db.prepare(
      `INSERT INTO subscriptions (id,transporter_id,plan_id,start_date,expiry_date,status,transaction_id)
       VALUES (?,?,?,?,?,'active',?)`,
    ).run(newId(), transporterId, planId, now.toISOString(), expiry.toISOString(), transactionId);
    return { ok: true as const, expiry };
  });
}

/* ---------------- payment gateway ----------------
 * A signed, server-verified sandbox gateway is included so the full payment
 * lifecycle can be tested without live merchant credentials. The adapter
 * interface matches what an SSLCommerz / bKash integration needs, so only
 * `createCheckout` and `verifyCallback` must change for live payments.
 */

export type GatewayInit = { redirectUrl: string; transactionRef: string };

export function gatewayName() {
  return process.env.PAYMENT_GATEWAY || "sandbox";
}

export function gatewayConfigured() {
  return gatewayName() !== "sandbox" || true;
}

export function createCheckout(transporterId: string, planId: string, cycle: "monthly" | "yearly"): GatewayInit {
  const plan = getPlan(planId);
  if (!plan || !plan.active) throw new Error("PLAN_NOT_FOUND");
  const amount = cycle === "yearly" ? Number(plan.yearly_price_bdt ?? plan.price_bdt * 12) : Number(plan.price_bdt);
  if (amount <= 0) throw new Error("PLAN_NOT_PAYABLE");
  const ref = `TXN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  run(
    `INSERT INTO subscription_transactions (id,txn_ref,transporter_id,plan_id,billing_cycle,amount,gateway,status)
     VALUES (?,?,?,?,?,?,?,'pending')`,
    newId(), ref, transporterId, planId, cycle, amount, gatewayName(),
  );
  return { redirectUrl: `/pay/${ref}`, transactionRef: ref };
}

export function callbackSecret() {
  return process.env.GATEWAY_CALLBACK_SECRET || "dev-gateway-secret-change-me";
}

export function signCallback(txnRef: string, status: string, amount: number) {
  return crypto.createHmac("sha256", callbackSecret())
    .update(`${txnRef}|${status}|${Number(amount).toFixed(2)}`)
    .digest("hex");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Idempotent, server-verified settlement. Never trusts a client-side success flag. */
export function settleTransaction(params: {
  txnRef: string; status: "success" | "failed"; amount: number; signature: string; gatewayRef: string;
  failureReason?: string;
}): { ok: boolean; error?: string; subscriptionActivated?: boolean } {
  const expected = signCallback(params.txnRef, params.status, params.amount);
  if (!safeEqual(expected, params.signature ?? "")) return { ok: false, error: "INVALID_SIGNATURE" };

  return tx((db) => {
    const txn = db.prepare("SELECT * FROM subscription_transactions WHERE txn_ref = ?").get(params.txnRef) as any;
    if (!txn) return { ok: false, error: "TXN_NOT_FOUND" };
    if (Math.abs(Number(txn.amount) - Number(params.amount)) > 0.01) return { ok: false, error: "AMOUNT_MISMATCH" };
    if (txn.status === "success") return { ok: true, subscriptionActivated: false }; // replay: no duplicate activation
    if (txn.status === "failed") return { ok: true, subscriptionActivated: false };
    if (params.gatewayRef) {
      const dup = db.prepare("SELECT id FROM subscription_transactions WHERE gateway = ? AND gateway_ref = ? AND id <> ?")
        .get(txn.gateway, params.gatewayRef, txn.id);
      if (dup) return { ok: false, error: "GATEWAY_REF_REUSED" };
    }

    if (params.status === "failed") {
      db.prepare("UPDATE subscription_transactions SET status='failed', failure_reason=?, gateway_ref=? WHERE id=?")
        .run(params.failureReason ?? "Gateway declined", params.gatewayRef, txn.id);
      return { ok: true, subscriptionActivated: false };
    }

    const activated = subscribe(txn.transporter_id, txn.plan_id, txn.id);
    if (!activated.ok) return { ok: false, error: activated.error };
    db.prepare("UPDATE subscription_transactions SET status='success', paid_at=?, gateway_ref=? WHERE id=?")
      .run(new Date().toISOString(), params.gatewayRef, txn.id);
    const inv = `INV-${new Date().getFullYear()}-${String(nextSequence("invoice")).padStart(6, "0")}`;
    db.prepare("INSERT INTO invoices (id,invoice_number,transaction_id,transporter_id,amount,currency) VALUES (?,?,?,?,?,'BDT')")
      .run(newId(), inv, txn.id, txn.transporter_id, txn.amount);
    return { ok: true, subscriptionActivated: true };
  });
}

export function bidAllowance(transporterId: string) {
  const { plan, sub } = effectivePlan(transporterId);
  const used = countBids(transporterId);
  const limit = plan.bid_limit === null || plan.bid_limit === undefined ? null : Number(plan.bid_limit);
  return {
    plan, subscription: sub, used, limit,
    remaining: limit === null ? null : Math.max(0, limit - used),
    canBid: limit === null || used < limit,
  };
}

function countBids(transporterId: string) {
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const withWithdrawn = getSetting("withdrawn_bids_count", "1") === "1";
  const row = get<{ c: number }>(
    `SELECT COUNT(DISTINCT order_id) c FROM bids WHERE transporter_id = ? AND submitted_at >= ?
     ${withWithdrawn ? "" : "AND status <> 'withdrawn'"}`, transporterId, start.toISOString());
  return row?.c ?? 0;
}
