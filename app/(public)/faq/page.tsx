import type { Metadata } from "next";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { Empty } from "@/components/ui";

export const metadata: Metadata = { title: "FAQ" };

export default async function FaqPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  let faqs: any[] = [];
  try {
    faqs = all<any>("SELECT * FROM faqs WHERE active=1 ORDER BY sort_order");
  } catch { /* first boot */ }

  return (
    <main className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900">{bn ? "সাধারণ প্রশ্ন" : "Frequently asked questions"}</h1>
        <p className="mt-2 text-slate-600">{bn ? "উত্তর না পেলে যোগাযোগ করুন।" : "If your question is not here, contact us."}</p>
        <div className="mt-6 space-y-3">
          {faqs.length === 0 ? <Empty title={bn ? "এখনো কোনো প্রশ্ন যোগ করা হয়নি।" : "No questions added yet."} /> : null}
          {faqs.map((f) => (
            <details key={f.id} className="card group p-4 sm:p-5">
              <summary className="cursor-pointer list-none pr-6 font-semibold text-navy-900 marker:hidden">
                {bn ? f.question_bn : f.question_en}
                <span className="float-right text-sky-600 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{bn ? f.answer_bn : f.answer_en}</p>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
