"use server";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSession, destroySession, getCurrentUser, hashPassword, issueOtp, verifyPassword,
  rateLimit, checkOtp, logLogin, clientKey, requireUser, SESSION_COOKIE,
} from "@/lib/auth";
import { get, run, newId, tx } from "@/lib/db";
import { saveUpload } from "@/lib/files";
import { notify, notifyAdmins } from "@/lib/notify";
import { LOCALE_COOKIE } from "@/lib/locale";
import type { FormState } from "@/lib/nav";

const emailSchema = z.string().trim().toLowerCase().email().max(160);
const phoneSchema = z.string().trim().regex(/^(\+?88)?01[3-9]\d{8}$/, "invalid");
const passwordSchema = z.string().min(8).max(72);

function s(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
function normalizePhone(p: string) {
  const t = p.replace(/[\s-]/g, "");
  return t.startsWith("+88") ? t.slice(3) : t.startsWith("88") ? t.slice(2) : t;
}

export async function setLocaleAction(fd: FormData) {
  const locale = s(fd, "locale") === "bn" ? "bn" : "en";
  const next = s(fd, "next") || "/";
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
  redirect(next.startsWith("/") ? next : "/");
}

export async function registerSellerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(s(fd, "email"));
  const phone = phoneSchema.safeParse(normalizePhone(s(fd, "phone")));
  const password = passwordSchema.safeParse(s(fd, "password"));
  if (!email.success || !phone.success) return { error: "invalid" };
  if (s(fd, "password") !== s(fd, "confirm_password")) return { error: "invalid", fieldErrors: { confirm_password: "Passwords do not match" } };
  if (!password.success) return { error: "invalid", fieldErrors: { password: "Use at least 8 characters" } };
  for (const f of ["full_name", "business_address", "division", "district"])
    if (!s(fd, f)) return { error: "required", fieldErrors: { [f]: "required" } };
  if (!s(fd, "agree")) return { error: "invalid", fieldErrors: { agree: "required" } };

  const limit = rateLimit(await clientKey("register", email.data), 5, 3600);
  if (!limit.ok) return { error: "rate_limited" };
  if (get("SELECT 1 FROM users WHERE email = ?", email.data)) return { error: "email_taken" };
  if (get("SELECT 1 FROM users WHERE phone = ?", phone.data)) return { error: "phone_taken" };

  const userId = newId();
  const hash = hashPassword(password.data);
  run(
    `INSERT INTO users (id,email,phone,password_hash,role,status,locale) VALUES (?,?,?,?,'seller','pending_verification',?)`,
    userId, email.data, phone.data, hash, (await cookies()).get(LOCALE_COOKIE)?.value === "bn" ? "bn" : "en",
  );
  run(
    `INSERT INTO seller_profiles (user_id,full_name,company_name,business_address,division,district,upazila,nid_number)
     VALUES (?,?,?,?,?,?,?,?)`,
    userId, s(fd, "full_name"), s(fd, "company_name") || null, s(fd, "business_address"),
    s(fd, "division"), s(fd, "district"), s(fd, "upazila") || null, s(fd, "nid_number") || null,
  );
  try {
    const photo = await saveUpload(fd.get("photo") as File, userId, { kind: "image" });
    if (photo) run("UPDATE seller_profiles SET photo_file_id = ? WHERE user_id = ?", photo, userId);
    const nid = await saveUpload(fd.get("nid_document") as File, userId, { kind: "document" });
    if (nid) run("INSERT INTO verification_documents (id,owner_id,kind,file_id) VALUES (?,?,?,?)", newId(), userId, "seller_nid", nid);
  } catch (e: any) {
    run("DELETE FROM users WHERE id = ?", userId);
    return { error: e?.message === "FILE_TOO_LARGE" ? "file_size" : "file_type" };
  }

  issueOtp(userId, "phone");
  issueOtp(userId, "email");
  await createSession(userId);
  notifyAdmins({ type: "seller_registered", titleEn: `New seller registration: ${s(fd, "full_name")}`, titleBn: `নতুন সেলার নিবন্ধন: ${s(fd, "full_name")}`, link: "/admin/users?role=seller&status=pending_verification" });
  redirect("/verify");
}

