import { NextResponse } from "next/server";
import { all } from "@/lib/db";

/**
 * GET /api/v1/locations
 * Public reference data: Bangladesh division/district/upazila hierarchy.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const district = url.searchParams.get("district");
  const rows = all<any>(
    `SELECT division, division_bn, district, district_bn, upazila, upazila_bn FROM locations
     WHERE active = 1 ${district ? "AND district = ?" : ""} ORDER BY division, district, upazila`,
    ...(district ? [district] : []));
  return NextResponse.json({ ok: true, data: rows, count: rows.length });
}
