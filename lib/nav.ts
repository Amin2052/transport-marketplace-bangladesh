import "server-only";
import { redirect } from "next/navigation";

export type FormState = { error?: string; message?: string; fieldErrors?: Record<string, string> } | null;

export function withQuery(path: string, params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

export function back(path: string, key: "ok" | "err", value: string, extra?: Record<string, string>): never {
  redirect(withQuery(path, { [key]: value, ...(extra ?? {}) }));
}

export function errText(code: string | undefined, locale: "en" | "bn") {
  if (!code) return null;
  const map: Record<string, [string, string]> = {
    required: ["Please fill in all required fields.", "সব আবশ্যক ঘর পূরণ করুন।"],
    invalid: ["Some information is not valid. Check and try again.", "কিছু তথ্য সঠিক নয়। যাচাই করে আবার চেষ্টা করুন।"],
    email_taken: ["This email is already registered.", "এই ইমেইল আগে থেকেই নিবন্ধিত।"],
    phone_taken: ["This mobile number is already registered.", "এই মোবাইল নম্বর আগে থেকেই নিবন্ধিত।"],
    bad_credentials: ["Email or password is wrong.", "ইমেইল বা পাসওয়ার্ড ভুল।"],
    rate_limited: ["Too many attempts. Wait a few minutes.", "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ অপেক্ষা করুন।"],
    not_approved: ["Your account is not approved yet.", "আপনার অ্যাকাউন্ট এখনো অনুমোদিত নয়।"],
    unauthorized: ["You are not allowed to do that.", "আপনি এটি করার অনুমতি রাখেন না।"],
    not_found: ["The record was not found.", "রেকর্ডটি পাওয়া যায়নি।"],
    invalid_state: ["This action is not allowed in the current state.", "বর্তমান অবস্থায় এই কাজটি করা যাবে না।"],
    bid_closed: ["Bidding for this order is closed.", "এই অর্ডারের বিড বন্ধ।"],
    bid_exists: ["You already have an active bid on this order.", "এই অর্ডারে আপনার একটি সক্রিয় বিড আছে।"],
    not_eligible: ["You are not eligible to bid on this order.", "আপনি এই অর্ডারে বিড করার যোগ্য নন।"],
    bid_limit: ["Your monthly bid limit is used up. Upgrade your plan.", "মাসিক বিড সীমা শেষ। প্ল্যান আপগ্রেড করুন।"],
    deadline_passed: ["The deadline has passed.", "শেষ সময় পেরিয়ে গেছে।"],
    file_type: ["That file type is not allowed.", "এই ফাইল ধরনটি অনুমোদিত নয়।"],
    file_size: ["The file is too large.", "ফাইলটি অনেক বড়।"],
    file_content: ["The file content does not match its type.", "ফাইলের ভেতরের তথ্য ধরনের সাথে মেলে না।"],
    duplicate: ["This entry already exists.", "এই এন্ট্রি আগে থেকেই আছে।"],
    otp_invalid: ["The code is wrong or expired.", "কোডটি ভুল অথবা মেয়াদোত্তীর্ণ।"],
    accepted: ["Another bid was already accepted for this order.", "এই অর্ডারে অন্য একটি বিড ইতিমধ্যে গৃহীত হয়েছে।"],
    no_bids: ["No bids to compare yet.", "তুলনা করার মতো বিড এখনো নেই।"],
    payment_invalid: ["Payment verification failed.", "পেমেন্ট যাচাই ব্যর্থ হয়েছে।"],
    files_exist: ["You have already submitted documents. Contact support to replace them.", "আপনি ইতিমধ্যে কাগজপত্র জমা দিয়েছেন। পরিবর্তনের জন্য সাপোর্টে যোগাযোগ করুন।"],
    conflict: ["A conflicting change happened. Refresh and try again.", "একই সময়ে অন্য পরিবর্তন হয়েছে। রিফ্রেশ করে আবার চেষ্টা করুন।"],
  };
  const pair = map[code];
  if (!pair) return locale === "bn" ? code : code;
  return locale === "bn" ? pair[1] : pair[0];
}
