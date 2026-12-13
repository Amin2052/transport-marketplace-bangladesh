"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireApiRole } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { notify } from "@/lib/notify";
import { signCallback } from "@/lib/subscriptions";

function s(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}

/**
 * Sandbox checkout. The signature is created on the server with the gateway
 * secret, then posted to the real callback endpoint, which verifies it again.
 * A live gateway (SSLCommerz / bKash) replaces this page's redirect only.
 */
export async function sandboxPayAction(fd: FormData) {
  const user = await requireApiRole("transporter");
  const txnRef = s(fd, "txn_ref");
  const outcome = s(fd, "outcome") === "fail" ? "failed" : "success";
  const txn = get<any>("SELECT * FROM subscription_transactions WHERE txn_ref = ? AND transporter_id = ?", txnRef, user.id);
  if (!txn) redirect("/transporter/membership?err=not_found");
  if (txn.status === "success") redirect("/transporter/payments?ok=saved");
  if (txn.status === "failed") redirect("/transporter/payments?err=invalid_state");

  const signature = signCallback(txnRef, outcome, Number(txn.amount));
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("host") ?? "localhost:3000";
  const gatewayRef = `SBX-${txnRef.split("-")[1] ?? "0"}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  let ok = false;
  try {
    const res = await fetch(`${proto}://${host}/api/v1/payments/callback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        txn_ref: txnRef,
        status: outcome,
        amount: Number(txn.amount),
        signature,
        gateway_ref: gatewayRef,
        failure_reason: outcome === "failed" ? "Declined in sandbox checkout" : undefined,
      }),
      cache: "no-store",
    });
    const body = await res.json();
    ok = res.ok && body?.ok === true;
  } catch {
    ok = false;
  }

  if (!ok) {
    run("UPDATE subscription_transactions SET status = 'failed', failure_reason = ? WHERE txn_ref = ? AND status = 'pending'",
      "Gateway callback could not be verified", txnRef);
    notify([user.id], {
      type: "payment_failed", titleEn: "Your payment could not be verified.",
      titleBn: "আপনার পেমেন্ট যাচাই করা যায়নি।", link: "/transporter/payments",
    });
    redirect("/transporter/payments?err=payment_invalid");
  }
  redirect("/transporter/payments?ok=payment_success");
}
