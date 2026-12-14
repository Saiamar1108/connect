"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, Clock, Flame, Loader2, MessageSquareReply, PlayCircle, Siren, Sparkles } from "lucide-react";
import { Student, type Mood } from "@/components/ui/student";
import { Counter } from "@/components/ui/counter";
import { StatusBadge } from "@/components/ui/status-badge";
import { updateStatus } from "@/app/(app)/actions";
import { cn, timeAgo } from "@/lib/format";
import type { GrievanceRow } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
export type LastMessage = { role: string; at: string };

type Item = GrievanceRow & { waitingSince: string; hours: number; studentReplied: boolean; needsYou: boolean };
type Filter = "all" | "needs" | "overdue" | "escalated";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
const initials = (n?: string | null) =>
  (n ?? "?")
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export function CoachHome({
  firstName,
  section,
  rows,
  lastMessages,
}: {
  firstName: string;
  section: string | null;
  rows: GrievanceRow[];
  lastMessages: Record<string, LastMessage>;
}) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [poke, setPoke] = useState(0);
  const [now] = useState(() => Date.now()); // fixed per page load, keeps renders pure

  const { queue, resolved, byCategory, helped } = useMemo(() => {
    const queue: Item[] = rows
      .filter((r) => r.status !== "RESOLVED")
      .map((r) => {
        const last = lastMessages[r.id];
        const studentReplied = last?.role === "student";
        const waitingSince = studentReplied ? last.at : r.status === "OPEN" ? r.created_at : r.updated_at;
        const hours = (now - new Date(waitingSince).getTime()) / 3600_000;
        const needsYou = r.status !== "ESCALATED" && (r.status === "OPEN" || studentReplied);
        return { ...r, waitingSince, hours, studentReplied, needsYou };
      })
      // needs-you first, then longest waiting
      .sort((a, b) => Number(b.needsYou) - Number(a.needsYou) || b.hours - a.hours);
    const resolved = rows.filter((r) => r.status === "RESOLVED").sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at));
    const byCategory = Object.entries(
      queue.reduce<Record<string, number>>((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {}),
    ).sort((a, b) => b[1] - a[1]);
    const helped = new Set(resolved.map((r) => r.student_id)).size;
    return { queue, resolved, byCategory, helped };
  }, [rows, lastMessages, now]);

  const needs = queue.filter((q) => q.needsYou);
  const overdue = queue.filter((q) => q.needsYou && q.hours > 48);
  const escalated = queue.filter((q) => q.status === "ESCALATED");
  const shown = filter === "needs" ? needs : filter === "overdue" ? overdue : filter === "escalated" ? escalated : queue;

  const headline =
    needs.length === 0
      ? "You're all caught up."
      : `${needs.length} student${needs.length > 1 ? "s are" : " is"} waiting on you.`;
  const pokeLines = ["You're doing great, coach!", "Students notice quick replies.", "One ticket at a time.", "Hey, that tickles!"];
  const line =
    poke > 0
      ? pokeLines[(poke - 1) % pokeLines.length]
      : overdue.length
        ? `${overdue.length} waiting over 2 days. Start there?`
        : needs.length
          ? `Oldest is waiting ${timeAgo(needs.reduce((a, b) => (a.hours > b.hours ? a : b)).waitingSince).replace(" ago", "")}.`
          : "Nothing waiting. Time for chai.";
  const mood: Mood = poke > 0 ? "happy" : overdue.length ? "think" : needs.length ? "ask" : "happy";

  const tabs: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "All active", n: queue.length },
    { id: "needs", label: "Needs you", n: needs.length },
    { id: "overdue", label: "Overdue", n: overdue.length },
    { id: "escalated", label: "With HOD/VC", n: escalated.length },
  ];

  return (
    <div className="space-y-10">
      {/* ---------- hero ---------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
        className="relative overflow-hidden rounded-3xl bg-ink text-paper"
      >
        <div className="grid items-end gap-6 sm:grid-cols-[1fr_auto]">
          <div className="px-6 pt-8 pb-2 sm:px-10 sm:py-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saffron-400" suppressHydrationWarning>
              {greeting()}, {firstName}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.05]">{headline}</h1>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full border border-paper/20 px-3 py-1">Success Coach</span>
              {section && <span className="rounded-full border border-paper/20 px-3 py-1">Section {section}</span>}
            </div>
            <dl className="mt-8 grid max-w-md grid-cols-3 gap-px overflow-hidden rounded-2xl bg-paper/15">
              {[
                { k: "Waiting", v: needs.length, tone: "text-saffron-400" },
                { k: "In progress", v: queue.filter((q) => q.status === "IN_PROGRESS").length, tone: "text-paper" },
                { k: "Students helped", v: helped, tone: "text-paper" },
              ].map((s) => (
                <div key={s.k} className="bg-ink px-4 py-3">
                  <dd className={cn("text-2xl font-semibold tracking-tight", s.tone)}>
                    <Counter value={s.v} duration={0.8} />
                  </dd>
                  <dt className="mt-0.5 text-[11px] text-paper/60">{s.k}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-52 pt-16 sm:mr-10 sm:w-56 sm:pt-[72px]">
            <AnimatePresence mode="wait">
              <motion.p
                key={line}
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="absolute left-1/2 top-3 z-10 w-max max-w-[230px] -translate-x-1/2 rounded-2xl bg-saffron-500 px-4 py-2.5 text-center text-sm font-medium text-ink"
                aria-live="polite"
              >
                {line}
              </motion.p>
            </AnimatePresence>
            <div className="absolute inset-x-3 bottom-0 top-24 rounded-t-full bg-paper sm:top-28" />
            <Student mood={mood} className="relative w-full" onPoke={() => setPoke((p) => p + 1)} label="Your CONNECT buddy. Click for a pep talk." />
          </div>
        </div>
      </motion.section>

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        {/* ---------- queue ---------- */}
        <section>
          <span className="eyebrow">Your queue</span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Who needs you, most urgent first</h2>

          <LayoutGroup>
            <div role="tablist" className="mt-5 flex flex-wrap gap-2">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={filter === t.id}
                  onClick={() => setFilter(t.id)}
                  className={cn(
                    "relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                    filter === t.id ? "text-paper" : "text-ink-soft hover:text-ink",
                  )}
                >
                  {filter === t.id && <motion.span layoutId="coach-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  {t.label}
                  <span className={cn("ml-1.5 text-xs", filter === t.id ? "text-saffron-400" : "text-muted")}>{t.n}</span>
                </button>
              ))}
            </div>

            <motion.ul layout className="mt-5 space-y-3">
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((t, i) => (
                  <QueueCard key={t.id} t={t} index={i} reduce={!!reduce} />
                ))}
              </AnimatePresence>
              {shown.length === 0 && (
                <motion.li initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card flex items-center gap-4 p-6">
                  <Sparkles className="size-5 text-saffron-600" />
                  <p className="text-sm text-ink-soft">Nothing here. {filter === "all" ? "Every ticket is resolved." : "Try another filter."}</p>
                </motion.li>
              )}
            </motion.ul>
          </LayoutGroup>
        </section>

        {/* ---------- side panel ---------- */}
        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold text-ink">What students are raising</h3>
            <p className="mt-0.5 text-xs text-muted">Active tickets by topic</p>
            <ul className="mt-4 space-y-3">
              {byCategory.length === 0 && <li className="text-sm text-muted">No active tickets.</li>}
              {byCategory.map(([cat, n], i) => (
                <li key={cat}>
                  <div className="flex justify-between text-sm">
                    <span className="text-ink">{cat}</span>
                    <span className="font-mono text-muted">{n}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(n / byCategory[0][1]) * 100}%` }}
                      transition={{ duration: reduce ? 0 : 0.8, delay: 0.2 + i * 0.08, ease }}
                      className="h-full rounded-full bg-ink"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-ink">Recently resolved</h3>
            <ul className="mt-3 divide-y divide-line">
              {resolved.length === 0 && <li className="py-2 text-sm text-muted">Your wins will show up here.</li>}
              {resolved.slice(0, 4).map((r) => (
                <li key={r.id}>
                  <Link href={`/tickets/${r.id}`} className="group flex items-start gap-3 py-3">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink group-hover:text-brand-600">{r.subject.replace(/^\[Demo\]\s*/, "")}</span>
                      <span className="text-xs text-muted">
                        {r.student?.full_name ?? "Student"} · {timeAgo(r.updated_at)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function QueueCard({ t, index, reduce }: { t: Item; index: number; reduce: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const urgent = t.needsYou && t.hours > 48;
  const warm = t.needsYou && t.hours > 24 && !urgent;
  const demo = t.subject.startsWith("[Demo]");
  const subject = t.subject.replace(/^\[Demo\]\s*/, "");

  const act = (status: "IN_PROGRESS" | "RESOLVED", label: string) =>
    start(async () => {
      const r = await updateStatus(t.id, status, "");
      setMsg(r.ok ? label : r.error);
    });

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
      transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : Math.min(index, 6) * 0.05, ease }}
      className={cn(
        "card group relative overflow-hidden p-5 transition-shadow hover:shadow-lift",
        urgent && "border-brand-300",
      )}
    >
      {/* urgency stripe */}
      <span className={cn("absolute inset-y-0 left-0 w-1", urgent ? "bg-brand-600" : warm ? "bg-saffron-500" : t.needsYou ? "bg-ink" : "bg-line")} />

      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-saffron-100 text-sm font-semibold text-ink">{initials(t.student?.full_name)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-semibold text-ink">{t.student?.full_name ?? "Student"}</p>
            {t.student?.student_id && <span className="font-mono text-xs text-muted">{t.student.student_id}</span>}
            {demo && <span className="rounded bg-mist px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Demo</span>}
          </div>
          <Link href={`/tickets/${t.id}`} className="mt-1 block font-medium text-ink-soft hover:text-ink">
            {subject}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted">{t.ticket_number}</span>
            <span className="text-muted">·</span>
            <span className="text-muted">{t.category}</span>
            {t.studentReplied && t.status !== "ESCALATED" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-saffron-100 px-2 py-0.5 font-medium text-ink">
                <MessageSquareReply className="size-3" /> Student replied
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <StatusBadge status={t.status} />
          {t.needsYou ? (
            <span className={cn("inline-flex items-center gap-1 text-xs font-medium", urgent ? "text-brand-600" : warm ? "text-saffron-700" : "text-muted")}>
              {urgent ? <Flame className="size-3.5" /> : <Clock className="size-3.5" />}
              {urgent ? "Overdue · " : "Waiting "}
              {timeAgo(t.waitingSince).replace(" ago", "")}
            </span>
          ) : t.status === "ESCALATED" ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
              <Siren className="size-3.5" /> With {t.escalated_to ?? "senior staff"}
            </span>
          ) : (
            <span className="text-xs text-muted">Updated {timeAgo(t.updated_at)}</span>
          )}
        </div>
      </div>

      {/* quick actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {t.status === "OPEN" && (
          <button
            onClick={() => act("IN_PROGRESS", "Moved to In progress")}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-sm font-medium text-paper transition hover:-translate-y-0.5 disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <PlayCircle className="size-4 text-saffron-400" />} Start working
          </button>
        )}
        {t.status === "IN_PROGRESS" && (
          <button
            onClick={() => act("RESOLVED", "Marked resolved")}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Mark resolved
          </button>
        )}
        <Link
          href={`/tickets/${t.id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-soft transition hover:bg-mist hover:text-ink"
        >
          {t.status === "ESCALATED" ? "View" : "Reply"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <AnimatePresence>
          {msg && (
            <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="ml-auto text-xs font-medium text-emerald-700">
              {msg}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}
