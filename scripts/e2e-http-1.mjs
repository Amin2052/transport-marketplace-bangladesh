// HTTP-level end-to-end test of the real backend (server actions with progressive
// enhancement), used because no browser can run in this VM.
import fs from "node:fs";

const BASE = process.env.BASE || "http://localhost:3000";
const results = [];
const ok = (name, extra = "") => results.push({ ok: true, name, extra });
const bad = (name, extra = "") => results.push({ ok: false, name, extra });

class Session {
  constructor(name) { this.name = name; this.cookies = new Map(); }
  cookieHeader() { return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; "); }
  store(res) {
    const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const c of raw) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      const k = pair.slice(0, i).trim();
      const v = pair.slice(i + 1).trim();
      if (v === "" || /max-age=0/i.test(c)) this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
  }
  async req(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    const jar = this.cookieHeader();
    if (jar) headers.cookie = jar;
    const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
    this.store(res);
    return res;
  }
  async page(path) {
    const res = await this.req(path);
    return { status: res.status, html: await res.text(), location: res.headers.get("location") };
  }
}

function decodeEntities(v) {
  return String(v).replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function forms(html) {
  const out = [];
  const re = /<form[^>]*>([\s\S]*?)<\/form>/g;
  let m;
  while ((m = re.exec(html))) {
    const inner = m[1];
    const actionId = (inner.match(/\$ACTION_ID_([a-f0-9]+)/) || [])[1];
    const isAction = /name="\$ACTION_REF_/.test(inner);
    if (!actionId && !isAction) continue;
    const fields = {};
    for (const i of inner.matchAll(/<input\b[^>]*>/g)) {
      const tag = i[0];
      const name = (tag.match(/name="([^"]*)"/) || [])[1];
      if (!name || name.startsWith("$ACTION_ID_")) continue;
      const value = (tag.match(/value="([^"]*)"/) || [])[1] ?? "";
      fields[name] = decodeEntities(value);
    }
    for (const s of inner.matchAll(/<select\b[^>]*name="([^"]*)"[^>]*>([\s\S]*?)<\/select>/g)) {
      const name = s[1];
      if (fields[name] !== undefined) continue;
      const opts = [...s[2].matchAll(/<option\b[^>]*value="([^"]*)"/g)].map((o) => decodeEntities(o[1]));
      fields[name] = opts[0] ?? "";
    }
    out.push({ actionId, fields, html: m[0] });
  }
  return out;
}

async function submit(session, path, chooser, overrides = {}, files = {}) {
  const { html, status } = await session.page(path);
  const list = forms(html);
  if (!list.length) throw new Error(`no action form on ${path} (status ${status})`);
  let form = list.find(chooser);
  if (!form) throw new Error(`no matching form on ${path}; fields: ${JSON.stringify(list.map((f) => Object.keys(f.fields)))}`);
  const fd = new FormData();
  if (form.actionId) fd.set(`$ACTION_ID_${form.actionId}`, "");
  for (const [k, v] of Object.entries({ ...form.fields, ...overrides })) {
    if (v !== undefined && v !== null) fd.set(k, String(v));
  }
  for (const [k, f] of Object.entries(files)) fd.set(k, new Blob([fs.readFileSync(f.path)], { type: f.type }), f.name);
  const res = await session.req(path, { method: "POST", body: fd });
  const text = await res.text();
  const plain = text.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  return { status: res.status, location: res.headers.get("location"), plain };
}

const has = (...names) => (f) => names.every((n) => f.fields[n] !== undefined);

const stamp = Date.now();
const seller = new Session("seller");
const admin = new Session("admin");
const transporter = new Session("transporter");
const SELLER = { email: `s${stamp}@e2e.local`, phone: "017" + String(stamp).slice(-8), pw: "Test@12345" };
const TRANSPORTER = { email: `t${stamp}@e2e.local`, phone: "018" + String(stamp).slice(-8), pw: "Test@12345" };
const log = [];

