// Part 2: order creation -> bid -> accept -> delivery -> review -> subscription payment.
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

const BASE = process.env.BASE || "http://localhost:3000";
const state = JSON.parse(fs.readFileSync("tmp/e2e-http-1.json", "utf8"));
const { SELLER, TRANSPORTER } = state;
const results = [];
const ok = (n, e = "") => results.push({ ok: true, name: n, extra: e });
const bad = (n, e = "") => results.push({ ok: false, name: n, extra: e });
const log = [];

class Session {
  constructor() { this.cookies = new Map(); }
  hdr() { return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "); }
  store(res) {
    for (const c of res.headers.getSetCookie ? res.headers.getSetCookie() : []) {
      const [p] = c.split(";");
      const i = p.indexOf("=");
      const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim();
      if (v === "" || /max-age=0/i.test(c)) this.cookies.delete(k); else this.cookies.set(k, v);
    }
  }
  async req(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    const jar = this.hdr();
    if (jar) headers.cookie = jar;
    const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
    this.store(res);
    return res;
  }
  async page(path) {
    const r = await this.req(path);
    return { status: r.status, html: await r.text(), location: r.headers.get("location") };
  }
}

const dec = (v) => String(v).replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

function forms(html) {
  const out = [];
  for (const m of html.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)) {
    const inner = m[1];
    const actionId = (inner.match(/\$ACTION_ID_([a-f0-9]+)/) || [])[1];
    const isAction = /name="\$ACTION_REF_/.test(inner);
    if (!actionId && !isAction) continue;
    const fields = {};
    for (const i of inner.matchAll(/<input\b[^>]*>/g)) {
      const t = i[0];
      const name = (t.match(/name="([^"]*)"/) || [])[1];
      if (!name || name.startsWith("$ACTION_ID_")) continue;
      fields[name] = dec((t.match(/value="([^"]*)"/) || [])[1] ?? "");
    }
    for (const s of inner.matchAll(/<select\b[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/g)) {
      if (fields[s[1]] !== undefined) continue;
      fields[s[1]] = dec((s[2].match(/<option\b[^>]*value="([^"]*)"/) || [])[1] ?? "");
    }
    for (const t of inner.matchAll(/<textarea\b[^>]*name="([^"]*)"/g)) if (fields[t[1]] === undefined) fields[t[1]] = "";
    out.push({ actionId, fields, html: m[0] });
  }
  return out;
}

async function submit(session, path, chooser, overrides = {}, files = {}) {
  const { html, status } = await session.page(path);
  const list = forms(html);
  const form = list.find(chooser);
  if (!form) throw new Error(`no form on ${path} (status ${status}); fields=${JSON.stringify(list.map((f) => Object.keys(f.fields))).slice(0, 400)}`);
  const fd = new FormData();
  if (form.actionId) fd.set(`$ACTION_ID_${form.actionId}`, "");
  for (const [k, v] of Object.entries({ ...form.fields, ...overrides })) if (v !== undefined && v !== null) fd.set(k, String(v));
  for (const [k, f] of Object.entries(files)) fd.set(k, new Blob([fs.readFileSync(f.path)], { type: f.type }), f.name);
  const res = await session.req(path, { method: "POST", body: fd });
  const text = await res.text();
  return { status: res.status, location: res.headers.get("location"), text };
}

const has = (...names) => (f) => names.every((n) => f.fields[n] !== undefined);
const opt = (id) => {
  const d = new Date(Date.now() + 3 * 864e5);
  return id === "date" ? d.toISOString().slice(0, 10) : d.toISOString().slice(0, 10) + "T18:00";
};

const seller = new Session();
const transporter = new Session();
let orderId;

try {
  /* login both */
  let r = await submit(seller, "/login", has("email", "password"), { email: SELLER.email, password: SELLER.pw });
  log.push({ sellerLogin: [r.status, r.location] });
  if (!(r.location || "").includes("/seller/dashboard")) bad("seller login", String(r.status));

  r = await submit(transporter, "/login", has("email", "password"), { email: TRANSPORTER.email, password: TRANSPORTER.pw });
  log.push({ transporterLogin: [r.status, r.location] });

  /* create order (publish) */
  const create = await seller.page("/seller/orders/create");
  const cform = forms(create.html).find((f) => f.fields.product_name !== undefined && f.fields.category_id !== undefined);
  if (!cform) throw new Error("order form not found");
  const optsOf = (html, name) => {
    const re = new RegExp(`<select[^>]*name="${name}"[^>]*>([\\s\\S]*?)</select>`);
    const inner = (html.match(re) || [])[1] || "";
    return [...inner.matchAll(/<option value="([a-f0-9-]{20,})"[^>]*>([^<]*)</g)].map((m) => ({ value: m[1], text: m[2] }));
  };
  const categoryId = optsOf(cform.html, "category_id")[0].value;
  const { DatabaseSync: DS } = await import("node:sqlite");
  const tdb = new DS("./data/app.db");
  const tVehicles = tdb.prepare("SELECT v.vehicle_type_id, vt.name_en FROM vehicles v JOIN vehicle_types vt ON vt.id=v.vehicle_type_id JOIN users u ON u.id=v.transporter_id WHERE u.email = ? AND v.status='approved'").all(TRANSPORTER.email);
  const vtId = tVehicles[0].vehicle_type_id;
  const vtName = tVehicles[0].name_en;
  r = await submit(seller, "/seller/orders/create", (f) => f.fields.product_name !== undefined, {
    product_name: "Fresh potatoes", category_id: categoryId, product_description: "50 bags of potatoes",
    weight: "5", weight_unit: "ton", product_condition: "dry", packaging_type: "Bag", package_count: "50",
    pickup_division: "Dhaka", pickup_district: "Dhaka", pickup_upazila: "Savar", pickup_area: "Savar Bazar",
    pickup_address: "Savar Bazar Road 4", pickup_contact_name: "Karim", pickup_contact_phone: "01711111111",
    pickup_date: opt("date"), pickup_time: "10:00",
    destination_division: "Rajshahi", destination_district: "Bogura", destination_upazila: "Shibganj",
    destination_area: "Shibganj", destination_address: "Shibganj wholesale market",
    receiver_name: "Rahim", receiver_phone: "01811111111", delivery_deadline: opt("date"),
    vehicle_type_id: vtId, min_capacity_tons: "5", vehicles_required: "1",
    bidding_deadline: opt("datetime"), expected_budget: "6000", intent: "",
  });
  log.push({ vtName, createOrder: [r.status, r.location, (r.text.match(/"error":"[a-z_]+"/g)||[]).concat((r.text.match(/fieldErrors[^}]{0,120}/g)||[]).slice(0,2))] });
  orderId = (r.location || "").match(/\/seller\/orders\/([a-f0-9-]{20,})/)?.[1];
  if (orderId) ok("seller published order"); else bad("create order", `${r.status} ${r.location}`);

  if (orderId) {
    /* transporter sees order and bids */
    const list = await transporter.page("/transporter/orders");
    const visible = list.html.includes(orderId) || list.html.includes("open_for_bidding") || list.html.includes("OPEN");
    log.push({ transporterList: [list.status, visible] });
    const page2 = await transporter.page(`/transporter/orders/${orderId}`);
    log.push({ transporterOrderPage: [page2.status, page2.location] });
    if (!page2.html.includes("offered_price")) throw new Error("bid form missing on transporter order page");
    const vid = (page2.html.match(/<select[^>]*name="vehicle_id"[^>]*>([\s\S]*?)<\/select>/) || [])[1];
    const vehicleId = (vid?.match(/<option value="([a-f0-9-]{20,})"/) || [])[1];
    r = await submit(transporter, `/transporter/orders/${orderId}`, has("offered_price", "vehicle_id"), {
      order_id: orderId, offered_price: "5200", eta_hours: "18", vehicle_id: vehicleId, additional_message: "Can load tonight",
    });
    log.push({ bid: [r.status, r.location] });
    if ((r.location || "").includes("ok=bid_submitted")) ok("transporter submitted a bid"); else bad("submit bid", `${r.status} ${r.location}`);

    /* duplicate bid must be refused */
    const dup = await submit(transporter, `/transporter/orders/${orderId}`, has("offered_price", "vehicle_id"), {
      order_id: orderId, offered_price: "5000", eta_hours: "20", vehicle_id: vehicleId,
    });
    const dupBlocked = !(dup.location || "").includes("ok=bid_submitted");
    log.push({ duplicateBid: [dup.status, dup.location] });
    if (dupBlocked) ok("second active bid is refused"); else bad("duplicate bid allowed");

    /* seller accepts the bid */
    const bidsPage = await seller.page(`/seller/orders/${orderId}/bids`);
    const acceptForm = forms(bidsPage.html).find((f) => f.fields.bid_id && f.fields.order_id);
    log.push({ bidsPage: [bidsPage.status, !!acceptForm] });
    if (acceptForm) {
      r = await submit(seller, `/seller/orders/${orderId}/bids`, (f) => f.fields.bid_id === acceptForm.fields.bid_id);
      log.push({ accept: [r.status, r.location] });
      if ((r.location || "").includes("ok=bid_accepted")) ok("seller accepted one bid"); else bad("accept bid", `${r.status} ${r.location}`);
    } else bad("accept form not found on bids page");

    /* transporter delivery lifecycle */
    const oPath = `/transporter/orders/${orderId}`;
    const steps = ["schedule_pickup", "confirm_pickup", "start_transport", "mark_delivered"];
    for (const step of steps) {
      const files = step === "confirm_pickup" ? { proof: { path: "tmp/proof.png", type: "image/png", name: "pickup.png" } }
        : step === "mark_delivered" ? { proof: { path: "tmp/proof.png", type: "image/png", name: "delivery.png" } } : {};
      const res = await submit(transporter, oPath, (f) => f.fields.action === step, {
        order_id: orderId, note: `${step} by test`, receiver_name: "Rahim", receiver_phone: "01811111111",
      }, files);
      log.push({ [step]: [res.status, res.location] });
      if ((res.location || "").includes(`ok=`)) ok(`delivery step ${step}`); else bad(`delivery step ${step}`, `${res.status} ${res.location}`);
    }

    /* seller confirms + reviews */
    r = await submit(seller, `/seller/orders/${orderId}`, has("order_id"), { order_id: orderId });
    log.push({ confirm: [r.status, r.location] });
    if ((r.location || "").includes("ok=order_completed")) ok("seller confirmed delivery"); else bad("confirm delivery", `${r.status} ${r.location}`);

    const rv = await submit(seller, `/seller/orders/${orderId}`, (f) => f.fields.rating !== undefined || f.html.includes("rating"), { order_id: orderId, rating: "5", comment: "On time and careful" });
    log.push({ review: [rv.status, rv.location] });
    if ((rv.location || "").includes("ok=review_saved")) ok("seller left a review"); else bad("review", `${rv.status} ${rv.location}`);
  }

  /* subscription payment */
  const mem = await transporter.page("/transporter/membership");
  const planForm = forms(mem.html).find((f) => f.fields.plan_id !== undefined);
  log.push({ membership: [mem.status, !!planForm], plans: [...mem.html.matchAll(/<input[^>]*name="plan_id"[^>]*value="([^"]*)"/g)].length, labels: [...mem.html.matchAll(/(Free|Basic|Pro|Business|Premium)[^<]{0,30}/g)].slice(0,10).map(m=>m[0]) });
  if (!planForm) bad("plan form not found");
  else {
    const db = new DatabaseSync("./data/app.db");
    const plans = db.prepare("SELECT id,name_en,price_bdt,yearly_price_bdt,active FROM subscription_plans").all();
    log.push({ plans: plans.map((p) => [p.name_en, p.price_bdt, p.active]) });
    const paid = plans.find((p) => p.price_bdt > 0 && p.active) || plans[0];
    const paidPlan = paid.id;
    r = await submit(transporter, "/transporter/membership", (f) => f.fields.plan_id === paidPlan && f.fields.cycle !== undefined, {
      plan_id: paidPlan, cycle: "monthly",
    });
    log.push({ checkout: [r.status, r.location] });
    const payRef = (r.location || "").match(/\/pay\/([A-Za-z0-9_-]+)/)?.[1];
    if (payRef) {
      const payPage = await transporter.page(`/pay/${payRef}`);
      log.push({ payPage: [payPage.status] });
      const pr = await submit(transporter, `/pay/${payRef}`, has("txn_ref", "outcome"), { txn_ref: payRef, outcome: "success" });
      log.push({ pay: [pr.status, pr.location] });
      if ((pr.location || "").includes("payment_success") || (pr.location || "").includes("ok=saved")) ok("sandbox payment settled subscription"); else bad("payment", `${pr.status} ${pr.location}`);
      const payments = await transporter.page("/transporter/payments");
      const invoice = payments.html.includes("BDT") || payments.html.includes("৳");
      log.push({ paymentsPage: [payments.status, invoice] });
      if (invoice) ok("transporter payment history shows the invoice");
    } else bad("checkout did not redirect to /pay", `${r.status} ${r.location}`);
  }
} catch (e) {
  bad("EXCEPTION", String(e.stack || e).slice(0, 600));
}

const out = { orderId, results, log };
fs.writeFileSync("tmp/e2e-http-2.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
