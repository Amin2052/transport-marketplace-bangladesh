"use server";

import { redirect } from "next/navigation";
import { requireApiRole, rateLimit, clientKey, getCurrentUser } from "@/lib/auth";
import { get, all, run, tx, newId, getSetting } from "@/lib/db";
import { saveUpload } from "@/lib/files";
import { notify } from "@/lib/notify";
import { transporterEligibility, eligibleVehicles, changeOrderStatus, canTransition } from "@/lib/orders";
import { bidAllowance, createCheckout } from "@/lib/subscriptions";
import { back } from "@/lib/nav";
import type { FormState } from "@/lib/nav";

function s(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
function n(fd: FormData, k: string) {
  const v = Number(s(fd, k));
  return Number.isFinite(v) ? v : 0;
}

/* ---------------- vehicles ---------------- */

export async function addVehicleAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("transporter");
  for (const f of ["vehicle_type_id", "registration_number"]) if (!s(fd, f)) return { error: "required", fieldErrors: { [f]: "required" } };
  const capacity = n(fd, "capacity_tons");
  if (!(capacity > 0)) return { error: "invalid", fieldErrors: { capacity_tons: "invalid" } };
  if (!get("SELECT 1 FROM vehicle_types WHERE id = ? AND active = 1", s(fd, "vehicle_type_id"))) return { error: "invalid" };
  const reg = s(fd, "registration_number").toUpperCase();
  if (get("SELECT 1 FROM vehicles WHERE registration_number = ?", reg)) return { error: "duplicate" };
  if (!(fd.get("registration_doc") instanceof File) || (fd.get("registration_doc") as File).size === 0)
    return { error: "required", fieldErrors: { registration_doc: "required" } };

  try {
    const docId = await saveUpload(fd.get("registration_doc") as File, user.id, { kind: "document" });
    const vid = newId();
    run(
      `INSERT INTO vehicles (id,transporter_id,vehicle_type_id,registration_number,capacity_tons,quantity,covered,refrigerated,status,registration_doc_id)
       VALUES (?,?,?,?,?,?,?,?,'pending',?)`,
      vid, user.id, s(fd, "vehicle_type_id"), reg, capacity,
      Math.max(1, Math.trunc(n(fd, "quantity")) || 1), s(fd, "covered") ? 1 : 0, s(fd, "refrigerated") ? 1 : 0, docId,
    );
    for (const f of ["image_1", "image_2"]) {
      const img = await saveUpload(fd.get(f) as File, user.id, { kind: "image" });
      if (img) run("INSERT INTO vehicle_images (id,vehicle_id,file_id) VALUES (?,?,?)", newId(), vid, img);
    }
    if (docId) run("INSERT INTO verification_documents (id,owner_id,kind,file_id) VALUES (?,?,?,?)", newId(), user.id, "vehicle_registration", docId);
  } catch (e: any) {
    return { error: e?.message === "FILE_TOO_LARGE" ? "file_size" : "file_type" };
  }
  all<{ id: string }>("SELECT id FROM users WHERE role = 'admin'").forEach((a) => notify([a.id], {
    type: "vehicle_pending", titleEn: `Vehicle awaiting verification: ${reg}`,
    titleBn: `গাড়ি যাচাইয়ের অপেক্ষায়: ${reg}`, link: "/admin/vehicles?status=pending",
  }));
  return { message: "saved" };
}

export async function updateVehicleAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const id = s(fd, "vehicle_id");
  const v = get<any>("SELECT * FROM vehicles WHERE id = ? AND transporter_id = ?", id, user.id);
  if (!v) back("/transporter/vehicles", "err", "not_found");
  const capacity = n(fd, "capacity_tons");
  run(
    "UPDATE vehicles SET capacity_tons=?, quantity=?, covered=?, refrigerated=?, availability=? WHERE id=? AND transporter_id=?",
    capacity > 0 ? capacity : v.capacity_tons, Math.max(1, Math.trunc(n(fd, "quantity")) || v.quantity),
    s(fd, "covered") ? 1 : 0, s(fd, "refrigerated") ? 1 : 0,
    ["available", "busy", "inactive"].includes(s(fd, "availability")) ? s(fd, "availability") : v.availability,
    id, user.id,
  );
  back("/transporter/vehicles", "ok", "vehicle_updated");
}

