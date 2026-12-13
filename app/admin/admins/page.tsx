import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { dt } from "@/lib/format";
import { ActionForm, InlineForm, SubmitButton } from "@/components/forms";
import { createAdminAction, deactivateAdminAction } from "@/app/actions/admin";
import { Badge, CardPad, Empty, Field, PageHeader } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function AdminsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const admins = all<any>("SELECT * FROM users WHERE role = 'admin' ORDER BY created_at ASC");

  return (
    <div>
      <PageHeader
        title={bn ? "অ্যাডমিন ও অনুমতি" : "Admins and permissions"}
        subtitle={bn ? "নতুন অ্যাডমিন তৈরি করুন। প্রতিটি অ্যাডমিনের কাজ অডিট লগে থাকে।" : "Create admins. Every admin action is recorded in the audit log."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <CardPad>
          <h2 className="section-title">{bn ? "অ্যাডমিন তালিকা" : "Admin accounts"}</h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {admins.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium">{a.email} {a.id === me.id ? <span className="text-xs text-slate-500">({bn ? "আপনি" : "you"})</span> : null}</p>
                  <p className="text-xs text-slate-500">
                    {bn ? "যোগদান" : "Joined"} {dt(a.created_at, locale)} · {a.is_primary_admin ? (bn ? "প্রাথমিক" : "primary") : (bn ? "সাধারণ" : "standard")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={a.status === "approved" ? "green" : "red"}>{a.status}</Badge>
                  {a.id !== me.id && a.status === "approved" ? (
                    <InlineForm action={deactivateAdminAction} confirm={bn ? "এই অ্যাডমিন নিষ্ক্রিয় করবেন?" : "Deactivate this admin?"}>
                      <input type="hidden" name="user_id" value={a.id} />
                      <button className="btn-ghost btn-sm text-red-700">{bn ? "নিষ্ক্রিয়" : "Deactivate"}</button>
                    </InlineForm>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            {bn
              ? "বর্তমানে সব অ্যাডমিনের পূর্ণ অনুমতি আছে; কাজের ধরন আলাদা করতে চাইলে ভবিষ্যতে স্কোপ যোগ করা যাবে।"
              : "All admins currently have full permissions; finer scopes can be added later if needed."}
          </p>
        </CardPad>

        <CardPad>
          <h2 className="section-title">{bn ? "নতুন অ্যাডমিন" : "Add an admin"}</h2>
          <ActionForm action={createAdminAction} locale={locale} className="mt-3">
            
            <div className="space-y-3">
              <Field label={bn ? "নাম" : "Name"} name="name" required>
                <input id="name" name="name" className="input" required maxLength={120} />
              </Field>
              <Field label={bn ? "ইমেইল" : "Email"} name="email" required>
                <input id="email" name="email" type="email" className="input" required />
              </Field>
              <Field label={bn ? "মোবাইল" : "Mobile"} name="phone" required>
                <input id="phone" name="phone" className="input" required inputMode="tel" />
              </Field>
              <Field label={bn ? "পাসওয়ার্ড" : "Password"} name="password" required hint={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"}>
                <input id="password" name="password" type="password" className="input" required minLength={8} />
              </Field>
              <SubmitButton className="btn-primary w-full">{bn ? "অ্যাডমিন তৈরি" : "Create admin"}</SubmitButton>
            </div>
          
          </ActionForm>
        </CardPad>
      </div>
    </div>
  );
}
