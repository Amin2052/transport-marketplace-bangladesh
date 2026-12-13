import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import { ResetForm } from "@/components/password-forms";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <main className="container-page flex min-h-[65vh] items-center py-10">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold text-navy-900">{bn ? "নতুন পাসওয়ার্ড দিন" : "Set a new password"}</h1>
        <div className="card-pad mt-6">
          <ResetForm locale={locale} token={token ?? ""} />
        </div>
      </div>
    </main>
  );
}
