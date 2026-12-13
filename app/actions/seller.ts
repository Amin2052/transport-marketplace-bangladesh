"use server";

import { redirect } from "next/navigation";
import { requireApiRole, rateLimit, clientKey, getCurrentUser } from "@/lib/auth";
import { get, all, run, tx, newId, nextSequence } from "@/lib/db";
import { saveUpload } from "@/lib/files";
import { notify } from "@/lib/notify";
import { publishOrder, changeOrderStatus, canEditOrder, recordStatus, orderSummary } from "@/lib/orders";
import { back } from "@/lib/nav";
import type { FormState } from "@/lib/nav";
import { newId as id } from "@/lib/db";

function s(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
function n(fd: FormData, k: string) {
  const v = Number(s(fd, k));
  return Number.isFinite(v) ? v : 0;
}

const REQUIRED = [
  "product_name", "category_id", "weight", "weight_unit", "product_condition", "packaging_type",
  "pickup_division", "pickup_district", "pickup_address", "pickup_contact_name", "pickup_contact_phone",
  "pickup_date", "destination_division", "destination_district", "destination_address",
  "receiver_name", "receiver_phone", "vehicle_type_id", "bidding_deadline",
];

function validateOrder(fd: FormData): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const f of REQUIRED) if (!s(fd, f)) errs[f] = "required";
  if (n(fd, "weight") <= 0) errs.weight = "invalid";
  if (!["kg", "ton"].includes(s(fd, "weight_unit"))) errs.weight_unit = "invalid";
  if (!["dry", "wet"].includes(s(fd, "product_condition"))) errs.product_condition = "invalid";
  if (s(fd, "bidding_deadline") && new Date(s(fd, "bidding_deadline")).getTime() < Date.now())
    errs.bidding_deadline = "Must be in the future";
  if (s(fd, "pickup_date") && new Date(s(fd, "pickup_date")).getTime() < new Date(new Date().toDateString()).getTime() - 864e5)
    errs.pickup_date = "Must not be in the past";
  const budget = s(fd, "expected_budget");
  if (budget && Number(budget) <= 0) errs.expected_budget = "invalid";
  if (!get("SELECT 1 FROM product_categories WHERE id = ? AND active = 1", s(fd, "category_id"))) errs.category_id = "invalid";
  if (!get("SELECT 1 FROM vehicle_types WHERE id = ? AND active = 1", s(fd, "vehicle_type_id"))) errs.vehicle_type_id = "invalid";
  return errs;
}

function orderValues(fd: FormData) {
  return {
    product_name: s(fd, "product_name"),
    category_id: s(fd, "category_id"),
    product_description: s(fd, "product_description") || null,
    weight: n(fd, "weight"),
    weight_unit: s(fd, "weight_unit"),
    product_condition: s(fd, "product_condition"),
    packaging_type: s(fd, "packaging_type"),
    package_count: Math.max(1, Math.trunc(n(fd, "package_count")) || 1),
    special_handling: s(fd, "special_handling") || null,
    pickup_division: s(fd, "pickup_division"),
    pickup_district: s(fd, "pickup_district"),
    pickup_upazila: s(fd, "pickup_upazila") || null,
    pickup_area: s(fd, "pickup_area") || null,
    pickup_address: s(fd, "pickup_address"),
    pickup_contact_name: s(fd, "pickup_contact_name"),
    pickup_contact_phone: s(fd, "pickup_contact_phone"),
    pickup_date: s(fd, "pickup_date"),
    pickup_time: s(fd, "pickup_time") || null,
    destination_division: s(fd, "destination_division"),
    destination_district: s(fd, "destination_district"),
    destination_upazila: s(fd, "destination_upazila") || null,
    destination_area: s(fd, "destination_area") || null,
    destination_address: s(fd, "destination_address"),
    receiver_name: s(fd, "receiver_name"),
    receiver_phone: s(fd, "receiver_phone"),
    delivery_deadline: s(fd, "delivery_deadline") || null,
    vehicle_type_id: s(fd, "vehicle_type_id"),
    min_capacity_tons: n(fd, "min_capacity_tons"),
    vehicles_required: Math.max(1, Math.trunc(n(fd, "vehicles_required")) || 1),
    covered_required: s(fd, "covered_required") ? 1 : 0,
    refrigerated_required: s(fd, "refrigerated_required") ? 1 : 0,
    other_requirements: s(fd, "other_requirements") || null,
    expected_budget: s(fd, "expected_budget") ? n(fd, "expected_budget") : null,
    bidding_deadline: new Date(s(fd, "bidding_deadline")).toISOString(),
    expiry_date: s(fd, "expiry_date") ? new Date(s(fd, "expiry_date")).toISOString() : null,
  };
}

