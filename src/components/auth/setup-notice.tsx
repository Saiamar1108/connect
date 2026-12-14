import { Database } from "lucide-react";

export function SetupNotice() {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-600">
          <Database className="size-5" />
        </span>
        <p className="font-semibold text-ink">Supabase is not configured yet</p>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">
        Authentication and the database need a Supabase project. Copy <code className="rounded bg-mist px-1">.env.example</code> to{" "}
        <code className="rounded bg-mist px-1">.env.local</code>, fill in <code className="rounded bg-mist px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-mist px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, run <code className="rounded bg-mist px-1">supabase/schema.sql</code>{" "}
        in the SQL editor, then restart the dev server. See the README for the full steps.
      </p>
    </div>
  );
}
