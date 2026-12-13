"use client";

import { useActionState, useEffect, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import type { FormState } from "@/lib/nav";
import { errText, okText } from "@/lib/messages";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

export function SubmitButton({
  children, className = "btn-primary", pendingText, confirm,
}: { children: ReactNode; className?: string; pendingText?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingText ?? "Please wait…" : children}
    </button>
  );
}

export function ActionForm({
  action, children, locale, className = "", successText,
}: {
  action: Action;
  children: ReactNode | ((state: FormState) => ReactNode);
  locale: "en" | "bn";
  className?: string;
  successText?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const router = useRouter();
  const body = typeof children === "function" ? children(state) : children;

  // A successful action can change server-rendered data (OTP verified, profile saved).
  useEffect(() => {
    if (state?.message) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className={className} noValidate>
      {state?.error ? (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errText(state.error, locale)}
        </div>
      ) : null}
      {state?.message ? (
        <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {successText ?? okText(state.message, locale)}
        </div>
      ) : null}
      {body}
    </form>
  );
}

/** Plain (non-state) form wrapper with an inline confirm dialog for critical actions. */
export function InlineForm({
  action, children, confirm, className = "",
}: { action: (fd: FormData) => Promise<void>; children: ReactNode; confirm?: string; className?: string }) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}

export function LogoutButton({ action, label }: { action: () => Promise<void>; label: string }) {
  return (
    <form action={action}>
      <button type="submit" className="text-sm font-medium text-navy-100/80 hover:text-white">
        {label}
      </button>
    </form>
  );
}
