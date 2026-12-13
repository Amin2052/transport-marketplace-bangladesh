import type { Locale } from "./i18n";

export function money(n: number | null | undefined, locale: Locale = "en") {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const s = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(Math.round(n));
  return locale === "bn" ? `৳ ${s}` : `৳ ${s}`;
}

export function num(n: number | null | undefined) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat("en-US").format(n);
}

export function dt(iso: string | null | undefined, locale: Locale = "en") {
  if (!iso) return "—";
  const d = new Date(iso.includes("T") || iso.includes("-") ? iso : iso.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

export function dtt(iso: string | null | undefined, locale: Locale = "en") {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function dateInput(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export const ORDER_STATUS_LABEL: Record<string, [string, string]> = {
  draft: ["Draft", "খসড়া"],
  open_for_bidding: ["Open for bidding", "বিডের জন্য খোলা"],
  bidding_closed: ["Bidding closed", "বিড বন্ধ"],
  assigned: ["Assigned", "অ্যাসাইন করা"],
  pickup_scheduled: ["Pickup scheduled", "পিকআপ নির্ধারিত"],
  picked_up: ["Picked up", "পিকআপ হয়েছে"],
  in_transit: ["In transit", "পরিবহনে"],
  delivered: ["Delivered", "ডেলিভারি হয়েছে"],
  completed: ["Completed", "সম্পন্ন"],
  cancelled: ["Cancelled", "বাতিল"],
  expired: ["Expired", "মেয়াদ শেষ"],
  disputed: ["Disputed", "বিরোধপূর্ণ"],
  failed_delivery: ["Failed delivery", "ডেলিভারি ব্যর্থ"],
};

export const BID_STATUS_LABEL: Record<string, [string, string]> = {
  active: ["Active", "সক্রিয়"],
  withdrawn: ["Withdrawn", "প্রত্যাহৃত"],
  expired: ["Expired", "মেয়াদ শেষ"],
  accepted: ["Accepted", "গৃহীত"],
  not_selected: ["Not selected", "নির্বাচিত হয়নি"],
  rejected: ["Rejected", "প্রত্যাখ্যাত"],
};

export const ACCOUNT_STATUS_LABEL: Record<string, [string, string]> = {
  pending_verification: ["Pending verification", "যাচাই বাকি"],
  under_review: ["Under review", "পর্যালোচনায়"],
  approved: ["Approved", "অনুমোদিত"],
  rejected: ["Rejected", "প্রত্যাখ্যাত"],
  suspended: ["Suspended", "স্থগিত"],
  deactivated: ["Deactivated", "নিষ্ক্রিয়"],
};

export function label(map: Record<string, [string, string]>, key: string, locale: Locale) {
  const pair = map[key];
  if (!pair) return key;
  return locale === "bn" ? pair[1] : pair[0];
}

export function statusTone(status: string) {
  if (["completed", "approved", "accepted", "success", "visible", "available"].includes(status)) return "green";
  if (["cancelled", "rejected", "suspended", "failed_delivery", "failed", "not_selected", "deactivated", "hidden"].includes(status)) return "red";
  if (["disputed", "pending_verification", "under_review", "pending", "expired", "bidding_closed", "withdrawn"].includes(status)) return "amber";
  return "blue";
}

export function safeImageMime(mime: string) {
  return ["image/jpeg", "image/png", "image/webp"].includes(mime);
}
export function safeDocMime(mime: string) {
  return ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(mime);
}