export async function createOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("seller");
  const errs = validateOrder(fd);
  if (Object.keys(errs).length) return { error: "invalid", fieldErrors: errs };
  const limit = rateLimit(await clientKey("order-create", user.id), 30, 3600);
  if (!limit.ok) return { error: "rate_limited" };

  const vals = orderValues(fd);
  const orderId = newId();
  const saveDraft = s(fd, "intent") === "draft";
  try {
    tx((db) => {
      db.prepare(
        `INSERT INTO transport_orders (id,order_number,seller_id,status,${Object.keys(vals).join(",")})
         VALUES (?,?,?,'draft',${Object.keys(vals).map(() => "?").join(",")})`,
      ).run(orderId, `DRAFT-${orderId.slice(0, 8)}`, user.id, ...Object.values(vals));
      for (const file of fd.getAll("images")) {
        if (!(file instanceof File) || file.size === 0) continue;
        // saved after insert (async), placeholder rows added below
      }
      db.prepare("INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)")
        .run(newId(), orderId, null, "draft", user.id, "Order created");
    });
    for (const file of fd.getAll("images")) {
      const fileId = await saveUpload(file as File, user.id, { kind: "image", visibility: "marketplace" });
      if (fileId) run("INSERT INTO order_images (id,order_id,file_id) VALUES (?,?,?)", newId(), orderId, fileId);
    }
    if (!saveDraft) {
      const published = publishOrder(orderId, user.id);
      if (!published.ok) throw new Error(published.error);
    }
  } catch (e: any) {
    if (["FILE_TOO_LARGE", "FILE_TYPE_NOT_ALLOWED", "FILE_CONTENT_MISMATCH"].includes(e?.message))
      return { error: e.message === "FILE_TOO_LARGE" ? "file_size" : "file_type" };
    console.error("createOrderAction failed:", e);
    return { error: "invalid" };
  }

  if (!saveDraft) {
    const matching = all<{ id: string }>(
      `SELECT DISTINCT v.transporter_id id FROM vehicles v JOIN users u ON u.id = v.transporter_id
       WHERE v.status = 'approved' AND v.availability = 'available' AND u.status = 'approved'
         AND v.vehicle_type_id = ? AND v.capacity_tons >= ? AND (? = 0 OR v.covered = 1) AND (? = 0 OR v.refrigerated = 1)`,
      vals.vehicle_type_id, vals.min_capacity_tons, vals.covered_required, vals.refrigerated_required);
    notify(matching.map((m) => m.id), {
      type: "new_order",
      titleEn: `New order in your area: ${vals.product_name} (${vals.pickup_district} → ${vals.destination_district})`,
      titleBn: `আপনার এলাকায় নতুন অর্ডার: ${vals.product_name} (${vals.pickup_district} → ${vals.destination_district})`,
      link: "/transporter/orders",
    });
  }
  redirect(`/seller/orders/${orderId}?ok=${saveDraft ? "draft_saved" : "order_published"}`);
}

export async function updateOrderAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const check = canEditOrder(orderId, user.id);
  if (!check.ok) return { error: check.reason === "BIDS_EXIST" ? "bid_exists" : "invalid_state" };
  const errs = validateOrder(fd);
  if (Object.keys(errs).length) return { error: "invalid", fieldErrors: errs };
  const vals = orderValues(fd);
  run(
    `UPDATE transport_orders SET ${Object.keys(vals).map((k) => `${k} = ?`).join(",")}, updated_at = ? WHERE id = ? AND seller_id = ?`,
    ...Object.values(vals), new Date().toISOString(), orderId, user.id,
  );
  try {
    for (const file of fd.getAll("images")) {
      const fileId = await saveUpload(file as File, user.id, { kind: "image", visibility: "marketplace" });
      if (fileId) run("INSERT INTO order_images (id,order_id,file_id) VALUES (?,?,?)", newId(), orderId, fileId);
    }
  } catch (e: any) {
    return { error: "file_type" };
  }
  redirect(`/seller/orders/${orderId}?ok=order_updated`);
}