export async function deleteVehicleAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const id = s(fd, "vehicle_id");
  const used = get("SELECT 1 FROM bids WHERE vehicle_id = ? AND status = 'active'", id);
  if (used) back("/transporter/vehicles", "err", "invalid_state");
  run("DELETE FROM vehicles WHERE id = ? AND transporter_id = ?", id, user.id);
  back("/transporter/vehicles", "ok", "vehicle_deleted");
}

/* ---------------- bidding ---------------- */

async function checkBidRules(orderId: string, transporterId: string) {
  const order = get<any>("SELECT * FROM transport_orders WHERE id = ?", orderId);
  if (!order) return { ok: false as const, error: "not_found" };
  if (order.seller_id === transporterId) return { ok: false as const, error: "not_eligible" };
  if (order.status !== "open_for_bidding") return { ok: false as const, error: "bid_closed" };
  if (new Date(order.bidding_deadline).getTime() < Date.now()) return { ok: false as const, error: "deadline_passed" };
  const elig = transporterEligibility(orderId, transporterId);
  if (!elig.eligible) return { ok: false as const, error: "not_eligible" };
  if (get("SELECT 1 FROM bids WHERE order_id = ? AND transporter_id = ? AND status = 'active'", orderId, transporterId))
    return { ok: false as const, error: "bid_exists" };
  return { ok: true as const, order };
}

function validateBid(fd: FormData): Record<string, string> {
  const errs: Record<string, string> = {};
  const price = n(fd, "offered_price");
  const min = Number(getSetting("min_bid_price", "100"));
  if (!(price >= Math.max(1, min))) errs.offered_price = "invalid";
  const eta = Math.trunc(n(fd, "eta_hours"));
  if (!(eta > 0)) errs.eta_hours = "invalid";
  if (!s(fd, "vehicle_id")) errs.vehicle_id = "required";
  if (s(fd, "valid_until") && new Date(s(fd, "valid_until")).getTime() < Date.now()) errs.valid_until = "invalid";
  return errs;
}

export async function submitBidAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("transporter");
  const orderId = s(fd, "order_id");
  const limit = rateLimit(await clientKey("bid", user.id), 20, 600);
  if (!limit.ok) return { error: "rate_limited" };
  const rules = await checkBidRules(orderId, user.id);
  if (!rules.ok) return { error: rules.error };
  const errs = validateBid(fd);
  if (Object.keys(errs).length) return { error: "invalid", fieldErrors: errs };
  const allowance = bidAllowance(user.id);
  if (!allowance.canBid) return { error: "bid_limit" };

  const vehicle = eligibleVehicles(orderId, user.id).find((v) => v.id === s(fd, "vehicle_id"));
  if (!vehicle) return { error: "not_eligible" };

  try {
    tx((db) => {
      const bidId = newId();
      db.prepare(
        `INSERT INTO bids (id,order_id,transporter_id,vehicle_id,offered_price,eta_hours,additional_message,valid_until)
         VALUES (?,?,?,?,?,?,?,?)`,
      ).run(bidId, orderId, user.id, vehicle.id, n(fd, "offered_price"), Math.trunc(n(fd, "eta_hours")),
        s(fd, "additional_message") || null,
        s(fd, "valid_until") ? new Date(s(fd, "valid_until")).toISOString() : null);
      db.prepare("INSERT INTO bid_history (id,bid_id,action,actor_id,new_price) VALUES (?,?,?,?,?)")
        .run(newId(), bidId, "submitted", user.id, n(fd, "offered_price"));
    });
  } catch {
    return { error: "bid_exists" };
  }

  const o = get<any>("SELECT * FROM transport_orders WHERE id = ?", orderId);
  const name = get<any>("SELECT company_name FROM transporter_profiles WHERE user_id = ?", user.id)?.company_name ?? "A transporter";
  notify([o.seller_id], {
    type: "bid_received",
    titleEn: `New bid from ${name} on order ${o.order_number}`,
    titleBn: `অর্ডার ${o.order_number}-এ ${name} থেকে নতুন বিড`,
    link: `/seller/orders/${orderId}/bids`,
  });
  redirect(`/transporter/orders/${orderId}?ok=bid_submitted`);
}

