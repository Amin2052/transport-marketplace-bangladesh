import { Alert } from "./ui";
import { errText, okText } from "@/lib/messages";

export async function Flash({
  searchParams, locale,
}: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: "en" | "bn" }) {
  const sp = await searchParams;
  const ok = typeof sp.ok === "string" ? sp.ok : undefined;
  const err = typeof sp.err === "string" ? sp.err : undefined;
  if (!ok && !err) return null;
  return (
    <div className="mb-4">
      {ok ? <Alert tone="success">{okText(ok, locale)}</Alert> : null}
      {err ? <Alert tone="error">{errText(err, locale)}</Alert> : null}
    </div>
  );
}