export async function registerTransporterAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(s(fd, "email"));
  const phone = phoneSchema.safeParse(normalizePhone(s(fd, "phone")));
  const password = passwordSchema.safeParse(s(fd, "password"));
  if (!email.success || !phone.success) return { error: "invalid" };
  if (s(fd, "password") !== s(fd, "confirm_password")) return { error: "invalid", fieldErrors: { confirm_password: "Passwords do not match" } };
  if (!password.success) return { error: "invalid", fieldErrors: { password: "Use at least 8 characters" } };
  for (const f of ["full_name", "company_name", "business_address", "division", "district", "registration_number", "vehicle_type_id"])
    if (!s(fd, f)) return { error: "required", fieldErrors: { [f]: "required" } };
  const hasFile = (k: string) => {
    const v = fd.get(k);
    return v instanceof File && v.size > 0;
  };
  if (!hasFile("nid_front") || !hasFile("nid_back")) return { error: "required", fieldErrors: { nid_front: "required" } };
  const capacity = Number(s(fd, "capacity_tons"));
  if (!(capacity > 0)) return { error: "invalid", fieldErrors: { capacity_tons: "invalid" } };
  if (!s(fd, "agree")) return { error: "invalid", fieldErrors: { agree: "required" } };

  const limit = rateLimit(await clientKey("register", email.data), 5, 3600);
  if (!limit.ok) return { error: "rate_limited" };
  if (get("SELECT 1 FROM users WHERE email = ?", email.data)) return { error: "email_taken" };
  if (get("SELECT 1 FROM users WHERE phone = ?", phone.data)) return { error: "phone_taken" };
  if (get("SELECT 1 FROM vehicles WHERE registration_number = ?", s(fd, "registration_number").toUpperCase()))
    return { error: "duplicate", fieldErrors: { registration_number: "Already registered" } };
  if (!get("SELECT 1 FROM vehicle_types WHERE id = ?", s(fd, "vehicle_type_id"))) return { error: "invalid" };

  const userId = newId();
  run(
    `INSERT INTO users (id,email,phone,password_hash,role,status,locale) VALUES (?,?,?,?,'transporter','pending_verification',?)`,
    userId, email.data, phone.data, hashPassword(password.data),
    (await cookies()).get(LOCALE_COOKIE)?.value === "bn" ? "bn" : "en",
  );
  run(
    `INSERT INTO transporter_profiles (user_id,full_name,company_name,business_description,business_address,division,district,upazila,trade_license_number,nid_number)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    userId, s(fd, "full_name"), s(fd, "company_name"), s(fd, "business_description") || null,
    s(fd, "business_address"), s(fd, "division"), s(fd, "district"), s(fd, "upazila") || null,
    s(fd, "trade_license_number") || null, s(fd, "nid_number") || null,
  );

  try {
    const docs: [string, FormDataEntryValue | null][] = [
      ["nid_front", fd.get("nid_front")],
      ["nid_back", fd.get("nid_back")],
      ["trade_license", fd.get("trade_license")],
      ["vehicle_registration", fd.get("vehicle_registration")],
      ["profile_photo", fd.get("photo")],
    ];
    const docIds: Record<string, string> = {};
    for (const [kind, f] of docs) {
      const id = await saveUpload(f as File, userId, { kind: kind === "profile_photo" ? "image" : "document" });
      if (!id) continue;
      if (kind === "profile_photo") {
        docIds.photo = id;
        continue;
      }
      docIds[kind] = id;
      run("INSERT INTO verification_documents (id,owner_id,kind,file_id) VALUES (?,?,?,?)", newId(), userId, kind, id);
    }
    if (docIds.photo) run("UPDATE transporter_profiles SET photo_file_id = ? WHERE user_id = ?", docIds.photo, userId);

    const vehicleId = newId();
    run(
      `INSERT INTO vehicles (id,transporter_id,vehicle_type_id,registration_number,capacity_tons,quantity,covered,refrigerated,status,registration_doc_id)
       VALUES (?,?,?,?,?,?,?,?, 'pending', ?)`,
      vehicleId, userId, s(fd, "vehicle_type_id"), s(fd, "registration_number").toUpperCase(),
      capacity, Math.max(1, Number(s(fd, "quantity")) || 1),
      s(fd, "covered") ? 1 : 0, s(fd, "refrigerated") ? 1 : 0, docIds.vehicle_registration ?? null,
    );
    for (const key of ["vehicle_photo_1", "vehicle_photo_2"]) {
      const id = await saveUpload(fd.get(key) as File, userId, { kind: "image" });
      if (id) run("INSERT INTO vehicle_images (id,vehicle_id,file_id) VALUES (?,?,?)", newId(), vehicleId, id);
    }
  } catch (e: any) {
    run("DELETE FROM users WHERE id = ?", userId);
    return { error: e?.message === "FILE_TOO_LARGE" ? "file_size" : "file_type" };
  }

  issueOtp(userId, "phone");
  issueOtp(userId, "email");
  await createSession(userId);
  notifyAdmins({ type: "transporter_registered", titleEn: `New transporter registration: ${s(fd, "company_name")}`, titleBn: `নতুন ট্রান্সপোর্টার নিবন্ধন: ${s(fd, "company_name")}`, link: "/admin/users?role=transporter&status=pending_verification" });
  redirect("/verify");
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = s(fd, "email").toLowerCase();
  const password = s(fd, "password");
  if (!email || !password) return { error: "required" };
  const limit = rateLimit(await clientKey("login", email), 8, 300);
  if (!limit.ok) return { error: "rate_limited" };
  const user = get<any>("SELECT * FROM users WHERE email = ?", email);
  if (!user || !verifyPassword(password, user.password_hash)) return { error: "bad_credentials" };
  if (["suspended", "deactivated"].includes(user.status)) return { error: "not_approved" };
  await createSession(user.id);
  await logLogin(user.id);
  if (user.role === "admin") redirect("/admin/dashboard");
  if (user.status !== "approved" || !user.phone_verified || !user.email_verified) redirect("/verify");
  redirect(user.role === "seller" ? "/seller/dashboard" : "/transporter/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function verifyOtpAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const channel = s(fd, "channel") === "email" ? "email" : "phone";
  const code = s(fd, "code");
  if (!/^\d{6}$/.test(code)) return { error: "otp_invalid" };
  const limit = rateLimit(await clientKey("otp", `${user.id}:${channel}`), 10, 900);
  if (!limit.ok) return { error: "rate_limited" };
  if (!checkOtp(user.id, channel, code)) return { error: "otp_invalid" };
  return { message: "verified" };
}

export async function resendOtpAction(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const channel = s(fd, "channel") === "email" ? "email" : "phone";
  if (rateLimit(await clientKey("otp-resend", `${user.id}:${channel}`), 5, 600).ok) issueOtp(user.id, channel);
  redirect("/verify?sent=1");
}

/** Called after both channels verify: moves the account into the admin review queue. */
export async function completeVerificationAction() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.phone_verified && user.email_verified && user.status === "pending_verification") {
    tx((db) => {
      db.prepare("UPDATE users SET status = 'under_review', updated_at = ? WHERE id = ?").run(new Date().toISOString(), user.id);
      notifyAdmins({
        type: "verification_pending",
        titleEn: `Documents awaiting review: ${user.email}`,
        titleBn: `কাগজপত্র পর্যালোচনার অপেক্ষায়: ${user.email}`,
        link: `/admin/users?status=under_review`,
      });
    });
  }
  redirect("/account-pending");
}

export async function forgotPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = s(fd, "email").toLowerCase();
  if (!email) return { error: "required" };
  const limit = rateLimit(await clientKey("forgot", email), 5, 900);
  if (!limit.ok) return { error: "rate_limited" };
  const user = get<any>("SELECT id FROM users WHERE email = ?", email);
  if (user) {
    const token = crypto.randomBytes(24).toString("base64url");
    run("INSERT INTO password_resets (id,user_id,token_hash,expires_at) VALUES (?,?,?,?)",
      newId(), user.id, crypto.createHash("sha256").update(token).digest("hex"),
      new Date(Date.now() + 30 * 60000).toISOString());
    if ((process.env.OTP_DELIVERY || "screen") === "screen") {
      return { message: token };
    }
  }
  return { message: "sent" };
}

export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = s(fd, "token");
  const pw = passwordSchema.safeParse(s(fd, "password"));
  if (!token) return { error: "invalid" };
  if (!pw.success) return { error: "invalid", fieldErrors: { password: "Use at least 8 characters" } };
  if (s(fd, "password") !== s(fd, "confirm_password")) return { error: "invalid", fieldErrors: { confirm_password: "Passwords do not match" } };
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const reset = get<any>(
    "SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1", hash);
  if (!reset || new Date(reset.expires_at).getTime() < Date.now()) return { error: "invalid" };
  tx((db) => {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(hashPassword(pw.data), new Date().toISOString(), reset.user_id);
    db.prepare("UPDATE password_resets SET used_at = ? WHERE id = ?").run(new Date().toISOString(), reset.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(reset.user_id);
  });
  return { message: "reset_done" };
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = s(fd, "current_password");
  const next = passwordSchema.safeParse(s(fd, "new_password"));
  if (!next.success) return { error: "invalid", fieldErrors: { new_password: "Use at least 8 characters" } };
  const row = get<any>("SELECT password_hash FROM users WHERE id = ?", user.id);
  if (!row || !verifyPassword(current, row.password_hash)) return { error: "bad_credentials" };
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", hashPassword(next.data), new Date().toISOString(), user.id);
  run("DELETE FROM sessions WHERE user_id = ? AND id <> ?", user.id, (await cookies()).get(SESSION_COOKIE)?.value ?? "");
  return { message: "saved" };
}

export async function updateLocalePreference(fd: FormData) {
  const user = await getCurrentUser();
  const locale = s(fd, "locale") === "bn" ? "bn" : "en";
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 365 * 86400, sameSite: "lax" });
  if (user) run("UPDATE users SET locale = ? WHERE id = ?", locale, user.id);
  redirect(s(fd, "next") || "/");
}

export async function markNotificationsReadAction(fd: FormData) {
  const user = await requireUser();
  const all = s(fd, "all");
  if (all === "1") run("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", new Date().toISOString(), user.id);
  else {
    const id = s(fd, "id");
    if (id) run("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?", new Date().toISOString(), id, user.id);
  }
  redirect(s(fd, "next") || "/");
}

export async function resubmitAccountAction() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin/dashboard");
  if (!user.phone_verified || !user.email_verified) redirect("/verify");
  if (!["rejected", "pending_verification", "under_review"].includes(user.status))
    redirect("/account-pending?err=invalid_state");
  run("UPDATE users SET status = 'under_review', rejection_reason = NULL, updated_at = ? WHERE id = ?",
    new Date().toISOString(), user.id);
  notifyAdmins({
    type: "verification_pending",
    titleEn: `Resubmitted for review: ${user.email}`,
    titleBn: `পুনরায় পর্যালোচনার জন্য জমা: ${user.email}`,
    link: `/admin/users/${user.id}`,
  });
  redirect("/account-pending?ok=resubmitted");
}

export async function contactAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = s(fd, "name"), email = emailSchema.safeParse(s(fd, "email")), msg = s(fd, "message");
  if (!name || !email.success || !msg) return { error: "required" };
  const limit = rateLimit(await clientKey("contact", email.data), 4, 3600);
  if (!limit.ok) return { error: "rate_limited" };
  notifyAdmins({
    type: "contact_message",
    titleEn: `Contact form: ${name} (${email.data}) — ${msg.slice(0, 120)}`,
    titleBn: `যোগাযোগ ফর্ম: ${name} (${email.data}) — ${msg.slice(0, 120)}`,
    link: "/admin/settings",
  });
  return { message: "sent" };
}