export async function editBidAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("transporter");
  const bidId = s(fd, "bid_id");
  const bid = get<any>("SELECT * FROM bids WHERE id = ? AND transporter_id = ?", bidId, user.id);
  if (!bid) return { error: "not_found" };
  if (bid.status !== "active") return { error: "invalid_state" };
  const order = get<any>("SELECT * FROM transport_orders WHERE id = ?", bid.order_id);
  if (!order || order.status !== "open_for_bidding" || new Date(order.bidding_deadline).getTime() < Date.now())
    return { error: "bid_closed" };
  const errs = validateBid(fd);
  if (Object.keys(errs).length) return { error: "invalid", fieldErrors: errs };
  const vehicle = eligibleVehicles(bid.order_id, user.id).find((v) => v.id === s(fd, "vehicle_id"));
  if (!vehicle) return { error: "not_eligible" };
  tx((db) => {
    db.prepare(
      `UPDATE bids SET offered_price=?, eta_hours=?, vehicle_id=?, additional_message=?, valid_until=?, revision=revision+1, updated_at=? WHERE id=?`,
    ).run(n(fd, "offered_price"), Math.trunc(n(fd, "eta_hours")), vehicle.id,
      s(fd, "additional_message") || null,
      s(fd, "valid_until") ? new Date(s(fd, "valid_until")).toISOString() : null,
      new Date().toISOString(), bidId);
    db.prepare("INSERT INTO bid_history (id,bid_id,action,actor_id,old_price,new_price) VALUES (?,?,?,?,?,?)")
      .run(newId(), bidId, "edited", user.id, bid.offered_price, n(fd, "offered_price"));
  });
  notify([order.seller_id], {
    type: "bid_updated", titleEn: `A bid was updated on order ${order.order_number}`,
    titleBn: `অর্ডার ${order.order_number}-এ একটি বিড হালনাগাদ হয়েছে`, link: `/seller/orders/${order.id}/bids`,
  });
  redirect(`/transporter/orders/${bid.order_id}?ok=bid_updated`);
}

export async function withdrawBidAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const bidId = s(fd, "bid_id");
  const bid = get<any>("SELECT * FROM bids WHERE id = ? AND transporter_id = ?", bidId, user.id);
  if (!bid) back("/transporter/bids", "err", "not_found");
  if (bid.status !== "active") back(`/transporter/orders/${bid.order_id}`, "err", "invalid_state");
  run("UPDATE bids SET status = 'withdrawn', updated_at = ? WHERE id = ?", new Date().toISOString(), bidId);
  run("INSERT INTO bid_history (id,bid_id,action,actor_id) VALUES (?,?,?,?)", newId(), bidId, "withdrawn", user.id);
  const order = get<any>("SELECT * FROM transport_orders WHERE id = ?", bid.order_id);
  notify([order.seller_id], {
    type: "bid_withdrawn", titleEn: `A bid was withdrawn on order ${order.order_number}`,
    titleBn: `অর্ডার ${order.order_number}-এ একটি বিড প্রত্যাহৃত হয়েছে`, link: `/seller/orders/${bid.order_id}/bids`,
  });
  back(`/transporter/orders/${bid.order_id}`, "ok", "bid_withdrawn");
}

