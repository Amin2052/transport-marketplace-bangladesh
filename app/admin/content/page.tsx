import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { Badge, CardPad, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";
import { deleteFaqAction, saveContentAction, saveFaqAction } from "@/app/actions/admin";

export default async function ContentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const pages = all<any>("SELECT * FROM content_pages ORDER BY slug");
  const faqs = all<any>("SELECT * FROM faqs ORDER BY sort_order, question_en");

  return (
    <div>
      <PageHeader
        title={bn ? "ওয়েবসাইট কনটেন্ট" : "Website content"}
        subtitle={bn ? "পাবলিক পাতার লেখা ও সাধারণ প্রশ্ন সম্পাদনা করুন।" : "Edit public page text and frequently asked questions."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="space-y-5">
        {pages.map((p) => (
          <CardPad key={p.slug}>
            <details>
              <summary className="cursor-pointer font-semibold text-navy-900">
                {bn ? p.title_bn : p.title_en} <span className="text-xs font-normal text-slate-500">/{p.slug}</span>
              </summary>
              <form action={saveContentAction} className="mt-3 space-y-3">
                <input type="hidden" name="slug" value={p.slug} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor={`t-en-${p.slug}`}>Title (EN)</label>
                    <input id={`t-en-${p.slug}`} name="title_en" className="input" defaultValue={p.title_en} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`t-bn-${p.slug}`}>শিরোনাম (বাংলা)</label>
                    <input id={`t-bn-${p.slug}`} name="title_bn" className="input" defaultValue={p.title_bn} />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor={`b-en-${p.slug}`}>Body (EN)</label>
                  <textarea id={`b-en-${p.slug}`} name="body_en" className="input min-h-32" defaultValue={p.body_en} />
                </div>
                <div>
                  <label className="label" htmlFor={`b-bn-${p.slug}`}>বিবরণ (বাংলা)</label>
                  <textarea id={`b-bn-${p.slug}`} name="body_bn" className="input min-h-32" defaultValue={p.body_bn} />
                </div>
                <button className="btn-primary">{bn ? "সেভ" : "Save page"}</button>
              </form>
            </details>
          </CardPad>
        ))}

        <CardPad>
          <h2 className="section-title">{bn ? "সাধারণ প্রশ্ন (FAQ)" : "FAQ entries"}</h2>
          <ul className="mt-3 space-y-2">
            {faqs.map((f) => (
              <li key={f.id} className="rounded-lg border border-slate-200 p-3">
                <details>
                  <summary className="cursor-pointer text-sm font-medium">
                    {bn ? f.question_bn : f.question_en}{" "}
                    <Badge tone={f.active ? "green" : "slate"}>{f.active ? "on" : "off"}</Badge>
                  </summary>
                  <form action={saveFaqAction} className="mt-2 grid gap-2">
                    <input type="hidden" name="id" value={f.id} />
                    <input name="question_en" className="input" defaultValue={f.question_en} required />
                    <input name="question_bn" className="input" defaultValue={f.question_bn} required />
                    <textarea name="answer_en" className="input min-h-16" defaultValue={f.answer_en} required />
                    <textarea name="answer_bn" className="input min-h-16" defaultValue={f.answer_bn} required />
                    <div className="flex flex-wrap items-center gap-3">
                      <input name="sort_order" type="number" className="input w-24" defaultValue={f.sort_order} />
                      <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="active" value="1" defaultChecked={!!f.active} className="h-4 w-4 rounded border-slate-300" /> active</label>
                      <button className="btn-outline btn-sm">{bn ? "সেভ" : "Save"}</button>
                    </div>
                  </form>
                  <form action={deleteFaqAction} className="mt-2">
                    <input type="hidden" name="id" value={f.id} />
                    <button className="text-xs text-red-700 hover:underline">{bn ? "মুছুন" : "Delete"}</button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
          <h3 className="mt-5 text-sm font-semibold text-navy-900">{bn ? "নতুন প্রশ্ন" : "New FAQ"}</h3>
          <form action={saveFaqAction} className="mt-2 grid gap-2">
            <input name="question_en" className="input" placeholder="Question (EN)" required />
            <input name="question_bn" className="input" placeholder="প্রশ্ন (বাংলা)" required />
            <textarea name="answer_en" className="input min-h-16" placeholder="Answer (EN)" required />
            <textarea name="answer_bn" className="input min-h-16" placeholder="উত্তর (বাংলা)" required />
            <div className="flex items-center gap-2">
              <input name="sort_order" type="number" className="input w-24" defaultValue={faqs.length} />
              <button className="btn-primary">{bn ? "যোগ করুন" : "Add FAQ"}</button>
            </div>
          </form>
        </CardPad>
      </div>
    </div>
  );
}
