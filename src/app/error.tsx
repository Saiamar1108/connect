"use client"; // Error boundaries must be Client Components
import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">We couldn&apos;t load this page.</h1>
      <p className="mt-3 text-ink-soft">Please try again. If it keeps happening, sign out and back in, or try again in a few minutes.</p>
      {digest && <p className="mt-2 font-mono text-xs text-muted">Reference: {digest}</p>}
      <div className="mt-8 flex gap-3">
        <button onClick={() => retry()} className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-paper hover:bg-[#1f2f52]">
          Try again
        </button>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-sm font-medium text-ink hover:border-ink/30">
          Go home
        </Link>
      </div>
    </main>
  );
}
