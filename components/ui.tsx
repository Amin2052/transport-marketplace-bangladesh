import type { ReactNode } from "react";
import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { dtt, label, statusTone, ACCOUNT_STATUS_LABEL } from "@/lib/format";
import { Badge, Alert, Field } from "./field";

export { Badge, Alert, Field };

export async function StatusBadge({ status }: { status: string }) {
  const locale = await getLocale();
  return <Badge tone={statusTone(status)}>{label(ACCOUNT_STATUS_LABEL, status, locale)}</Badge>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function CardPad({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card-pad ${className}`}>{children}</div>;
}

export function Stat({
  label: lbl, value, hint, tone = "navy", icon,
}: { label: string; value: ReactNode; hint?: string; tone?: string; icon?: ReactNode }) {
  const tones: Record<string, string> = {
    navy: "bg-navy-50 text-navy-800",
    sky: "bg-sky-50 text-sky-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  };
  return (
    <div className="card-pad flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{lbl}</p>
        <p className="mt-2 text-2xl font-bold leading-tight text-navy-900">{value}</p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      </div>
      {icon ? <span className={`rounded-lg p-2 ${tones[tone] ?? tones.navy}`}>{icon}</span> : null}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">{title}</h1>
        {subtitle ? <div className="mt-1 text-sm text-slate-500">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
      <p className="font-semibold text-navy-800">{title}</p>
      {hint ? <p className="max-w-md text-sm text-slate-500">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Section({
  title, description, children, actions, className = "",
}: { title: string; description?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="section-title">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-slate-500">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

export function Pagination({
  page, total, perPage, basePath, query = {},
}: { page: number; total: number; perPage: number; basePath: string; query?: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const link = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v) q.set(k, v);
    q.set("page", String(p));
    return `${basePath}?${q.toString()}`;
  };
  return (
    <nav className="mt-4 flex items-center justify-between gap-3 text-sm" aria-label="Pagination">
      <p className="text-slate-500">
        Page {page} of {pages} · {total} items
      </p>
      <div className="flex gap-2">
        {page > 1 ? <Link className="btn-outline btn-sm" href={link(page - 1)}>Previous</Link> : null}
        {page < pages ? <Link className="btn-outline btn-sm" href={link(page + 1)}>Next</Link> : null}
      </div>
    </nav>
  );
}

export function Timeline({
  items,
}: { items: { status: string; at: string; actor: string; note?: string | null }[] }) {
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-5">
      {items.map((it, i) => (
        <li key={i} className="relative">
          <span className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-sky-500" />
          <p className="text-sm font-semibold capitalize text-navy-900">{it.status.replaceAll("_", " ")}</p>
          <p className="text-xs text-slate-500">
            {dtt(it.at)} · {it.actor}
          </p>
          {it.note ? <p className="mt-0.5 text-xs text-slate-600">{it.note}</p> : null}
        </li>
      ))}
    </ol>
  );
}

export function KeyValue({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
          <dd className="mt-0.5 break-words text-sm text-navy-900">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
