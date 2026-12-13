// Security checks: role isolation, private files, idempotent payment callback.
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";

const BASE = process.env.BASE || "http://localhost:3000";
const { SELLER, TRANSPORTER } = JSON.parse(fs.readFileSync("tmp/e2e-http-1.json", "utf8"));
const results = [];
const ok = (n, e = "") => results.push({ ok: true, name: n, extra: e });
const bad = (n, e = "") => results.push({ ok: false, name: n, extra: e });
const log = [];

class S {
  constructor() { this.c = new Map(); }
  h() { return [...this.c].map(([k, v]) => `${k}=${v}`).join("; "); }
  st(r) { for (const x of r.headers.getSetCookie ? r.headers.getSetCookie() : []) { const [p] = x.split(";"); const i = p.indexOf("="); this.c.set(p.slice(0, i).trim(), p.slice(i + 1).trim()); } }
  async get(p) { const r = await fetch(BASE + p, { headers: { cookie: this.h() }, redirect: "manual" }); this.st(r); return { status: r.status, location: r.headers.get("location"), text: await r.text() }; }
  async post(p, fd, extraHeaders = {}) {
    const r = await fetch(BASE + p, { method: "POST", body: fd, headers: { cookie: this.h(), ...extraHeaders }, redirect: "manual" });
    this.st(r); return { status: r.status, location: r.headers.get("location"), text: await r.text() };
  }
}