/* ---------------- delivery lifecycle ---------------- */

async function assignedOrder(orderId: string, transporterId: string) {
  const a = get<any>(
    `SELECT a.*, o.status, o.order_number, o.seller_id, o.pickup_date, o.pickup_time
     FROM order_assignments a JOIN transport_orders o ON o.id = a.order_id
     WHERE a.order_id = ? AND a.transporter_id = ?`, orderId, transporterId);
  return a;
}

/**
 * Moves the order and writes the proof photo in one transaction, so a rejected
 * upload or a stale status can never leave the order half updated.
 */
function transitWithProof(
  orderId: string,
  from: string,
  to: "picked_up" | "delivered",
  actorId: string,
  note: string | null,
  proof: { kind: "pickup" | "delivery"; fileId: string; receiverName?: string; receiverPhone?: string; deliveredAt?: string },
) {
  return tx((db) => {
    const row = db.prepare("SELECT status FROM transport_orders WHERE id = ?").get(orderId) as { status: string } | undefined;
    if (!row) return { ok: false as const, error: "NOT_FOUND" };
    if (row.status !== from || !canTransition(row.status, to)) return { ok: false as const, error: "INVALID_STATE" };
    db.prepare("UPDATE transport_orders SET status = ?, updated_at = ? WHERE id = ? AND status = ?")
      .run(to, new Date().toISOString(), orderId, from);
    db.prepare("INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)")
      .run(newId(), orderId, from, to, actorId, note);
    db.prepare(
      `INSERT INTO proofs (id,order_id,kind,file_id,receiver_name,receiver_phone,delivered_at,note,created_by)
       VALUES (?,?,?,?,?,?,?,?,?)`,
    ).run(newId(), orderId, proof.kind, proof.fileId, proof.receiverName ?? null,
      proof.receiverPhone ?? null, proof.deliveredAt ?? null, note, actorId);
    return { ok: true as const };
  });
}

