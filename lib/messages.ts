export const ERR_TEXT: Record<string, [string, string]> = {
  required: ["Please fill in all required fields.", "সব আবশ্যক ঘর পূরণ করুন।"],
  invalid: ["Some information is not valid. Check and try again.", "কিছু তথ্য সঠিক নয়। যাচাই করে আবার চেষ্টা করুন।"],
  email_taken: ["This email is already registered.", "এই ইমেইল আগে থেকেই নিবন্ধিত।"],
  phone_taken: ["This mobile number is already registered.", "এই মোবাইল নম্বর আগে থেকেই নিবন্ধিত।"],
  bad_credentials: ["Email or password is wrong.", "ইমেইল বা পাসওয়ার্ড ভুল।"],
  rate_limited: ["Too many attempts. Wait a few minutes.", "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ অপেক্ষা করুন।"],
  not_approved: ["Your account is not approved yet, or it is suspended.", "আপনার অ্যাকাউন্ট অনুমোদিত নয়, অথবা স্থগিত।"],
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
  files_exist: ["You already submitted documents. Contact support to replace them.", "আপনি ইতিমধ্যে কাগজপত্র জমা দিয়েছেন।"],
  conflict: ["A conflicting change happened. Refresh and try again.", "একই সময়ে অন্য পরিবর্তন হয়েছে। রিফ্রেশ করে আবার চেষ্টা করুন।"],
  invalid_signature: ["The payment signature is not valid.", "পেমেন্ট সিগনেচার সঠিক নয়।"],
};

export const OK_TEXT: Record<string, [string, string]> = {
  order_published: ["Order published. Eligible transporters were notified.", "অর্ডার প্রকাশিত হয়েছে। যোগ্য ট্রান্সপোর্টারদের জানানো হয়েছে।"],
  draft_saved: ["Draft saved.", "খসড়া সেভ হয়েছে।"],
  order_updated: ["Order updated.", "অর্ডার হালনাগাদ হয়েছে।"],
  order_cancelled: ["Order cancelled.", "অর্ডার বাতিল হয়েছে।"],
  order_completed: ["Delivery confirmed. Order completed.", "ডেলিভারি নিশ্চিত হয়েছে। অর্ডার সম্পন্ন।"],
  bid_accepted: ["Bid accepted. Other bids are closed.", "বিড গৃহীত হয়েছে। অন্য বিডগুলো বন্ধ হয়েছে।"],
  bid_rejected: ["Bid declined.", "বিড প্রত্যাখ্যাত হয়েছে।"],
  bid_submitted: ["Bid submitted.", "বিড জমা হয়েছে।"],
  bid_updated: ["Bid updated.", "বিড হালনাগাদ হয়েছে।"],
  bid_withdrawn: ["Bid withdrawn.", "বিড প্রত্যাহার হয়েছে।"],
  pickup_scheduled: ["Pickup scheduled.", "পিকআপ নির্ধারিত হয়েছে।"],
  pickup_confirmed: ["Pickup confirmed.", "পিকআপ নিশ্চিত হয়েছে।"],
  in_transit: ["Transport started.", "পরিবহন শুরু হয়েছে।"],
  delivered: ["Delivery submitted. The seller must confirm.", "ডেলিভারি জমা হয়েছে। সেলারকে নিশ্চিত করতে হবে।"],
  failed_reported: ["Delivery failure reported to admin.", "ডেলিভারি ব্যর্থতা অ্যাডমিনকে জানানো হয়েছে।"],
  dispute_opened: ["Dispute opened. Admin will review it.", "বিরোধ খোলা হয়েছে। অ্যাডমিন পর্যালোচনা করবেন।"],
  review_saved: ["Thank you, your review is saved.", "ধন্যবাদ, আপনার রিভিউ সেভ হয়েছে।"],
  membership_granted: ["Membership granted.", "মেম্বারশিপ দেওয়া হয়েছে।"],
  membership_cancelled: ["Membership cancelled.", "মেম্বারশিপ বাতিল হয়েছে।"],
  vehicle_updated: ["Vehicle updated.", "গাড়ি হালনাগাদ হয়েছে।"],
  vehicle_deleted: ["Vehicle removed.", "গাড়ি মুছে ফেলা হয়েছে।"],
  vehicle_approved: ["Vehicle approved.", "গাড়ি অনুমোদিত।"],
  vehicle_rejected: ["Vehicle rejected.", "গাড়ি প্রত্যাখ্যাত।"],
  document_approved: ["Document approved.", "কাগজ অনুমোদিত।"],
  document_rejected: ["Document rejected.", "কাগজ প্রত্যাখ্যাত।"],
  account_approved: ["Account approved and the user was notified.", "অ্যাকাউন্ট অনুমোদিত এবং ইউজারকে জানানো হয়েছে।"],
  account_rejected: ["Account rejected with a reason.", "কারণসহ অ্যাকাউন্ট প্রত্যাখ্যাত।"],
  account_suspended: ["Account suspended.", "অ্যাকাউন্ট স্থগিত।"],
  account_reactivated: ["Account reactivated.", "অ্যাকাউন্ট পুনরায় সক্রিয়।"],
  dispute_resolved: ["Dispute resolved.", "বিরোধ নিষ্পত্তি হয়েছে।"],
  dispute_rejected: ["Dispute rejected.", "বিরোধ প্রত্যাখ্যাত।"],
  dispute_under_review: ["Dispute marked under review.", "বিরোধ পর্যালোচনায় চিহ্নিত।"],
  saved: ["Saved.", "সেভ হয়েছে।"],
  message_sent: ["Message sent.", "বার্তা পাঠানো হয়েছে।"],
  reset_done: ["Password changed. Please log in.", "পাসওয়ার্ড পরিবর্তন হয়েছে। লগইন করুন।"],
  bidding_reopened: ["Bidding reopened and bidders notified.", "বিড আবার খোলা হয়েছে এবং বিডারদের জানানো হয়েছে।"],
};

export function errText(code: string | undefined, locale: "en" | "bn") {
  if (!code) return null;
  const pair = ERR_TEXT[code];
  return pair ? (locale === "bn" ? pair[1] : pair[0]) : code;
}
export function okText(code: string | undefined, locale: "en" | "bn") {
  if (!code) return null;
  const pair = OK_TEXT[code];
  return pair ? (locale === "bn" ? pair[1] : pair[0]) : code.replaceAll("_", " ");
}