export async function deleteOrderImageAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const imageId = s(fd, "image_id");
  const o = get<any>("SELECT 1 FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (o) run("DELETE FROM order_images WHERE id = ? AND order_id = ?", imageId, orderId);
  redirect(`/seller/orders/${orderId}/edit`);
}

export async function cancelOrderAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const reason = s(fd, "reason");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o || !["draft", "open_for_bidding", "bidding_closed", "assigned", "pickup_scheduled"].includes(o.status)) {
    back(`/seller/orders/${orderId}`, "err", "invalid_state");
  }
  if (!reason) back(`/seller/orders/${orderId}`, "err", "required");
  const res = changeOrderStatus(orderId, o.status, "cancelled", user.id, reason);
  if (!res.ok) back(`/seller/orders/${orderId}`, "err", "invalid_state");
  run("UPDATE transport_orders SET cancel_reason = ? WHERE id = ?", reason, orderId);
  run("UPDATE bids SET status = 'not_selected' WHERE order_id = ? AND status = 'active'", orderId);
  const bidders = all<{ transporter_id: string }>("SELECT DISTINCT transporter_id FROM bids WHERE order_id = ?", orderId);
  notify(bidders.map((b) => b.transporter_id), {
    type: "order_cancelled", titleEn: `Order ${o.order_number} was cancelled by the seller`,
    titleBn: `অর্ডার ${o.order_number} সেলার বাতিল করেছেন`, link: `/transporter/orders/${orderId}`,
  });
  back(`/seller/orders/${orderId}`, "ok", "order_cancelled");
}

export async function acceptBidAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const bidId = s(fd, "bid_id");

  type Result = { ok: boolean; error?: string; bid?: any; order?: any };
  const result = tx((db): Result => {
    const order = db.prepare("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?").get(orderId, user.id) as any;
    if (!order) return { ok: false, error: "not_found" };
    if (!["open_for_bidding", "bidding_closed"].includes(order.status)) return { ok: false, error: "accepted" };
    if (db.prepare("SELECT 1 FROM order_assignments WHERE order_id = ?").get(orderId)) return { ok: false, error: "accepted" };
    if (db.prepare("SELECT 1 FROM disputes WHERE order_id = ? AND status IN ('open','under_review')").get(orderId))
      return { ok: false, error: "invalid_state" };

    const bid = db.prepare("SELECT * FROM bids WHERE id = ? AND order_id = ?").get(bidId, orderId) as any;
    if (!bid) return { ok: false, error: "not_found" };
    if (bid.status !== "active") return { ok: false, error: "invalid_state" };
    if (bid.valid_until && new Date(bid.valid_until).getTime() < Date.now()) return { ok: false, error: "deadline_passed" };
    const transporter = db.prepare("SELECT * FROM users WHERE id = ?").get(bid.transporter_id) as any;
    if (!transporter || transporter.status !== "approved") return { ok: false, error: "not_found" };
    const vehicle = db.prepare("SELECT * FROM vehicles WHERE id = ? AND transporter_id = ? AND status = 'approved'").get(bid.vehicle_id, bid.transporter_id);
    if (!vehicle) return { ok: false, error: "not_eligible" };

    const updated = db.prepare(
      "UPDATE transport_orders SET status = 'assigned', updated_at = ? WHERE id = ? AND status IN ('open_for_bidding','bidding_closed')",
    ).run(new Date().toISOString(), orderId);
    if (Number(updated.changes) !== 1) return { ok: false, error: "conflict" };

    db.prepare(
      "INSERT INTO order_assignments (id,order_id,bid_id,transporter_id,vehicle_id,agreed_price) VALUES (?,?,?,?,?,?)",
    ).run(newId(), orderId, bidId, bid.transporter_id, bid.vehicle_id, bid.offered_price);
    db.prepare("UPDATE bids SET status = 'accepted', updated_at = ? WHERE id = ?").run(new Date().toISOString(), bidId);
    db.prepare("UPDATE bids SET status = 'not_selected', updated_at = ? WHERE order_id = ? AND id <> ? AND status = 'active'")
      .run(new Date().toISOString(), orderId, bidId);
    db.prepare(
      "INSERT INTO order_status_history (id,order_id,from_status,to_status,actor_id,note) VALUES (?,?,?,?,?,?)",
    ).run(newId(), orderId, order.status, "assigned", user.id, `Bid accepted at ৳${bid.offered_price}`);
    return { ok: true, bid, order };
  });

  if (!result.ok) back(`/seller/orders/${orderId}/bids`, "err", result.error ?? "conflict");

  const o = result.order!;
  const b = result.bid!;
  const others = all<{ transporter_id: string }>(
    "SELECT transporter_id FROM bids WHERE order_id = ? AND id <> ? AND status = 'not_selected'", orderId, bidId);
  notify([b.transporter_id], {
    type: "bid_accepted",
    titleEn: `Your bid was accepted for order ${o.order_number}. Arrange pickup on ${String(o.pickup_date).slice(0, 10)}.`,
    titleBn: `অর্ডার ${o.order_number}-এ আপনার বিড গৃহীত হয়েছে। ${String(o.pickup_date).slice(0, 10)} তারিখে পিকআপের ব্যবস্থা করুন।`,
    link: `/transporter/orders/${orderId}`,
  });
  notify(others.map((x) => x.transporter_id), {
    type: "bid_not_selected",
    titleEn: `Order ${o.order_number} was assigned to another transporter`,
    titleBn: `অর্ডার ${o.order_number} অন্য ট্রান্সপোর্টারকে দেওয়া হয়েছে`,
    link: `/transporter/bids/rejected`,
  });
  back(`/seller/orders/${orderId}/bids`, "ok", "bid_accepted");
}

