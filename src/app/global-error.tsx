"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-slate-50 p-6 font-sans text-slate-900">
        <div className="w-full max-w-md rounded-xl border bg-white p-6 shadow-lg">
          <h2 className="text-lg font-bold text-emerald-900">
            HIPE — Connection Interrupted
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            The Neon PostgreSQL database could not be reached right now (it may be waking up or your internet connection dipped).
          </p>
          <p className="mt-3 rounded bg-slate-100 p-2 font-mono text-xs text-slate-600 break-all">
            {error.message || "Database connection error"}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => reset()}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
            >
              Retry Now
            </button>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg border px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
