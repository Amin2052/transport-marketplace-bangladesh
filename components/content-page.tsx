import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { get } from "@/lib/db";
import { CardPad } from "@/components/ui";

export async function DbContentPage({ slug }: { slug: string }) {
  const locale = await getLocale();
  const page = get<any>("SELECT * FROM content_pages WHERE slug = ?", slug);
  if (!page) notFound();
  const title = locale === "bn" ? page.title_bn : page.title_en;
  const body = locale === "bn" ? page.body_bn : page.body_en;
  return (
    <main className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900">{title}</h1>
        <CardPad className="mt-6">
          <div className="prose-tm">
            {body.split(/\n{2,}/).map((p: string, i: number) => <p key={i}>{p}</p>)}
          </div>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">
            Last updated: {new Date(page.updated_at).toLocaleDateString(locale === "bn" ? "bn-BD" : "en-GB")}
          </p>
        </CardPad>
      </div>
    </main>
  );
}