export async function updateDeliveryAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const orderId = s(fd, "order_id");
  const action = s(fd, "action");
  const a = await assignedOrder(orderId, user.id);
  if (!a) back("/transporter/orders/accepted", "err", "not_found");
  const note = s(fd, "note") || null;

  if (action === "schedule_pickup") {
    const res = changeOrderStatus(orderId, "assigned", "pickup_scheduled", user.id, note ?? "Pickup scheduled by transporter");
    if (!res.ok) back(`/transporter/orders/${orderId}`, "err", "invalid_state");
    notify([a.seller_id], {
      type: "pickup_scheduled", titleEn: `Pickup scheduled for order ${a.order_number}`,
      titleBn: `অর্ডার ${a.order_number}-এর পিকআপ নির্ধারিত হয়েছে`, link: `/seller/orders/${orderId}`,
    });
    back(`/transporter/orders/${orderId}`, "ok", "pickup_scheduled");
  }

  if (action === "confirm_pickup") {
    const raw = fd.get("proof");
    if (!(raw instanceof File) || raw.size === 0) back(`/transporter/orders/${orderId}`, "err", "required");
    let fileId: string;
    try {
      const saved = await saveUpload(raw, user.id, { kind: "image" });
      if (!saved) back(`/transporter/orders/${orderId}`, "err", "required");
      fileId = saved;
    } catch {
      back(`/transporter/orders/${orderId}`, "err", "file_type");
    }
    const res = transitWithProof(orderId, "pickup_scheduled", "picked_up", user.id, note, { kind: "pickup", fileId });
    if (!res.ok) back(`/transporter/orders/${orderId}`, "err", "invalid_state");
    notify([a.seller_id], {
      type: "picked_up", titleEn: `Goods picked up for order ${a.order_number}`,
      titleBn: `অর্ডার ${a.order_number}-এর পণ্য পিকআপ হয়েছে`, link: `/seller/orders/${orderId}`,
    });
    back(`/transporter/orders/${orderId}`, "ok", "pickup_confirmed");
  }

  if (action === "start_transport") {
    const res = changeOrderStatus(orderId, "picked_up", "in_transit", user.id, "Transport started");
    if (!res.ok) back(`/transporter/orders/${orderId}`, "err", "invalid_state");
    notify([a.seller_id], {
      type: "in_transit", titleEn: `Order ${a.order_number} is in transit`,
      titleBn: `অর্ডার ${a.order_number} পরিবহনে আছে`, link: `/seller/orders/${orderId}`,
    });
    back(`/transporter/orders/${orderId}`, "ok", "in_transit");
  }

  if (action === "mark_delivered") {
    const receiverName = s(fd, "receiver_name");
    const receiverPhone = s(fd, "receiver_phone");
    if (!receiverName || !receiverPhone) back(`/transporter/orders/${orderId}`, "err", "required");
    const raw = fd.get("proof");
    if (!(raw instanceof File) || raw.size === 0) back(`/transporter/orders/${orderId}`, "err", "required");
    let fileId: string;
    try {
      const saved = await saveUpload(raw, user.id, { kind: "image" });
      if (!saved) back(`/transporter/orders/${orderId}`, "err", "required");
      fileId = saved;
    } catch {
      back(`/transporter/orders/${orderId}`, "err", "file_type");
    }
    const res = transitWithProof(orderId, "in_transit", "delivered", user.id, `Delivered to ${receiverName}`, {
      kind: "delivery", fileId, receiverName, receiverPhone,
      deliveredAt: s(fd, "delivered_at") || new Date().toISOString(),
    });
    if (!res.ok) back(`/transporter/orders/${orderId}`, "err", "invalid_state");
    notify([a.seller_id], {
      type: "delivered", titleEn: `Order ${a.order_number} was marked delivered. Please confirm.`,
      titleBn: `অর্ডার ${a.order_number} ডেলিভারি হয়েছে। অনুগ্রহ করে নিশ্চিত করুন।`, link: `/seller/orders/${orderId}`,
    });
    back(`/transporter/orders/${orderId}`, "ok", "delivered");
  }

  if (action === "failed_delivery") {
    const res = changeOrderStatus(orderId, ["assigned", "pickup_scheduled", "picked_up", "in_transit"], "failed_delivery", user.id, note ?? "Delivery failed");
    if (res.ok) {
      notify([a.seller_id], {
        type: "failed_delivery", titleEn: `Delivery failed for order ${a.order_number}`,
        titleBn: `অর্ডার ${a.order_number}-এর ডেলিভারি ব্যর্থ`, link: `/seller/orders/${orderId}`,
      });
      all<{ id: string }>("SELECT id FROM users WHERE role = 'admin'").forEach((adm) => notify([adm.id], {
        type: "delivery_failed", titleEn: `Delivery failed: order ${a.order_number}`,
        titleBn: `ডেলিভারি ব্যর্থ: অর্ডার ${a.order_number}`, link: `/admin/orders/${orderId}`,
      }));
    }
    back(`/transporter/orders/${orderId}`, res.ok ? "ok" : "err", res.ok ? "failed_reported" : "invalid_state");
  }

  back(`/transporter/orders/${orderId}`, "err", "invalid");
}