export async function rejectBidAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const bidId = s(fd, "bid_id");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o) back("/seller/bids", "err", "not_found");
  const bid = get<any>("SELECT * FROM bids WHERE id = ? AND order_id = ? AND status = 'active'", bidId, orderId);
  if (!bid) back(`/seller/orders/${orderId}/bids`, "err", "invalid_state");
  run("UPDATE bids SET status = 'rejected', updated_at = ? WHERE id = ?", new Date().toISOString(), bidId);
  notify([bid.transporter_id], {
    type: "bid_rejected",
    titleEn: `Your bid for order ${o.order_number} was declined by the seller`,
    titleBn: `অর্ডার ${o.order_number}-এ আপনার বিড সেলার প্রত্যাখ্যান করেছেন`,
    link: `/transporter/bids`,
  });
  back(`/seller/orders/${orderId}/bids`, "ok", "bid_rejected");
}

export async function confirmDeliveryAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o) back("/seller/orders", "err", "not_found");
  const res = changeOrderStatus(orderId, "delivered", "completed", user.id, "Delivery confirmed by seller");
  if (!res.ok) back(`/seller/orders/${orderId}`, "err", "invalid_state");
  const a = get<any>("SELECT transporter_id FROM order_assignments WHERE order_id = ?", orderId);
  if (a) notify([a.transporter_id], {
    type: "order_completed", titleEn: `Order ${o.order_number} is completed. The seller confirmed delivery.`,
    titleBn: `অর্ডার ${o.order_number} সম্পন্ন। সেলার ডেলিভারি নিশ্চিত করেছেন।`, link: `/transporter/orders/${orderId}`,
  });
  back(`/seller/orders/${orderId}`, "ok", "order_completed");
}

