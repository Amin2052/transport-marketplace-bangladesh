import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { ACCOUNT_STATUS_LABEL, dt, label, statusTone } from "@/lib/format";
import { Badge, Empty, PageHeader, Pagination, StatusBadge } from "@/components/ui";
import { Flash } from "@/components/flash";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("admin");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const val = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = val("q");
  const role = val("role");
  const status = val("status");
  const page = Math.max(1, Number(val("page")) || 1);
  const perPage = 20;

  const where: string[] = ["u.role <> 'admin'"];
  const args: any[] = [];
  if (q) { where.push("(u.email LIKE ? OR u.phone LIKE ?)"); args.push(`%${q}%`, `%${q}%`); }
  if (role) { where.push("u.role = ?"); args.push(role); }
  if (status) { where.push("u.status = ?"); args.push(status); }
  const sqlWhere = `WHERE ${where.join(" AND ")}`;
  const total = all<any>(`SELECT COUNT(*) c FROM users u ${sqlWhere}`, ...args)[0]?.c ?? 0;
  const rows = all<any>(
    `SELECT u.*, sp.full_name seller_name, sp.company_name seller_company,
            tp.full_name transporter_name, tp.company_name transporter_company
     FROM users u
     LEFT JOIN seller_profiles sp ON sp.user_id = u.id
     LEFT JOIN transporter_profiles tp ON tp.user_id = u.id
     ${sqlWhere} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, ...args, perPage, (page - 1) * perPage);

  return (
    <div>
      <PageHeader
        title={bn ? "ইউজার ব্যবস্থাপনা" : "User management"}
        subtitle={bn ? "সেলার ও ট্রান্সপোর্টার খুঁজুন, যাচাই করুন, স্থগিত করুন।" : "Find, verify and suspend sellers and transporters."}
      />
      <Flash searchParams={searchParams} locale={locale} />

      <form method="get" className="card-pad mb-5 grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="q">{bn ? "ইমেইল বা ফোন" : "Email or phone"}</label>
          <input id="q" name="q" defaultValue={q} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="role">{bn ? "ভূমিকা" : "Role"}</label>
          <select id="role" name="role" defaultValue={role} className="input">
            <option value="">{bn ? "সব" : "All"}</option>
            <option value="seller">{bn ? "সেলার" : "Seller"}</option>
            <option value="transporter">{bn ? "ট্রান্সপোর্টার" : "Transporter"}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">{bn ? "স্ট্যাটাস" : "Status"}</label>
          <select id="status" name="status" defaultValue={status} className="input">
            <option value="">{bn ? "সব" : "All"}</option>
            <option value="pending_verification">pending verification</option>
            <option value="under_review">under review</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
            <option value="suspended">suspended</option>
            <option value="deactivated">deactivated</option>
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-4">
          <button className="btn-primary">{bn ? "খুঁজুন" : "Search"}</button>
          <a href="?" className="btn-outline">{bn ? "রিসেট" : "Reset"}</a>
        </div>
      </form>

      {rows.length === 0 ? <Empty title={bn ? "কোনো ইউজার পাওয়া যায়নি।" : "No users found."} /> : (
        <div className="table-wrap card p-2">
          <table className="tbl">
            <thead>
              <tr>
                <th>{bn ? "নাম" : "Name"}</th>
                <th>{bn ? "ভূমিকা" : "Role"}</th>
                <th>{bn ? "ইমেইল" : "Email"}</th>
                <th>{bn ? "ফোন" : "Phone"}</th>
                <th>{bn ? "যোগদান" : "Joined"}</th>
                <th>{bn ? "স্ট্যাটাস" : "Status"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <p className="font-medium">{u.seller_name ?? u.transporter_name ?? "—"}</p>
                    <p className="text-xs text-slate-500">{u.seller_company ?? u.transporter_company ?? ""}</p>
                  </td>
                  <td className="text-sm capitalize">{u.role}</td>
                  <td className="text-sm">{u.email}</td>
                  <td className="whitespace-nowrap text-sm">{u.phone}</td>
                  <td className="whitespace-nowrap text-sm">{dt(u.created_at, locale)}</td>
                  <td><StatusBadge status={u.status} /></td>
                  <td className="text-right"><Link href={`/admin/users/${u.id}`} className="btn-outline btn-sm">{bn ? "খুলুন" : "Open"}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} total={total} perPage={perPage} basePath="/admin/users" query={{ q, role, status }} />
    </div>
  );
}
