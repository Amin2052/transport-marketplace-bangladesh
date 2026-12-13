import { NextResponse } from "next/server";
import { getCurrentUser, requireApiRole } from "@/lib/auth";
import { get, run, addLog } from "@/lib/db";
import { readStoredFile } from "@/lib/files";

const ADMIN_DOC_KINDS = new Set(["seller_nid", "nid_front", "nid_back", "trade_license", "vehicle_registration"]);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const file = get<any>("SELECT * FROM files WHERE id = ?", id);
  if (!file) return new NextResponse("Not found", { status: 404 });

  const isOwner = file.owner_id === user.id;
  const isAdmin = user.role === "admin";

  if (!isOwner && !isAdmin) {
    if (file.visibility !== "marketplace") return new NextResponse("Not found", { status: 404 });
    if (user.status !== "approved") return new NextResponse("Forbidden", { status: 403 });
    // Product images belong to an order; only approved marketplace users may view them.
    if (user.role === "transporter") {
      const linked = get<any>(
        `SELECT o.id FROM order_images oi JOIN transport_orders o ON o.id = oi.order_id WHERE oi.file_id = ?`, id);
      if (linked) {
        const hasBid = get("SELECT 1 FROM bids WHERE order_id = ? AND transporter_id = ?", linked.id, user.id);
        const eligible = get(
          "SELECT 1 FROM transport_orders o WHERE o.id = ? AND o.status IN ('open_for_bidding','bidding_closed','assigned')", linked.id);
        if (!hasBid && !eligible) return new NextResponse("Forbidden", { status: 403 });
      }
    }
  }

  if (isAdmin && !isOwner) {
    const doc = get<any>("SELECT id, owner_id, kind FROM verification_documents WHERE file_id = ?", id);
    if (doc) {
      try {
        await requireApiRole("admin");
      } catch {
        return new NextResponse("Forbidden", { status: 403 });
      }
      addLog(user.id, "private_document_viewed", "verification_document", doc.id, "Document opened in admin panel", { fileId: id });
    }
  }

  const stored = await readStoredFile(id);
  if (!stored) return new NextResponse("Not found", { status: 404 });
  const safeName = encodeURIComponent(file.original_name).replace(/['()]/g, escape);
  return new NextResponse(new Uint8Array(stored.buf), {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(stored.buf.length),
      "Content-Disposition": `inline; filename*=UTF-8''${safeName}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
