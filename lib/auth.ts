import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { all, get, run, newId, tx, getSetting } from "./db";

export const SESSION_COOKIE = "tm_session";
export const SESSION_DAYS = 7;

export type Role = "admin" | "seller" | "transporter";
export type User = {
  id: string;
  email: string;
  phone: string;
  role: Role;
  status: "pending_verification" | "under_review" | "approved" | "rejected" | "suspended" | "deactivated";
  phone_verified: number;
  email_verified: number;
  rejection_reason: string | null;
  locale: string;
  created_at: string;
};

export function hashPassword(pw: string) {
  return bcrypt.hashSync(pw, 11);
}
export function verifyPassword(pw: string, hash: string) {
  return bcrypt.compareSync(pw, hash);
}

export async function createSession(userId: string) {
  const id = crypto.randomBytes(32).toString("base64url");
  const h = await headers();
  const exp = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  run(
    "INSERT INTO sessions (id,user_id,expires_at,user_agent,ip) VALUES (?,?,?,?,?)",
    id, userId, exp, h.get("user-agent")?.slice(0, 300) ?? null,
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const sid = jar.get(SESSION_COOKIE)?.value;
  if (sid) run("DELETE FROM sessions WHERE id = ?", sid);
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!sid) return null;
  const row = get<User & { expires_at: string }>(
    `SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`, sid);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run("DELETE FROM sessions WHERE id = ?", sid);
    return null;
  }
  return row;
}

export async function requireUser(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) redirect("/login");
  return u;
}

export async function requireRole(role: Role): Promise<User> {
  const u = await requireUser();
  if (u.role !== role) redirect("/forbidden");
  if (u.role !== "admin" && u.status !== "approved") redirect("/account-pending");
  return u;
}

/** Server-side ownership / role guard for mutations. Throws instead of redirecting. */
export async function requireApiRole(role: Role): Promise<User> {
  const u = await getCurrentUser();
  if (!u || u.role !== role) throw new Error("UNAUTHORIZED");
  if (u.role !== "admin" && u.status !== "approved") throw new Error("ACCOUNT_NOT_ACTIVE");
  return u;
}

export function homeFor(role: Role) {
  return role === "admin" ? "/admin/dashboard" : role === "seller" ? "/seller/dashboard" : "/transporter/dashboard";
}

export function accountStatusMessage(status: User["status"]) {
  return status === "approved" ? null : status;
}

/* ---------------- rate limiting ---------------- */

export function rateLimit(key: string, limit: number, windowSeconds: number): { ok: boolean; remaining: number } {
  return tx((db) => {
    const now = Date.now();
    const row = get<{ count: number; window_start: string }>(
      "SELECT count, window_start FROM rate_limits WHERE key = ?", key);
    const start = row ? new Date(row.window_start).getTime() : 0;
    if (!row || now - start > windowSeconds * 1000) {
      db.prepare(
        "INSERT INTO rate_limits (key,count,window_start) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start",
      ).run(key, new Date(now).toISOString());
      return { ok: true, remaining: limit - 1 };
    }
    if (row.count >= limit) return { ok: false, remaining: 0 };
    db.prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?").run(key);
    return { ok: true, remaining: limit - row.count - 1 };
  });
}

export async function clientKey(prefix: string, identifier: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${prefix}:${ip}:${identifier.toLowerCase()}`;
}

/* ---------------- OTP + email verification ---------------- */

const OTP_SECRET = process.env.OTP_SECRET || "dev-otp-secret-change-me";
export function hashOtp(code: string) {
  return crypto.createHmac("sha256", OTP_SECRET).update(code).digest("hex");
}
export function makeOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function issueOtp(userId: string, channel: "phone" | "email") {
  const code = makeOtp();
  const screen = otpDeliveryMode() === "screen";
  run(
    "INSERT INTO otp_codes (id,user_id,channel,code_hash,purpose,expires_at,display_code) VALUES (?,?,?,?,?,?,?)",
    newId(), userId, channel, hashOtp(code), "verify", new Date(Date.now() + 10 * 60000).toISOString(),
    screen ? code : null,
  );
  return code;
}

export function latestScreenOtp(userId: string, channel: "phone" | "email") {
  if (otpDeliveryMode() !== "screen") return null;
  return get<{ display_code: string; expires_at: string }>(
    "SELECT display_code, expires_at FROM otp_codes WHERE user_id = ? AND channel = ? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1",
    userId, channel) ?? null;
}

/** Dev delivery: SMS/email provider not configured, so the code is shown to the tester. */
export function otpDeliveryMode() {
  return process.env.OTP_DELIVERY || "screen";
}

export function checkOtp(userId: string, channel: "phone" | "email", code: string): boolean {
  return tx((db) => {
    const row = db.prepare(
      `SELECT * FROM otp_codes WHERE user_id = ? AND channel = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`).get(userId, channel) as any;
    if (!row) return false;
    if (new Date(row.expires_at).getTime() < Date.now()) return false;
    if (row.attempts >= 5) return false;
    if (row.code_hash !== hashOtp(code.trim())) {
      db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").run(row.id);
      return false;
    }
    db.prepare("UPDATE otp_codes SET consumed_at = ? WHERE id = ?").run(new Date().toISOString(), row.id);
    if (channel === "phone") db.prepare("UPDATE users SET phone_verified = 1 WHERE id = ?").run(userId);
    else db.prepare("UPDATE users SET email_verified = 1 WHERE id = ?").run(userId);
    return true;
  });
}

export async function logLogin(userId: string) {
  run("UPDATE users SET last_login_at = ? WHERE id = ?", new Date().toISOString(), userId);
}

export function deleteExpiredSessions() {
  run("DELETE FROM sessions WHERE expires_at < ?", new Date().toISOString());
}

export function adminEmails() {
  return all<{ email: string }>("SELECT email FROM users WHERE role = 'admin'").map((r) => r.email);
}

export function maintenanceOn() {
  return getSetting("maintenance_mode", "0") === "1";
}
