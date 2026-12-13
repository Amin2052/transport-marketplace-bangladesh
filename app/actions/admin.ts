"use server";

import { redirect } from "next/navigation";
import { requireApiRole, hashPassword } from "@/lib/auth";
import { get, all, run, newId, addLog, setSetting, tx } from "@/lib/db";
import { notify, notifyAdmins } from "@/lib/notify";
import { changeOrderStatus } from "@/lib/orders";
import { back } from "@/lib/nav";
import type { FormState } from "@/lib/nav";
import { subscribe, getPlan } from "@/lib/subscriptions";

function s(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
function n(fd: FormData, k: string) {
  const v = Number(s(fd, k));
  return Number.isFinite(v) ? v : 0;
}
function go(path: string, key: "ok" | "err", value: string): never {
  back(path, key, value);
}

/* ---------------- users & verification ---------------- */

export async function reviewAccountAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const userId = s(fd, "user_id");
  const decision = s(fd, "decision");
  const reason = s(fd, "reason");
  const user = get<any>("SELECT * FROM users WHERE id = ?", userId);
  if (!user) go("/admin/users", "err", "not_found");
  if (!["approved", "rejected", "suspended", "under_review", "deactivated"].includes(decision)) go(`/admin/users/${userId}`, "err", "invalid");
  if (decision === "rejected" && !reason) go(`/admin/users/${userId}`, "err", "required");
  if (["rejected", "suspended", "deactivated"].includes(decision) && user.role === "admin") go(`/admin/users/${userId}`, "err", "unauthorized");

  tx((db) => {
    db.prepare("UPDATE users SET status = ?, rejection_reason = ?, updated_at = ? WHERE id = ?")
      .run(decision, decision === "rejected" ? reason : user.rejection_reason, new Date().toISOString(), userId);
    if (decision === "approved") {
      db.prepare("UPDATE verification_documents SET status='approved', reviewed_by=?, reviewed_at=? WHERE owner_id=? AND status='pending'")
        .run(admin.id, new Date().toISOString(), userId);
      db.prepare("UPDATE vehicles SET status='approved' WHERE transporter_id=? AND status='pending'").run(userId);
      if (user.role === "transporter")
        db.prepare("UPDATE transporter_profiles SET approved_at = ? WHERE user_id = ?").run(new Date().toISOString(), userId);
    }
  });

  addLog(admin.id, `account_${decision}`, "user", userId, reason || null, { previous: user.status });
  notify([userId], {
    type: `account_${decision}`,
    titleEn: decision === "approved"
      ? "Your account is approved. You can now use the marketplace."
      : `Your account status changed to ${decision.replaceAll("_", " ")}.${reason ? " Reason: " + reason : ""}`,
    titleBn: decision === "approved"
      ? "আপনার অ্যাকাউন্ট অনুমোদিত হয়েছে। এখন আপনি মার্কেটপ্লেস ব্যবহার করতে পারবেন।"
      : `আপনার অ্যাকাউন্টের অবস্থা ${decision} হয়েছে।${reason ? " কারণ: " + reason : ""}`,
    link: "/account-pending",
  });
  go(`/admin/users/${userId}`, "ok", `account_${decision}`);
}

export async function reviewDocumentAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const docId = s(fd, "document_id");
  const decision = s(fd, "decision") === "approved" ? "approved" : "rejected";
  const note = s(fd, "note");
  const doc = get<any>("SELECT * FROM verification_documents WHERE id = ?", docId);
  if (!doc) go("/admin/verifications", "err", "not_found");
  if (decision === "rejected" && !note) go(`/admin/users/${doc.owner_id}`, "err", "required");
  run("UPDATE verification_documents SET status=?, review_note=?, reviewed_by=?, reviewed_at=? WHERE id=?",
    decision, note || null, admin.id, new Date().toISOString(), docId);
  addLog(admin.id, `document_${decision}`, "verification_document", docId, note || null);
  notify([doc.owner_id], {
    type: `document_${decision}`,
    titleEn: decision === "approved" ? "One of your documents was approved." : `A document was rejected. ${note}`,
    titleBn: decision === "approved" ? "আপনার একটি কাগজ অনুমোদিত হয়েছে।" : `একটি কাগজ প্রত্যাখ্যাত হয়েছে। ${note}`,
    link: "/account-pending",
  });
  go(`/admin/users/${doc.owner_id}`, "ok", `document_${decision}`);
}

