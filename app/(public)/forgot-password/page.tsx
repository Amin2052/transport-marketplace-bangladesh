import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { ForgotForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <main className="container-page flex min-h-[65vh] items-center py-10">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold text-navy-900">{bn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot your password?"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {bn ? "অ্যাকাউন্টের ইমেইল দিন। রিসেট লিংক তৈরি হবে।" : "Enter your account email. A reset link will be created."}
        </p>
        <div className="card-pad mt-6">
          <ForgotForm locale={locale} />
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="font-medium text-sky-700 hover:underline">{bn ? "লগইনে ফিরুন" : "Back to login"}</Link>
        </p>
      </div>
    </main>
  );
}
