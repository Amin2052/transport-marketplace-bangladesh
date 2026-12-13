import Link from "next/link";
import { getLocale } from "@/lib/locale";

export default async function NotFound() {
  const bn = (await getLocale()) === "bn";
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4">
      <div className="max-w-md text-center">
        <p className="text-5xl font-bold text-navy-900">404</p>
        <h1 className="mt-3 text-xl font-semibold text-navy-900">{bn ? "পাতাটি পাওয়া যায়নি" : "Page not found"}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {bn ? "লিংকটি ভুল হতে পারে, অথবা রেকর্ডটি মুছে ফেলা হয়েছে।" : "The link may be wrong, or the record was removed."}
        </p>
        <Link href="/" className="btn-primary mt-5">{bn ? "হোমে ফিরুন" : "Back to home"}</Link>
      </div>
    </main>
  );
}
