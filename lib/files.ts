import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { UPLOAD_DIR, run, get, newId } from "./db";
import { safeDocMime, safeImageMime } from "./format";

const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_DOC = 8 * 1024 * 1024;

export type StoredFile = { id: string; original_name: string; mime: string; size: number; visibility: string };

export async function saveUpload(
  file: File | null | undefined,
  ownerId: string,
  opts: { kind?: "image" | "document"; visibility?: "private" | "marketplace" } = {},
): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const kind = opts.kind ?? "document";
  const allowed = kind === "image" ? safeImageMime : safeDocMime;
  const max = kind === "image" ? MAX_IMAGE : MAX_DOC;
  if (file.size > max) throw new Error("FILE_TOO_LARGE");
  if (!allowed(file.type)) throw new Error("FILE_TYPE_NOT_ALLOWED");

  // Magic-byte sanity check so a renamed executable cannot pass.
  const buf = Buffer.from(await file.arrayBuffer());
  const sig = buf.subarray(0, 8);
  const isPng = sig[0] === 0x89 && sig[1] === 0x50 && sig[2] === 0x4e && sig[3] === 0x47;
  const isJpg = sig[0] === 0xff && sig[1] === 0xd8;
  const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  const isPdf = buf.subarray(0, 4).toString() === "%PDF";
  if (!(isPng || isJpg || isWebp || isPdf)) throw new Error("FILE_CONTENT_MISMATCH");
  if (kind === "image" && isPdf) throw new Error("FILE_TYPE_NOT_ALLOWED");

  const ext = file.type === "application/pdf" ? ".pdf" : file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : ".jpg";
  const id = newId();
  const rel = path.join(id.slice(0, 2), id + ext);
  const abs = path.join(UPLOAD_DIR, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, buf);
  run(
    "INSERT INTO files (id,owner_id,original_name,mime,size,storage_path,visibility) VALUES (?,?,?,?,?,?,?)",
    id, ownerId, file.name.slice(0, 200), file.type, file.size, rel, opts.visibility ?? "private",
  );
  return id;
}

export async function readStoredFile(id: string): Promise<{ buf: Buffer; file: StoredFile } | null> {
  const f = get<StoredFile & { storage_path: string }>("SELECT * FROM files WHERE id = ?", id);
  if (!f) return null;
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, f.storage_path));
    return { buf, file: f };
  } catch {
    return null;
  }
}

export function fileMeta(id: string | null | undefined) {
  if (!id) return null;
  return get<StoredFile>("SELECT id,original_name,mime,size,visibility FROM files WHERE id = ?", id) ?? null;
}

export function signedPath(id: string) {
  return "/api/files/" + id;
}

/** Only used to give uploads unguessable URLs; access is still checked per request. */
export function accessTokenFor(id: string, ownerId: string) {
  const secret = process.env.FILE_TOKEN_SECRET || "dev-file-token";
  return crypto.createHmac("sha256", secret).update(`${id}:${ownerId}`).digest("hex").slice(0, 24);
}
