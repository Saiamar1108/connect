"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Hourglass } from "lucide-react";
import { cn } from "@/lib/format";
import type { Quota } from "@/lib/quota";

const ease = [0.22, 1, 0.36, 1] as const;

function when(iso: string) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  return sameDay ? `today at ${time}` : `${d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })} at ${time}`;
}

export function blockedMessage(q: Quota) {
  if (q.blocked === "active")
    return `You have ${q.active_used} tickets still being worked on. You can raise a new one as soon as one of them is resolved.`;
  if (q.blocked === "week") return `You've raised ${q.week_used} tickets in the last 7 days, the most allowed.`;
  if (q.blocked === "day") return `You've raised ${q.day_used} tickets in the last 24 hours, the most allowed.`;
  return null;
}

/** Three small meters: today, this week, unresolved. */
export function QuotaMeter({ quota, compact }: { quota: Quota; compact?: boolean }) {
  const reduce = useReducedMotion();
  const items = [
    { k: "Last 24 hours", used: quota.day_used, max: quota.per_day, hit: quota.blocked === "day" },
    { k: "Last 7 days", used: quota.week_used, max: quota.per_week, hit: quota.blocked === "week" },
    { k: "Unresolved now", used: quota.active_used, max: quota.active, hit: quota.blocked === "active" },
  ];
  return (
    <div className={cn("grid grid-cols-3 gap-3", compact ? "max-w-lg" : "")} aria-label="Your ticket allowance">
      {items.map((it, i) => {
        const pct = Math.min(100, (it.used / Math.max(1, it.max)) * 100);
        return (
          <div key={it.k} className={cn("rounded-xl border bg-white px-3 py-2.5", it.hit ? "border-brand-300" : "border-line")}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] text-muted">{it.k}</span>
              <span className={cn("font-mono text-xs font-semibold", it.hit ? "text-brand-600" : "text-ink")}>
                {it.used}/{it.max}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: reduce ? 0 : 0.8, delay: 0.15 + i * 0.08, ease }}
                className={cn("h-full rounded-full", it.hit ? "bg-brand-600" : pct >= 50 ? "bg-saffron-500" : "bg-ink")}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Shown instead of the form when the student has reached a limit. */
export function QuotaBlocked({ quota }: { quota: Quota }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="card overflow-hidden">
      <div className="flex items-start gap-4 bg-ink px-6 py-6 text-paper">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-saffron-500 text-ink">
          <Hourglass className="size-5" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">You&apos;ve reached your ticket limit for now</h2>
          <p className="mt-1 text-sm text-paper/75">{blockedMessage(quota)}</p>
          {quota.next_at && (
            <p className="mt-2 text-sm font-medium text-saffron-400" suppressHydrationWarning>
              You can raise your next ticket {when(quota.next_at)}.
            </p>
          )}
        </div>
      </div>
      <div className="space-y-5 px-6 py-6">
        <QuotaMeter quota={quota} />
        <p className="text-sm text-ink-soft">
          Limits keep CONNECT for serious issues and make sure every ticket gets proper attention. You can still reply on your existing tickets to add details.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/tickets" className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-paper hover:bg-[#1f2f52]">
            View my tickets
          </Link>
          <Link href="/dashboard" className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink hover:border-ink/30">
            Back to dashboard
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