export async function raiseTransporterDisputeAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const orderId = s(fd, "order_id");
  const a = await assignedOrder(orderId, user.id);
  if (!a) back("/transporter/orders/accepted", "err", "not_found");
  const reason = s(fd, "reason");
  const description = s(fd, "description");
  if (!reason || !description) back(`/transporter/orders/${orderId}`, "err", "required");
  const res = changeOrderStatus(orderId, a.status, "disputed", user.id, description);
  if (!res.ok) back(`/transporter/orders/${orderId}`, "err", "invalid_state");
  const did = newId();
  run("INSERT INTO disputes (id,order_id,raised_by,reason,description) VALUES (?,?,?,?,?)",
    did, orderId, user.id, reason, description);
  try {
    const ev = await saveUpload(fd.get("evidence") as File, user.id, { kind: "document" });
    if (ev) run("INSERT INTO dispute_evidence (id,dispute_id,file_id,added_by) VALUES (?,?,?,?)", newId(), did, ev, user.id);
  } catch { /* evidence optional */ }
  notify([a.seller_id], {
    type: "dispute_opened", titleEn: `A dispute was opened on order ${a.order_number}`,
    titleBn: `অর্ডার ${a.order_number}-এ বিরোধ হয়েছে`, link: `/seller/orders/${orderId}`,
  });
  all<{ id: string }>("SELECT id FROM users WHERE role = 'admin'").forEach((adm) => notify([adm.id], {
    type: "dispute_opened", titleEn: `New dispute on order ${a.order_number}`,
    titleBn: `অর্ডার ${a.order_number}-এ নতুন বিরোধ`, link: "/admin/disputes",
  }));
  back(`/transporter/orders/${orderId}`, "ok", "dispute_opened");
}

export async function updateTransporterProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("transporter");
  for (const f of ["full_name", "company_name", "business_address", "division", "district"])
    if (!s(fd, f)) return { error: "required", fieldErrors: { [f]: "required" } };
  run(
    `UPDATE transporter_profiles SET full_name=?, company_name=?, business_description=?, business_address=?, division=?, district=?, upazila=?, trade_license_number=?, nid_number=? WHERE user_id=?`,
    s(fd, "full_name"), s(fd, "company_name"), s(fd, "business_description") || null, s(fd, "business_address"),
    s(fd, "division"), s(fd, "district"), s(fd, "upazila") || null,
    s(fd, "trade_license_number") || null, s(fd, "nid_number") || null, user.id,
  );
  try {
    const photo = await saveUpload(fd.get("photo") as File, user.id, { kind: "image" });
    if (photo) run("UPDATE transporter_profiles SET photo_file_id = ? WHERE user_id = ?", photo, user.id);
  } catch {
    return { error: "file_type" };
  }
  return { message: "saved" };
}

export async function uploadVerificationDocumentAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("transporter");
  const kind = s(fd, "kind");
  const allowed = ["trade_license", "nid_front", "nid_back", "vehicle_registration"];
  if (!allowed.includes(kind)) return { error: "invalid" };
  try {
    const fileId = await saveUpload(fd.get("document") as File, user.id, { kind: "document" });
    if (!fileId) return { error: "required" };
    run("INSERT INTO verification_documents (id,owner_id,kind,file_id) VALUES (?,?,?,?)", newId(), user.id, kind, fileId);
  } catch (e: any) {
    if (e?.message === "FILE_TOO_LARGE") return { error: "file_size" };
    if (e?.message === "FILE_TYPE_NOT_ALLOWED" || e?.message === "FILE_CONTENT_MISMATCH") return { error: "file_type" };
    return { error: "invalid" };
  }
  all<{ id: string }>("SELECT id FROM users WHERE role = 'admin'").forEach((a) => notify([a.id], {
    type: "document_uploaded", titleEn: `New document from ${user.email}`,
    titleBn: `${user.email} থেকে নতুন কাগজ`, link: `/admin/users/${user.id}`,
  }));
  run("UPDATE users SET status = 'under_review', updated_at = ? WHERE id = ? AND status IN ('rejected','pending_verification','under_review')",
    new Date().toISOString(), user.id);
  return { message: "saved" };
}

/* ---------------- membership ---------------- */
export async function buyPlanAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const planId = s(fd, "plan_id");
  const cycle = s(fd, "cycle") === "yearly" ? "yearly" : "monthly";
  let redirectUrl: string;
  try {
    redirectUrl = createCheckout(user.id, planId, cycle).redirectUrl;
  } catch {
    back("/transporter/membership", "err", "invalid");
  }
  redirect(redirectUrl);
}
