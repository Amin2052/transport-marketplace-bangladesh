import type { ReactNode } from "react";

export function Badge({ tone = "blue", children }: { tone?: string; children: ReactNode }) {
  const tones: Record<string, string> = {
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    red: "bg-red-50 text-red-700 ring-1 ring-red-200",
    amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    blue: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
    slate: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
    navy: "bg-navy-50 text-navy-800 ring-1 ring-navy-200",
  };
  return <span className={`pill ${tones[tone] ?? tones.blue}`}>{children}</span>;
}

export function Alert({ tone = "info", children }: { tone?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const map = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-sm ${map[tone]}`}>{children}</div>;
}

export function Field({
  label: lbl, name, children, hint, error, required,
}: { label: string; name?: string; children: ReactNode; hint?: string; error?: string; required?: boolean }) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {lbl} {required ? <span className="text-red-600">*</span> : null}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error === "required" ? "Required" : error}</p> : null}
    </div>
  );
}
