import { NextResponse } from "next/server";
import { get } from "@/lib/db";

export async function GET() {
  try {
    const row = get<{ ok: number }>("SELECT 1 AS ok");
    return NextResponse.json({ ok: row?.ok === 1, db: "up", time: new Date().toISOString() });
  } catch (e: any) {
    return NextResponse.json({ ok: false, db: "down", error: e?.message ?? "unknown" }, { status: 500 });
  }
}
