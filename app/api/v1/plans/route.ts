import { NextResponse } from "next/server";
import { all } from "@/lib/db";

/** GET /api/v1/plans — public membership plans. */
export async function GET() {
  const plans = all<any>(
    `SELECT code, name_en, name_bn, price_bdt, yearly_price_bdt, duration_days, bid_limit, features_en, features_bn, featured_profile
     FROM subscription_plans WHERE active = 1 ORDER BY sort_order, price_bdt`);
  return NextResponse.json({ ok: true, currency: "BDT", data: plans });
}
