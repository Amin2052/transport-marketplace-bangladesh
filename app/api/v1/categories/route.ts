import { NextResponse } from "next/server";
import { all } from "@/lib/db";

/** GET /api/v1/categories — active product categories (id, English and Bangla names). */
export async function GET() {
  const categories = all<any>("SELECT id, name_en, name_bn, sort_order FROM product_categories WHERE active = 1 ORDER BY sort_order, name_en");
  const vehicleTypes = all<any>("SELECT id, name_en, name_bn, sort_order FROM vehicle_types WHERE active = 1 ORDER BY sort_order, name_en");
  return NextResponse.json({ ok: true, data: { categories, vehicle_types: vehicleTypes } });
}
