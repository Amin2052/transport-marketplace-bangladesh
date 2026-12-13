import { NextResponse } from "next/server";
import { get, run } from "@/lib/db";
import { notify } from "@/lib/notify";
import { settleTransaction } from "@/lib/subscriptions";
import { rateLimit } from "@/lib/auth";

/**
 * Server-to-server payment callback.
 * Every callback is verified with an HMAC signature and settled idempotently.
 */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(`paycb:${ip}`, 60, 60).ok) {
    return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429 });
  }

  let payload: any;
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) payload = await request.json();
    else {
      const fd = await request.formData();
      payload = Object.fromEntries(fd.entries());
    }
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_REQUEST" }, { status: 400 });
  }

  const txnRef = String(payload.txn_ref ?? payload.tran_id ?? "");
  const status = String(payload.status ?? "").toLowerCase();
  const amount = Number(payload.amount ?? 0);
  const signature = String(payload.signature ?? "");
  const gatewayRef = String(payload.gateway_ref ?? payload.bank_tran_id ?? "");
  if (!txnRef || !["success", "failed"].includes(status) || !signature) {
    return NextResponse.json({ ok: false, error: "BAD_REQUEST" }, { status: 400 });
  }

  const result = settleTransaction({
    txnRef,
    status: status as "success" | "failed",
    amount,
    signature,
    gatewayRef,
    failureReason: payload.failure_reason ? String(payload.failure_reason) : undefined,
  });

  if (!result.ok) {
    const txn = get<any>("SELECT transporter_id FROM subscription_transactions WHERE txn_ref = ?", txnRef);
    if (txn) {
      notify([txn.transporter_id], {
        type: "payment_failed", titleEn: `Payment verification failed (${result.error}).`,
        titleBn: `পেমেন্ট যাচাই ব্যর্থ (${result.error})।`, link: "/transporter/payments",
      });
    }
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  const txn = get<any>("SELECT * FROM subscription_transactions WHERE txn_ref = ?", txnRef);
  if (txn && result.subscriptionActivated) {
    const plan = get<any>("SELECT name_en,name_bn FROM subscription_plans WHERE id = ?", txn.plan_id);
    notify([txn.transporter_id], {
      type: "payment_success",
      titleEn: `Payment received. Your ${plan?.name_en ?? ""} plan is active.`,
      titleBn: `পেমেন্ট পাওয়া গেছে। আপনার ${plan?.name_bn ?? ""} প্ল্যান চালু হয়েছে।`,
      link: "/transporter/membership",
    });
    run("UPDATE subscription_transactions SET gateway_ref = COALESCE(gateway_ref, ?) WHERE id = ?", gatewayRef || null, txn.id);
  }

  return NextResponse.json({ ok: true, activated: result.subscriptionActivated });
}

export async function GET() {
  return NextResponse.json({ ok: false, error: "METHOD_NOT_ALLOWED" }, { status: 405 });
}