export async function reviewVehicleAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "vehicle_id");
  const decision = s(fd, "decision") === "approved" ? "approved" : "rejected";
  const note = s(fd, "note");
  const v = get<any>("SELECT * FROM vehicles WHERE id = ?", id);
  if (!v) go("/admin/vehicles", "err", "not_found");
  run("UPDATE vehicles SET status=?, review_note=? WHERE id=?", decision, note || null, id);
  addLog(admin.id, `vehicle_${decision}`, "vehicle", id, note || null);
  notify([v.transporter_id], {
    type: `vehicle_${decision}`,
    titleEn: decision === "approved" ? `Vehicle ${v.registration_number} is approved.` : `Vehicle ${v.registration_number} was rejected. ${note}`,
    titleBn: decision === "approved" ? `গাড়ি ${v.registration_number} অনুমোদিত হয়েছে।` : `গাড়ি ${v.registration_number} প্রত্যাখ্যাত হয়েছে। ${note}`,
    link: "/transporter/vehicles",
  });
  go("/admin/vehicles", "ok", `vehicle_${decision}`);
}

/* ---------------- plans & memberships ---------------- */

export async function savePlanAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireApiRole("admin");
  const id = s(fd, "plan_id");
  const nameEn = s(fd, "name_en"), nameBn = s(fd, "name_bn");
  if (!nameEn || !nameBn) return { error: "required" };
  const price = n(fd, "price_bdt");
  if (price < 0) return { error: "invalid" };
  const bidLimitRaw = s(fd, "bid_limit");
  const bidLimit = bidLimitRaw === "" ? null : Math.max(1, Math.trunc(n(fd, "bid_limit")));
  const values = [
    nameEn, nameBn, price, Math.max(1, Math.trunc(n(fd, "duration_days"))), bidLimit,
    s(fd, "features_en") || null, s(fd, "features_bn") || null,
    s(fd, "yearly_price_bdt") ? n(fd, "yearly_price_bdt") : null,
    s(fd, "featured_profile") ? 1 : 0, s(fd, "active") ? 1 : 0,
  ];
  if (id) {
    run(`UPDATE subscription_plans SET name_en=?,name_bn=?,price_bdt=?,duration_days=?,bid_limit=?,
      features_en=?,features_bn=?,yearly_price_bdt=?,featured_profile=?,active=? WHERE id=?`, ...values, id);
    addLog(admin.id, "plan_updated", "plan", id, null, { nameEn, price });
  } else {
    const code = s(fd, "code").toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!code) return { error: "required", fieldErrors: { code: "required" } };
    if (get("SELECT 1 FROM subscription_plans WHERE code = ?", code)) return { error: "duplicate" };
    const newPlanId = newId();
    run(`INSERT INTO subscription_plans (id,code,name_en,name_bn,price_bdt,duration_days,bid_limit,features_en,features_bn,yearly_price_bdt,featured_profile,active)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, newPlanId, code, ...values);
    addLog(admin.id, "plan_created", "plan", newPlanId, null, { nameEn, price });
  }
  return { message: "saved" };
}

export async function grantMembershipAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const transporterId = s(fd, "transporter_id");
  const planId = s(fd, "plan_id");
  const reason = s(fd, "reason");
  if (!reason) go(`/admin/users/${transporterId}`, "err", "required");
  const plan = getPlan(planId);
  if (!plan) go(`/admin/users/${transporterId}`, "err", "not_found");
  const txnId = newId();
  tx((db) => {
    db.prepare(`INSERT INTO subscription_transactions (id,txn_ref,transporter_id,plan_id,amount,gateway,status,paid_at,gateway_ref)
      VALUES (?,?,?,?,?, 'manual', 'success', ?, ?)`)
      .run(txnId, `MANUAL-${Date.now().toString(36)}`, transporterId, planId, plan.price_bdt, new Date().toISOString(), admin.id);
    subscribe(transporterId, planId, txnId);
  });
  addLog(admin.id, "membership_granted", "user", transporterId, reason, { planId });
  notify([transporterId], {
    type: "membership_granted", titleEn: `An admin granted you the ${plan.name_en} plan.`,
    titleBn: `অ্যাডমিন আপনাকে ${plan.name_bn} প্ল্যান দিয়েছেন।`, link: "/transporter/membership",
  });
  go(`/admin/users/${transporterId}`, "ok", "membership_granted");
}

export async function cancelMembershipAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const transporterId = s(fd, "transporter_id");
  const reason = s(fd, "reason") || "Cancelled by admin";
  const sub = get<any>("SELECT * FROM subscriptions WHERE transporter_id = ? AND status = 'active'", transporterId);
  if (sub) run("UPDATE subscriptions SET status = 'cancelled', expiry_date = ? WHERE id = ?", new Date().toISOString(), sub.id);
  addLog(admin.id, "membership_cancelled", "user", transporterId, reason);
  notify([transporterId], {
    type: "membership_cancelled", titleEn: "Your paid membership was cancelled by an admin.",
    titleBn: "আপনার পেইড মেম্বারশিপ অ্যাডমিন বাতিল করেছেন।", link: "/transporter/membership",
  });
  go(`/admin/users/${transporterId}`, "ok", "membership_cancelled");
}

/* ---------------- orders ---------------- */

export async function adminCancelOrderAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const orderId = s(fd, "order_id");
  const reason = s(fd, "reason");
  if (!reason) go(`/admin/orders/${orderId}`, "err", "required");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ?", orderId);
  if (!o) go("/admin/orders", "err", "not_found");
  const res = changeOrderStatus(orderId, o.status, "cancelled", admin.id, reason);
  if (!res.ok) go(`/admin/orders/${orderId}`, "err", "invalid_state");
  run("UPDATE transport_orders SET cancel_reason = ? WHERE id = ?", reason, orderId);
  run("UPDATE bids SET status='not_selected' WHERE order_id=? AND status='active'", orderId);
  addLog(admin.id, "order_cancelled", "order", orderId, reason);
  const a = get<any>("SELECT transporter_id FROM order_assignments WHERE order_id = ?", orderId);
  const users = [o.seller_id, ...(a ? [a.transporter_id] : [])];
  notify(users, {
    type: "order_cancelled", titleEn: `Order ${o.order_number} was cancelled by an admin. Reason: ${reason}`,
    titleBn: `অ্যাডমিন অর্ডার ${o.order_number} বাতিল করেছেন। কারণ: ${reason}`, link: `/admin/orders/${orderId}`,
  });
  go(`/admin/orders/${orderId}`, "ok", "order_cancelled");
}

export async function reassignOrderAction(fd: FormData) {
  // Deliberately not automatic: an admin who replaces a selected transporter must give a reason that is audited.
  const admin = await requireApiRole("admin");
  const orderId = s(fd, "order_id");
  const reason = s(fd, "reason");
  if (!reason) go(`/admin/orders/${orderId}`, "err", "required");
  addLog(admin.id, "reassign_attempted", "order", orderId, reason);
  go(`/admin/orders/${orderId}`, "err", "invalid_state");
}

/* ---------------- disputes ---------------- */

export async function resolveDisputeAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const disputeId = s(fd, "dispute_id");
  const decision = s(fd, "decision");
  const note = s(fd, "note");
  if (!note) go("/admin/disputes", "err", "required");
  const d = get<any>("SELECT * FROM disputes WHERE id = ?", disputeId);
  if (!d) go("/admin/disputes", "err", "not_found");
  if (!["under_review", "resolved", "rejected"].includes(decision)) go("/admin/disputes", "err", "invalid");
  run("UPDATE disputes SET status=?, decision=?, resolved_by=?, resolved_at=?, updated_at=? WHERE id=?",
    decision, note, admin.id, decision.startsWith("resolv") || decision === "rejected" ? new Date().toISOString() : null,
    new Date().toISOString(), disputeId);
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ?", d.order_id);
  if (decision === "resolved" && o?.status === "disputed") {
    changeOrderStatus(d.order_id, "disputed", "completed", admin.id, `Dispute resolved: ${note}`);
  } else if (decision === "rejected" && o?.status === "disputed") {
    changeOrderStatus(d.order_id, "disputed", "assigned", admin.id, `Dispute rejected: ${note}`);
  }
  addLog(admin.id, `dispute_${decision}`, "dispute", disputeId, note);
  const parties = [d.raised_by];
  const a = get<any>("SELECT transporter_id FROM order_assignments WHERE order_id = ?", d.order_id);
  if (a) parties.push(a.transporter_id);
  if (o) parties.push(o.seller_id);
  notify([...new Set(parties)], {
    type: "dispute_updated", titleEn: `Dispute update on order ${o?.order_number}: ${decision.replace("_", " ")}. ${note}`,
    titleBn: `অর্ডার ${o?.order_number}-এ বিরোধের হালনাগাদ: ${decision}. ${note}`, link: `/seller/orders/${d.order_id}`,
  });
  go("/admin/disputes", "ok", `dispute_${decision}`);
}

/* ---------------- catalog ---------------- */

export async function saveCategoryAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "id");
  const nameEn = s(fd, "name_en"), nameBn = s(fd, "name_bn");
  if (!nameEn || !nameBn) go("/admin/catalog", "err", "required");
  if (id) {
    run("UPDATE product_categories SET name_en=?, name_bn=?, sort_order=?, active=? WHERE id=?",
      nameEn, nameBn, Math.trunc(n(fd, "sort_order")), s(fd, "active") ? 1 : 0, id);
    addLog(admin.id, "category_updated", "category", id, null, { nameEn });
  } else {
    const cid = newId();
    run("INSERT INTO product_categories (id,name_en,name_bn,sort_order,active) VALUES (?,?,?,?,1)",
      cid, nameEn, nameBn, Math.trunc(n(fd, "sort_order")));
    addLog(admin.id, "category_created", "category", cid, null, { nameEn });
  }
  go("/admin/catalog", "ok", "saved");
}

export async function saveVehicleTypeAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "id");
  const nameEn = s(fd, "name_en"), nameBn = s(fd, "name_bn");
  if (!nameEn || !nameBn) go("/admin/catalog", "err", "required");
  if (id) {
    run("UPDATE vehicle_types SET name_en=?, name_bn=?, sort_order=?, active=? WHERE id=?",
      nameEn, nameBn, Math.trunc(n(fd, "sort_order")), s(fd, "active") ? 1 : 0, id);
    addLog(admin.id, "vehicle_type_updated", "vehicle_type", id, null, { nameEn });
  } else {
    const vid = newId();
    run("INSERT INTO vehicle_types (id,name_en,name_bn,sort_order,active) VALUES (?,?,?,?,1)",
      vid, nameEn, nameBn, Math.trunc(n(fd, "sort_order")));
    addLog(admin.id, "vehicle_type_created", "vehicle_type", vid, null, { nameEn });
  }
  go("/admin/catalog", "ok", "saved");
}

export async function addLocationAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const division = s(fd, "division"), district = s(fd, "district");
  const upazila = s(fd, "upazila"), upazilaBn = s(fd, "upazila_bn");
  if (!division || !district || !upazila) go("/admin/locations", "err", "required");
  const parent = get<any>("SELECT * FROM locations WHERE division = ? AND district = ? LIMIT 1", division, district);
  const id = newId();
  run("INSERT INTO locations (id,division,division_bn,district,district_bn,upazila,upazila_bn) VALUES (?,?,?,?,?,?,?)",
    id, division, parent?.division_bn ?? division, district, parent?.district_bn ?? district, upazila, upazilaBn || upazila);
  addLog(admin.id, "location_created", "location", id, null, { division, district, upazila });
  go("/admin/locations", "ok", "saved");
}

export async function toggleLocationAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "id");
  const loc = get<any>("SELECT * FROM locations WHERE id = ?", id);
  if (!loc) go("/admin/locations", "err", "not_found");
  run("UPDATE locations SET active = ? WHERE id = ?", loc.active ? 0 : 1, id);
  addLog(admin.id, loc.active ? "location_disabled" : "location_enabled", "location", id, null);
  go("/admin/locations", "ok", "saved");
}

/* ---------------- content, settings, reviews ---------------- */

export async function saveContentAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const slug = s(fd, "slug");
  const page = get<any>("SELECT * FROM content_pages WHERE slug = ?", slug);
  if (!page) go("/admin/content", "err", "not_found");
  run("UPDATE content_pages SET title_en=?, title_bn=?, body_en=?, body_bn=?, updated_at=? WHERE slug=?",
    s(fd, "title_en") || page.title_en, s(fd, "title_bn") || page.title_bn,
    s(fd, "body_en") || page.body_en, s(fd, "body_bn") || page.body_bn, new Date().toISOString(), slug);
  addLog(admin.id, "content_updated", "page", slug, null);
  go("/admin/content", "ok", "saved");
}

export async function saveFaqAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "id");
  const qEn = s(fd, "question_en"), qBn = s(fd, "question_bn"), aEn = s(fd, "answer_en"), aBn = s(fd, "answer_bn");
  if (!qEn || !qBn || !aEn || !aBn) go("/admin/content", "err", "required");
  if (id) {
    run("UPDATE faqs SET question_en=?, question_bn=?, answer_en=?, answer_bn=?, sort_order=?, active=? WHERE id=?",
      qEn, qBn, aEn, aBn, Math.trunc(n(fd, "sort_order")), s(fd, "active") ? 1 : 0, id);
  } else {
    run("INSERT INTO faqs (id,question_en,question_bn,answer_en,answer_bn,sort_order) VALUES (?,?,?,?,?,?)",
      newId(), qEn, qBn, aEn, aBn, Math.trunc(n(fd, "sort_order")));
  }
  addLog(admin.id, id ? "faq_updated" : "faq_created", "faq", id || null, null);
  go("/admin/content", "ok", "saved");
}

export async function deleteFaqAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "id");
  run("DELETE FROM faqs WHERE id = ?", id);
  addLog(admin.id, "faq_deleted", "faq", id, null);
  go("/admin/content", "ok", "saved");
}

export async function saveSettingsAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const allowed = [
    "site_name_en", "site_name_bn", "contact_phone", "contact_email", "contact_address_en",
    "contact_address_bn", "facebook_url", "linkedin_url", "maintenance_mode", "auto_complete_days",
    "withdrawn_bids_count", "min_bid_price", "support_hours",
  ];
  const changed: Record<string, string> = {};
  for (const key of allowed) {
    if (!fd.has(key)) continue;
    const raw = key.endsWith("_mode") || key === "withdrawn_bids_count" ? (s(fd, key) ? "1" : "0") : s(fd, key);
    if (key === "maintenance_mode") {
      // handled explicitly below
    }
    setSetting(key, raw);
    changed[key] = raw;
  }
  if (fd.has("maintenance_mode_value")) setSetting("maintenance_mode", s(fd, "maintenance_mode_value") === "1" ? "1" : "0");
  addLog(admin.id, "settings_updated", "settings", null, null, changed);
  go("/admin/settings", "ok", "saved");
}

export async function moderateReviewAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const id = s(fd, "review_id");
  const action = s(fd, "action") === "hide" ? "hidden" : "visible";
  run("UPDATE reviews SET status = ? WHERE id = ?", action, id);
  addLog(admin.id, `review_${action}`, "review", id, s(fd, "reason") || null);
  go("/admin/reviews", "ok", "saved");
}

export async function createAdminAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireApiRole("admin");
  const email = s(fd, "email").toLowerCase();
  const name = s(fd, "name");
  const password = s(fd, "password");
  const phone = s(fd, "phone");
  if (!email || !password || !name || !phone) return { error: "required" };
  if (password.length < 8) return { error: "invalid", fieldErrors: { password: "Use at least 8 characters" } };
  if (get("SELECT 1 FROM users WHERE email = ?", email)) return { error: "email_taken" };
  if (get("SELECT 1 FROM users WHERE phone = ?", phone)) return { error: "phone_taken" };
  const id = newId();
  run(`INSERT INTO users (id,email,phone,password_hash,role,status,phone_verified,email_verified,locale)
       VALUES (?,?,?,?, 'admin','approved',1,1,'en')`, id, email, phone, hashPassword(password));
  addLog(admin.id, "admin_created", "user", id, null, { email });
  notify([id], { type: "admin_created", titleEn: "Your admin account was created.", titleBn: "আপনার অ্যাডমিন অ্যাকাউন্ট তৈরি হয়েছে।", link: "/admin/dashboard" });
  return { message: "saved" };
}

export async function deactivateAdminAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  const userId = s(fd, "user_id");
  if (userId === admin.id) go("/admin/admins", "err", "unauthorized");
  run("UPDATE users SET status = 'deactivated' WHERE id = ? AND role = 'admin' AND is_primary_admin = 0", userId);
  addLog(admin.id, "admin_deactivated", "user", userId, null);
  go("/admin/admins", "ok", "saved");
}

export async function saveGatewaysAction(fd: FormData) {
  const admin = await requireApiRole("admin");
  // Secrets are never written to the database from this form; only non-secret labels.
  const label = s(fd, "gateway_label");
  setSetting("gateway_label", label || "Sandbox gateway");
  addLog(admin.id, "gateway_settings_updated", "settings", null, null, { label });
  go("/admin/settings", "ok", "saved");
}
