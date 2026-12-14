import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SetupNotice } from "./setup-notice";
import { Student } from "@/components/ui/student";

export function AuthShell({
  title,
  subtitle,
  children,
  aside = "student",
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  aside?: "student" | "staff";
}) {
  const points =
    aside === "staff"
      ? ["See the grievances assigned to you", "Respond, update status and escalate", "Section and university-wide analytics"]
      : ["Unique ticket number for every grievance", "Live status and full history", "Talk directly to the staff handling it"];
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="flex items-center gap-1.5 text-sm text-muted transition hover:text-ink">
            <ArrowLeft className="size-4" /> Home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink">{title}</h1>
          <p className="mt-2 text-ink-soft">{subtitle}</p>
          <div className="mt-8">{isSupabaseConfigured() ? children : <SetupNotice />}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="relative flex h-full flex-col justify-between p-14 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saffron-400">{aside === "staff" ? "Staff portal" : "Student portal"}</p>
          <div className="relative mx-auto w-64">
            <div className="absolute inset-x-2 bottom-0 top-8 rounded-t-full bg-paper" />
            <Student mood={aside === "staff" ? "think" : "wave"} className="relative w-full" pokeable />
          </div>
          <div>
            <p className="max-w-md text-4xl font-semibold leading-tight tracking-[-0.035em]">
              Your Voice Matters.
              <br />
              <span className="text-saffron-400">We&apos;re Listening.</span>
            </p>
            <ul className="mt-8 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-white/75">
                  <CheckCircle2 className="size-5 text-saffron-400" /> {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