export async function reportIssueAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o) back(`/seller/orders/${orderId}`, "err", "not_found");
  const res = changeOrderStatus(orderId, ["assigned", "pickup_scheduled", "picked_up", "in_transit", "delivered"], "disputed", user.id, s(fd, "note") || "Issue reported");
  if (!res.ok) back(`/seller/orders/${orderId}`, "err", "invalid_state");
  const disputeId = newId();
  run(
    "INSERT INTO disputes (id,order_id,raised_by,reason,description) VALUES (?,?,?,?,?)",
    disputeId, orderId, user.id, s(fd, "reason") || "Delivery issue", s(fd, "note") || "Issue reported by seller",
  );
  const ev = await saveUpload(fd.get("evidence") as File, user.id, { kind: "document" });
  if (ev) run("INSERT INTO dispute_evidence (id,dispute_id,file_id,added_by) VALUES (?,?,?,?)", newId(), disputeId, ev, user.id);
  const a = get<any>("SELECT transporter_id FROM order_assignments WHERE order_id = ?", orderId);
  if (a) notify([a.transporter_id], {
    type: "dispute_opened", titleEn: `A dispute was opened on order ${o.order_number}`,
    titleBn: `অর্ডার ${o.order_number}-এ একটি বিরোধ হয়েছে`, link: `/transporter/orders/${orderId}`,
  });
  all<{ id: string }>("SELECT id FROM users WHERE role = 'admin'").forEach((adm) => notify([adm.id], {
    type: "dispute_opened", titleEn: `New dispute on order ${o.order_number}`,
    titleBn: `অর্ডার ${o.order_number}-এ নতুন বিরোধ`, link: `/admin/disputes`,
  }));
  back(`/seller/orders/${orderId}`, "ok", "dispute_opened");
}

export async function reviewAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const rating = Number(s(fd, "rating"));
  if (!(rating >= 1 && rating <= 5)) return { error: "invalid" };
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o || o.status !== "completed") return { error: "invalid_state" };
  const a = get<any>("SELECT transporter_id FROM order_assignments WHERE order_id = ?", orderId);
  if (!a) return { error: "invalid_state" };
  try {
    run(
      "INSERT INTO reviews (id,order_id,seller_id,transporter_id,rating,comment) VALUES (?,?,?,?,?,?)",
      newId(), orderId, user.id, a.transporter_id, Math.trunc(rating), s(fd, "comment") || null,
    );
  } catch {
    return { error: "duplicate" };
  }
  notify([a.transporter_id], {
    type: "review_received", titleEn: `You received a ${rating}-star review for order ${o.order_number}`,
    titleBn: `অর্ডার ${o.order_number}-এর জন্য আপনি ${rating} স্টার রিভিউ পেয়েছেন`, link: `/transporter/profile`,
  });
  back(`/seller/orders/${orderId}`, "ok", "review_saved");
}

export async function promoteDraftAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o || o.status !== "draft") back(`/seller/orders/${orderId}`, "err", "invalid_state");
  const res = publishOrder(orderId, user.id);
  if (!res.ok) back(`/seller/orders/${orderId}`, "err", "invalid_state");
  back(`/seller/orders/${orderId}`, "ok", "order_published");
}

export async function reopenBiddingAction(fd: FormData) {
  const user = await requireApiRole("seller");
  const orderId = s(fd, "order_id");
  const o = get<any>("SELECT * FROM transport_orders WHERE id = ? AND seller_id = ?", orderId, user.id);
  if (!o) back("/seller/orders", "err", "not_found");
  const deadline = new Date(s(fd, "bidding_deadline"));
  if (!s(fd, "bidding_deadline") || deadline.getTime() < Date.now()) back(`/seller/orders/${orderId}`, "err", "invalid");
  const res = changeOrderStatus(orderId, "bidding_closed", "open_for_bidding", user.id, "Bidding reopened");
  if (!res.ok) back(`/seller/orders/${orderId}`, "err", "invalid_state");
  run("UPDATE transport_orders SET bidding_deadline = ? WHERE id = ?", deadline.toISOString(), orderId);
  run("UPDATE bids SET status = 'active' WHERE order_id = ? AND status = 'expired'", orderId);
  const bidders = all<{ transporter_id: string }>("SELECT DISTINCT transporter_id FROM bids WHERE order_id = ?", orderId);
  notify(bidders.map((b) => b.transporter_id), {
    type: "bidding_reopened", titleEn: `Bidding reopened for order ${o.order_number}`,
    titleBn: `অর্ডার ${o.order_number}-এ বিড আবার খোলা হয়েছে`, link: `/transporter/orders/${orderId}`,
  });
  back(`/seller/orders/${orderId}`, "ok", "bidding_reopened");
}

