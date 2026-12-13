import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/forms";
import { loginAction } from "@/app/actions/auth";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.status === "approved" ? homeFor(user.role) : "/verify");
  const locale = await getLocale();
  const bn = locale === "bn";

  return (
    <main className="container-page flex min-h-[70vh] items-center py-10">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold text-navy-900 sm:text-3xl">{bn ? "লগইন" : "Log in"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {bn ? "সেলার, ট্রান্সপোর্টার বা অ্যাডমিন অ্যাকাউন্ট।" : "Seller, transporter or admin account."}
        </p>
        <div className="card-pad mt-6">
          <ActionForm action={loginAction} locale={locale}>
            
            <div className="space-y-4">
              <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
                <input id="email" name="email" type="email" autoComplete="email" className="input" required />
              </Field>
              <Field label={bn ? "পাসওয়ার্ড" : "Password"} name="password" required>
                <input id="password" name="password" type="password" autoComplete="current-password" className="input" required />
              </Field>
              <div className="flex items-center justify-between text-sm">
                <Link href="/forgot-password" className="font-medium text-sky-700 hover:underline">
                  {bn ? "পাসওয়ার্ড ভুলে গেছেন?" : "Forgot password?"}
                </Link>
              </div>
              <SubmitButton className="btn-primary w-full">{bn ? "লগইন" : "Log in"}</SubmitButton>
            </div>
          
          </ActionForm>
        </div>
        <p className="mt-4 text-center text-sm text-slate-600">
          {bn ? "অ্যাকাউন্ট নেই?" : "No account yet?"}{" "}
          <Link href="/register/seller" className="font-semibold text-sky-700 hover:underline">{bn ? "সেলার" : "Seller"}</Link>
          {" · "}
          <Link href="/register/transporter" className="font-semibold text-sky-700 hover:underline">{bn ? "ট্রান্সপোর্টার" : "Transporter"}</Link>
        </p>
      </div>
    </main>
  );
}