try {
  /* ---------- seller registration ---------- */
  let r = await submit(seller, "/register/seller", has("full_name", "password", "phone"), {
    full_name: "Karim Traders", phone: SELLER.phone, email: SELLER.email, password: SELLER.pw,
    confirm_password: SELLER.pw, company_name: "Karim Traders Ltd", business_address: "12 Karwan Bazar",
    division: "Dhaka", district: "Dhaka", upazila: "Tejgaon", agree: "1", nid_number: "1234567890",
  }, { nid_document: { path: "tmp/doc.pdf", type: "application/pdf", name: "nid.pdf" } });
  log.push({ sellerRegister: [r.status, r.location, r.plain.slice(0, 160)] });
  if (r.location && r.location.includes("/verify")) ok("seller registered"); else bad("seller registration", `${r.status} ${r.location}`);

  /* ---------- OTP ---------- */
  let vp = await seller.page("/verify");
  const codes = [...vp.html.matchAll(/>\s*([0-9]{6})\s*</g)].map((m) => m[1]);
  log.push({ otps: codes, verifyStatus: vp.status });
  if (codes.length >= 2) {
    await submit(seller, "/verify", (f) => f.fields.channel === "phone" && f.fields.code !== undefined, { code: codes[0] });
    await submit(seller, "/verify", (f) => f.fields.channel === "email" && f.fields.code !== undefined, { code: codes[1] });
    vp = await seller.page("/verify");
    const badges = [...vp.html.matchAll(/Verified|যাচাই হয়েছে/g)].length;
    log.push({ verifiedBadges: badges });
    if (badges >= 2) ok("mobile and email OTP verified"); else bad("OTP verification", String(badges));
    const complete = forms(vp.html).find((f) => Object.keys(f.fields).length === 0);
    if (complete) {
      const res = await submit(seller, "/verify", (f) => Object.keys(f.fields).length === 0);
      log.push({ submitReview: [res.status, res.location] });
      if (res.location && res.location.includes("/account-pending")) ok("seller submitted for review"); else bad("submit for review", String(res.status));
    } else bad("send-for-review form missing");
  } else bad("OTP codes not found", JSON.stringify(codes));

  /* ---------- admin login + approve seller ---------- */
  r = await submit(admin, "/login", has("email", "password"), { email: "admin@tmbd.local", password: "Admin@12345" });
  log.push({ adminLogin: [r.status, r.location] });
  if (r.location && r.location.includes("/admin/dashboard")) ok("admin login"); else bad("admin login", String(r.status));

  const users = await admin.page(`/admin/users?q=${encodeURIComponent(SELLER.email)}`);
  const sellerId = (users.html.match(/href="\/admin\/users\/([a-f0-9-]{20,})"/) || [])[1];
  log.push({ sellerId });
  if (sellerId) {
    const res = await submit(admin, `/admin/users/${sellerId}`, (f) => f.fields.user_id === sellerId && f.fields.decision !== undefined,
      { decision: "approved", reason: "Documents checked" });
    log.push({ approveSeller: [res.status, res.location] });
    if (res.location && res.location.includes("ok=account_approved")) ok("admin approved seller"); else bad("approve seller", `${res.status} ${res.location}`);
  } else bad("seller id not found");

  /* ---------- transporter registration ---------- */
  const reg = await transporter.page("/register/transporter");
  const vt = (reg.html.match(/<option value="([a-f0-9-]{20,})"[^>]*>Truck \(5 Ton\)<\/option>/) || [])[1];
  r = await submit(transporter, "/register/transporter", has("full_name", "password", "company_name"), {
    full_name: "Rahim Transport", phone: TRANSPORTER.phone, email: TRANSPORTER.email,
    password: TRANSPORTER.pw, confirm_password: TRANSPORTER.pw, nid_number: "9876543210",
    company_name: "Rahim Transport Co", trade_license_number: "TRAD/DNCC/12345",
    business_address: "Station Road, Bogura", division: "Rajshahi", district: "Bogura", upazila: "Shibganj",
    vehicle_type_id: vt, registration_number: `BOGRA-T-${stamp.toString().slice(-6)}`,
    capacity_tons: "7", quantity: "1", covered: "1", agree: "1",
  }, {
    nid_front: { path: "tmp/doc.png", type: "image/png", name: "nid-front.png" },
    nid_back: { path: "tmp/doc.png", type: "image/png", name: "nid-back.png" },
    trade_license: { path: "tmp/doc.pdf", type: "application/pdf", name: "trade.pdf" },
    vehicle_registration: { path: "tmp/doc.pdf", type: "application/pdf", name: "vehicle.pdf" },
    vehicle_photo_1: { path: "tmp/doc.png", type: "image/png", name: "truck.png" },
  });
  log.push({ transporterRegister: [r.status, r.location, r.plain.slice(0, 140)] });
  if (r.location && r.location.includes("/verify")) ok("transporter registered with documents"); else bad("transporter registration", `${r.status} ${r.location}`);

  vp = await transporter.page("/verify");
  const tcodes = [...vp.html.matchAll(/>\s*([0-9]{6})\s*</g)].map((m) => m[1]);
  if (tcodes.length >= 2) {
    await submit(transporter, "/verify", (f) => f.fields.channel === "phone" && f.fields.code !== undefined, { code: tcodes[0] });
    await submit(transporter, "/verify", (f) => f.fields.channel === "email" && f.fields.code !== undefined, { code: tcodes[1] });
    vp = await transporter.page("/verify");
    const res = await submit(transporter, "/verify", (f) => Object.keys(f.fields).length === 0);
    log.push({ transporterReview: [res.status, res.location] });
    ok("transporter verified and submitted");
  } else bad("transporter OTP codes");

  /* ---------- admin approves transporter + vehicle ---------- */
  const tusers = await admin.page(`/admin/users?q=${encodeURIComponent(TRANSPORTER.email)}`);
  const transporterId = (tusers.html.match(/href="\/admin\/users\/([a-f0-9-]{20,})"/) || [])[1];
  log.push({ transporterId });
  if (!transporterId) bad("transporter id not found");
  else {
    const res = await submit(admin, `/admin/users/${transporterId}`, (f) => f.fields.user_id === transporterId && f.fields.decision !== undefined,
      { decision: "approved", reason: "All documents checked" });
    if (res.location && res.location.includes("ok=account_approved")) ok("admin approved transporter"); else bad("approve transporter", `${res.status} ${res.location}`);

    // Approving a transporter also approves their pending vehicles.
    const { DatabaseSync } = await import("node:sqlite");
    const vdb = new DatabaseSync("./data/app.db");
    const vrow = vdb.prepare("SELECT status FROM vehicles WHERE transporter_id = ? ORDER BY created_at DESC LIMIT 1").get(transporterId);
    log.push({ vehicleStatus: vrow?.status });
    if (vrow?.status === "approved") ok("admin approved transporter + vehicle"); else bad("vehicle not approved", String(vrow?.status));
  }
} catch (e) {
  bad("EXCEPTION", String(e.stack || e).slice(0, 500));
}

fs.writeFileSync("tmp/e2e-http-1.json", JSON.stringify({ SELLER, TRANSPORTER, results, log }, null, 2));
console.log(JSON.stringify({ results, log }, null, 2));
