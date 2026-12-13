import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { getSetting } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/forms";
import { contactAction } from "@/app/actions/auth";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  const phone = getSetting("contact_phone");
  const email = getSetting("contact_email");
  const address = getSetting(bn ? "contact_address_bn" : "contact_address_en");
  return (
    <main className="container-page py-10 sm:py-14">
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">{bn ? "যোগাযোগ করুন" : "Contact us"}</h1>
          <p className="mt-3 max-w-md text-slate-600">
            {bn ? "অ্যাকাউন্ট, অর্ডার বা পেমেন্ট নিয়ে সাহায্য দরকার হলে লিখুন।" : "Write to us if you need help with an account, an order or a payment."}
          </p>
          <ul className="mt-6 space-y-4 text-sm">
            <li className="flex gap-3"><Phone size={18} className="mt-0.5 text-sky-700" /> <span><span className="block text-xs text-slate-500">{bn ? "ফোন" : "Phone"}</span>{phone}</span></li>
            <li className="flex gap-3"><Mail size={18} className="mt-0.5 text-sky-700" /> <span><span className="block text-xs text-slate-500">{bn ? "ইমেইল" : "Email"}</span>{email}</span></li>
            <li className="flex gap-3"><MapPin size={18} className="mt-0.5 text-sky-700" /> <span><span className="block text-xs text-slate-500">{bn ? "ঠিকানা" : "Address"}</span>{address}</span></li>
          </ul>
        </div>
        <div className="card-pad">
          <ActionForm action={contactAction} locale={locale} successText={bn ? "বার্তা পাঠানো হয়েছে। আমরা শীঘ্রই উত্তর দেব।" : "Message sent. We will reply soon."}>
            
            <div className="space-y-4">
              <Field label={bn ? "নাম" : "Name"} name="name" required>
                <input id="name" name="name" className="input" required maxLength={120} />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
                <input id="email" name="email" type="email" className="input" required />
              </Field>
              <Field label={bn ? "বার্তা" : "Message"} name="message" required>
                <textarea id="message" name="message" className="input min-h-32" required maxLength={2000} />
              </Field>
              <SubmitButton pendingText={bn ? "পাঠানো হচ্ছে…" : "Sending…"}>{bn ? "পাঠান" : "Send message"}</SubmitButton>
            </div>
          
          </ActionForm>
        </div>
      </div>
    </main>
  );
}