export async function updateSellerProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireApiRole("seller");
  for (const f of ["full_name", "business_address", "division", "district"])
    if (!s(fd, f)) return { error: "required", fieldErrors: { [f]: "required" } };
  run(
    `UPDATE seller_profiles SET full_name=?, company_name=?, business_address=?, division=?, district=?, upazila=?, nid_number=? WHERE user_id=?`,
    s(fd, "full_name"), s(fd, "company_name") || null, s(fd, "business_address"), s(fd, "division"),
    s(fd, "district"), s(fd, "upazila") || null, s(fd, "nid_number") || null, user.id,
  );
  try {
    const photo = await saveUpload(fd.get("photo") as File, user.id, { kind: "image" });
    if (photo) run("UPDATE seller_profiles SET photo_file_id = ? WHERE user_id = ?", photo, user.id);
  } catch { return { error: "file_type" }; }
  return { message: "saved" };
}

export async function sendMessageAction(fd: FormData) {
  const user = await getCurrentUser();
  if (!user || !["seller", "transporter"].includes(user.role)) redirect("/login");
  const orderId = s(fd, "order_id");
  const body = s(fd, "body");
  const attach = fd.get("file") as File | null;
  if (!body && (!attach || attach.size === 0)) back(s(fd, "next") || "/", "err", "required");

  const order = get<any>("SELECT * FROM transport_orders WHERE id = ?", orderId);
  if (!order) back(s(fd, "next") || "/", "err", "not_found");

  let counterparty: string | null = null;
  if (user.role === "seller") {
    if (order.seller_id !== user.id) back("/seller/messages", "err", "unauthorized");
    counterparty = s(fd, "transporter_id");
    const bid = get("SELECT 1 FROM bids WHERE order_id = ? AND transporter_id = ?", orderId, counterparty);
    const assigned = get("SELECT 1 FROM order_assignments WHERE order_id = ? AND transporter_id = ?", orderId, counterparty);
    if (!bid && !assigned) back(`/seller/messages`, "err", "unauthorized");
  } else {
    const bid = get("SELECT 1 FROM bids WHERE order_id = ? AND transporter_id = ?", orderId, user.id);
    const assigned = get("SELECT 1 FROM order_assignments WHERE order_id = ? AND transporter_id = ?", orderId, user.id);
    if (!bid && !assigned) back("/transporter/messages", "err", "unauthorized");
    counterparty = order.seller_id;
  }
  if (!counterparty) back("/", "err", "invalid");

  let conv = get<any>("SELECT * FROM conversations WHERE order_id = ? AND transporter_id = ?", orderId,
    user.role === "transporter" ? user.id : counterparty);
  if (!conv) {
    const cid = id();
    run("INSERT INTO conversations (id,order_id,seller_id,transporter_id) VALUES (?,?,?,?)",
      cid, orderId, order.seller_id, user.role === "transporter" ? user.id : counterparty);
    conv = { id: cid };
  }
  const fileId = await saveUpload(attach, user.id, { kind: "document" }).catch(() => null);
  run("INSERT INTO messages (id,conversation_id,sender_id,body,file_id) VALUES (?,?,?,?,?)",
    newId(), conv.id, user.id, body || null, fileId);
  notify([counterparty], {
    type: "message",
    titleEn: `New message about order ${order.order_number}`,
    titleBn: `অর্ডার ${order.order_number} সম্পর্কে নতুন বার্তা`,
    link: user.role === "seller" ? "/transporter/messages" : "/seller/messages",
  });
  back(s(fd, "next") || (user.role === "seller" ? "/seller/messages" : "/transporter/messages"), "ok", "message_sent");
}

export async function markConversationReadAction(fd: FormData) {
  const user = await requireUserSafe();
  const convId = s(fd, "conversation_id");
  const conv = get<any>("SELECT * FROM conversations WHERE id = ?", convId);
  if (!conv || (conv.seller_id !== user.id && conv.transporter_id !== user.id)) return;
  run("UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id <> ? AND read_at IS NULL",
    new Date().toISOString(), convId, user.id);
}

async function requireUserSafe() {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}
