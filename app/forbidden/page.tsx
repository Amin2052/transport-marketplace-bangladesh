import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getCurrentUser, homeFor } from "@/lib/auth";

export default async function ForbiddenPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  const user = await getCurrentUser();
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600"><ShieldAlert size={26} /></span>
        <h1 className="mt-4 text-2xl font-bold text-navy-900">{bn ? "প্রবেশ অনুমতি নেই" : "Access denied"}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {bn
            ? "এই পাতা আপনার অ্যাকাউন্টের জন্য নয়। অনুমতি সার্ভারে যাচাই করা হয়।"
            : "This page is not for your account. Permissions are checked on the server."}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href={user ? homeFor(user.role) : "/login"} className="btn-primary">
            {user ? (bn ? "আমার ড্যাশবোর্ড" : "My dashboard") : (bn ? "লগইন" : "Log in")}
          </Link>
          <Link href="/" className="btn-outline">{bn ? "হোম" : "Home"}</Link>
        </div>
      </div>
    </main>
  );
}
