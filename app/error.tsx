"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("App error:", error.message);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-navy-900">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page could not load. Try again. If it keeps failing, contact support with this reference:
          <span className="ml-1 font-mono text-xs">{error.digest ?? "unknown"}</span>
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={reset} className="btn-primary">Try again</button>
          <a href="/" className="btn-outline">Home</a>
        </div>
      </div>
    </main>
  );
}