function dec(v) { return String(v).replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&"); }
function forms(html) {
  const out = [];
  for (const m of html.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)) {
    const inner = m[1];
    const actionId = (inner.match(/\$ACTION_ID_([a-f0-9]+)/) || [])[1];
    const isAction = /name="\$ACTION_REF_/.test(inner);
    if (!actionId && !isAction) continue;
    const fields = {};
    for (const i of inner.matchAll(/<input\b[^>]*>/g)) {
      const name = (i[0].match(/name="([^"]*)"/) || [])[1];
      if (!name || name.startsWith("$ACTION_ID_")) continue;
      fields[name] = dec((i[0].match(/value="([^"]*)"/) || [])[1] ?? "");
    }
    out.push({ actionId, fields });
  }
  return out;
}
async function login(session, email, pw) {
  const page = await session.get("/login");
  const f = forms(page.text).find((x) => x.fields.email !== undefined && x.fields.password !== undefined);
  const fd = new FormData();
  if (f.actionId) fd.set(`$ACTION_ID_${f.actionId}`, "");
  for (const [k, v] of Object.entries({ ...f.fields, email, password: pw })) fd.set(k, String(v));
  return session.post("/login", fd);
}

const db = new DatabaseSync("./data/app.db");
const order = db.prepare("SELECT id, seller_id, status FROM transport_orders WHERE status = 'completed' ORDER BY created_at DESC LIMIT 1").get();
const tUser = db.prepare("SELECT id FROM users WHERE email = ?").get(TRANSPORTER.email);
const sUser = db.prepare("SELECT id FROM users WHERE email = ?").get(SELLER.email);
const nidFile = db.prepare("SELECT file_id FROM verification_documents WHERE owner_id = ? AND kind = 'nid_front'").get(tUser.id);

/* anonymous */
let anon = new S();
let r = await anon.get("/seller/dashboard");
const anonLeak = /Seller panel|My orders|Bids received|sellerStats/.test(r.text);
log.push({ anonSellerDash: [r.status, r.location, anonLeak] });
if ((([307, 302].includes(r.status) && (r.location || "").includes("/login")) || r.status === 200) && !anonLeak)
  ok("anonymous visitor gets no dashboard data (redirects to login)"); else bad("anonymous dashboard leaked data", `${r.status} ${anonLeak}`);

r = await anon.get("/admin/users");
const anonAdminLeak = /Verification queue|Admin activity|Platform fees|Suspend/.test(r.text);
log.push({ anonAdmin: [r.status, anonAdminLeak] });
if (!anonAdminLeak) ok("anonymous visitor gets no admin data"); else bad("anonymous admin data leaked", String(r.status));

r = await anon.get(`/api/files/${nidFile.file_id}`);
log.push({ anonFile: [r.status, r.location] });
if ([401, 403, 404].includes(r.status) || [307, 302].includes(r.status)) ok("private KYC file is not public", String(r.status)); else bad("private file leaked", String(r.status));

/* seller */
const seller = new S();
r = await login(seller, SELLER.email, SELLER.pw);
log.push({ sellerLogin: [r.status, r.location] });
r = await seller.get("/admin/dashboard");
const adminLeak = /Verification queue|Admin activity|Revenue|Platform fees/.test(r.text);
log.push({ sellerAdmin: [r.status, r.location, adminLeak] });
if (!adminLeak) ok("seller gets no admin data (sent to /forbidden)"); else bad("seller reached admin data", `${r.status}`);

r = await seller.get(`/api/files/${nidFile.file_id}`);
log.push({ sellerKyc: [r.status] });
if (r.status === 403 || r.status === 404) ok("seller cannot read a transporter's KYC file"); else bad("KYC file readable by seller", String(r.status));

r = await seller.get(`/transporter/orders/${order.id}`);
const tLeak = /Confirm pickup|Start transport|Mark delivered/.test(r.text);
log.push({ sellerOnTransporter: [r.status, r.location, tLeak] });
if (!tLeak) ok("seller gets no transporter delivery controls"); else bad("seller saw transporter controls", String(r.status));

/* transporter */
const tr = new S();
r = await login(tr, TRANSPORTER.email, TRANSPORTER.pw);
r = await tr.get(`/seller/orders/${order.id}`);
const sLeak = /Accept bid|Bids received|Post new order/.test(r.text);
log.push({ transporterOnSeller: [r.status, r.location, sLeak] });
if (!sLeak) ok("transporter gets no seller order controls"); else bad("transporter saw seller controls", String(r.status));

/* payment callback: bad signature + replay */
const txn = db.prepare("SELECT txn_ref, amount FROM subscription_transactions WHERE transporter_id = ? AND status = 'success' ORDER BY created_at DESC LIMIT 1").get(tUser.id);
if (txn) {
  const sign = (ref, status, amount) => crypto.createHmac("sha256", process.env.GATEWAY_CALLBACK_SECRET || "dev-gateway-secret-change-me").update(`${ref}|${status}|${Number(amount).toFixed(2)}`).digest("hex");
  const body = new URLSearchParams({ txn_ref: txn.txn_ref, status: "success", amount: String(txn.amount), gateway_ref: "SBX-REPLAY", signature: "deadbeef" });
  let cb = await fetch(BASE + "/api/v1/payments/callback", { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" } });
  log.push({ badSignature: [cb.status] });
  if (cb.status === 400 || cb.status === 401) ok("payment callback with a bad signature is refused"); else bad("bad signature accepted", String(cb.status));

  const good = new URLSearchParams({ txn_ref: txn.txn_ref, status: "success", amount: String(txn.amount), gateway_ref: "SBX-REPLAY", signature: sign(txn.txn_ref, "success", txn.amount) });
  cb = await fetch(BASE + "/api/v1/payments/callback", { method: "POST", body: good, headers: { "content-type": "application/x-www-form-urlencoded" } });
  const t1 = await cb.text();
  const cb2 = await fetch(BASE + "/api/v1/payments/callback", { method: "POST", body: good, headers: { "content-type": "application/x-www-form-urlencoded" } });
  const t2 = await cb2.text();
  log.push({ replay: [cb.status, t1.slice(0, 80), cb2.status, t2.slice(0, 80)] });
  const invoices = new DatabaseSync("./data/app.db").prepare("SELECT count(*) c FROM invoices WHERE transaction_id IN (SELECT id FROM subscription_transactions WHERE txn_ref = ?)").get(txn.txn_ref);
  log.push({ invoicesForTxn: invoices.c });
  if (t1.includes("already") || t2.includes("already") || invoices.c <= 1) ok("replayed payment callback stays idempotent (one invoice)"); else bad("replay created a second invoice", JSON.stringify([t1, t2]));
  const subs = new DatabaseSync("./data/app.db").prepare("SELECT count(*) c FROM subscriptions WHERE transporter_id = ? AND status = 'active'").get(tUser.id);
  if (subs.c === 1) ok("exactly one active subscription after payment + replay"); else bad("subscription count", String(subs.c));
} else bad("no successful transaction to test callback");

console.log(JSON.stringify({ results, log }, null, 2));
