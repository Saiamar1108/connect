"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, Check, CheckCheck, ChevronDown, ClipboardCheck, Flame, Loader2, ShieldAlert, Sparkles, UserX, Users } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { markReviewed } from "@/app/(app)/actions";
import { cn, timeAgo } from "@/lib/format";
import type { Department, GrievanceRow } from "@/lib/types";
import type { Period } from "@/components/app/dashboards/vc-review";

const ease = [0.22, 1, 0.36, 1] as const;
const DAY = 86400_000;
const clean = (s: string) => s.replace(/^\[Demo\]\s*/, "");
const age = (ms: number) => (ms < DAY ? `${Math.max(1, Math.round(ms / 3600_000))}h` : `${Math.round(ms / DAY)}d`);
const fmtDay = (t: number | string) => new Date(t).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/** Tickets that belong in a given week's check-up: raised that week, resolved that week, or still not cleared. */
export function reviewList(rows: GrievanceRow[], p: Period, resolvedAt: Record<string, string>) {
  const t = (iso: string) => new Date(iso).getTime();
  return rows.filter((r) => {
    const created = t(r.created_at);
    if (created >= p.to) return false;
    if (created >= p.from) return true;
    if (r.status !== "RESOLVED") return true;
    const done = t(resolvedAt[r.id] ?? r.updated_at);
    return done >= p.from && done < p.to;
  });
}

/* ------------------------------------------------------------------ */
/*  Hero: greeting, week picker, written briefing, review progress     */
/* ------------------------------------------------------------------ */

export function CheckupHero({
  name,
  periods,
  periodId,
  setPeriodId,
  briefing,
  reviewed,
  total,
  sinceLast,
}: {
  name: string;
  periods: Period[];
  periodId: string;
  setPeriodId: (id: string) => void;
  briefing: { tone: "good" | "bad" | "neutral"; text: string }[];
  reviewed: number;
  total: number;
  sinceLast: string | null;
}) {
  const reduce = useReducedMotion();
  const pct = total ? Math.round((reviewed / total) * 100) : 100;
  const r = 54;
  const c = 2 * Math.PI * r;
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease }}
      className="overflow-hidden rounded-3xl bg-ink text-paper"
    >
      <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_260px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saffron-400" suppressHydrationWarning>
            {hello}, {name}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.05]">Your weekly check-up</h1>

          <label className="relative mt-5 inline-flex items-center">
            <select
              value={periodId}
              onChange={(e) => setPeriodId(e.target.value)}
              aria-label="Week to review"
              className="h-10 appearance-none rounded-xl border border-paper/20 bg-paper/[0.06] pl-4 pr-10 text-sm font-medium text-paper outline-none transition hover:bg-paper/10 focus:ring-4 focus:ring-saffron-500/30"
            >
              {periods.map((x) => (
                <option key={x.id} value={x.id} className="text-ink">
                  {x.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 size-4 text-paper/60" />
          </label>

          {sinceLast && <p className="mt-4 text-sm text-paper/70">{sinceLast}</p>}

          <ul className="mt-6 space-y-2.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {briefing.map((b, i) => (
                <motion.li
                  key={periodId + b.text}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.06, ease }}
                  className="flex gap-3 text-[15px] leading-relaxed"
                >
                  <span
                    className={cn(
                      "mt-2 size-2 shrink-0 rounded-full",
                      b.tone === "good" ? "bg-emerald-400" : b.tone === "bad" ? "bg-saffron-500" : "bg-paper/40",
                    )}
                  />
                  <span className="text-paper/90">{b.text}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

        {/* review progress */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-paper/[0.06] p-6 text-center">
          <div className="relative size-36">
            <svg viewBox="0 0 128 128" className="size-full -rotate-90">
              <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="12" />
              <motion.circle
                cx="64"
                cy="64"
                r={r}
                fill="none"
                stroke="#f2a900"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={c}
                initial={false}
                animate={{ strokeDashoffset: c * (1 - pct / 100) }}
                transition={{ duration: reduce ? 0 : 0.9, ease }}
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <div>
                <p className="text-3xl font-semibold tracking-tight">
                  {reviewed}
                  <span className="text-lg text-paper/50">/{total}</span>
                </p>
                <p className="text-[11px] text-paper/60">reviewed</p>
              </div>
            </div>
          </div>
          <p className="mt-3 font-semibold text-saffron-400">{total === 0 ? "Nothing to review" : reviewed === total ? "Check-up complete" : `${total - reviewed} left to review`}</p>
          <a href="#vc-checklist" className="mt-1 text-xs text-paper/60 underline-offset-4 hover:text-paper hover:underline">
            Go to the review list
          </a>
        </div>
      </div>
    </motion.section>
  );
}

/* ------------------------------------------------------------------ */
/*  Things that need attention right now                               */
/* ------------------------------------------------------------------ */

export type Flag = { icon: "desk" | "old" | "unassigned" | "staff" | "pattern"; title: string; detail: string; href?: string };

const FLAG_ICON = { desk: ShieldAlert, old: Flame, unassigned: UserX, staff: Users, pattern: AlertTriangle };

export function AttentionFlags({ flags }: { flags: Flag[] }) {
  return (
    <section>
      <span className="eyebrow">Needs attention</span>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">What to raise with your HODs</h2>
      {flags.length === 0 ? (
        <div className="card mt-5 flex items-center gap-4 p-6">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <Sparkles className="size-5" />
          </span>
          <p className="text-sm text-ink-soft">Nothing unusual this week. Every ticket is assigned and moving.</p>
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {flags.map((f, i) => {
            const Icon = FLAG_ICON[f.icon];
            const body = (
              <>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", f.icon === "desk" ? "bg-rose-50 text-rose-700" : f.icon === "staff" ? "bg-mist text-ink" : "bg-brand-50 text-brand-600")}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{f.title}</span>
                  <span className="mt-0.5 block text-sm text-ink-soft">{f.detail}</span>
                </span>
              </>
            );
            return (
              <motion.div key={f.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05, ease }}>
                {f.href ? (
                  <a href={f.href} className="card flex items-start gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
                    {body}
                  </a>
                ) : (
                  <div className="card flex items-start gap-4 p-5">{body}</div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  The review list the VC ticks off                                   */
/* ------------------------------------------------------------------ */

type Tab = "todo" | "done" | "all";

export function ReviewChecklist({
  items,
  period,
  departments,
  reviews,
  onToggle,
  now,
}: {
  items: GrievanceRow[];
  period: Period;
  departments: Department[];
  reviews: Record<string, string>;
  onToggle: (id: string, on: boolean) => void;
  now: number;
}) {
  const [tab, setTab] = useState<Tab>("todo");
  const [sec, setSec] = useState<string>("ALL");
  const [bulk, startBulk] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isDone = (id: string) => !!reviews[id] && new Date(reviews[id]).getTime() >= period.from;
  const scoped = items.filter((r) => sec === "ALL" || String(r.department_id) === sec);
  const counts = { todo: scoped.filter((r) => !isDone(r.id)).length, done: scoped.filter((r) => isDone(r.id)).length, all: scoped.length };
  const list = useMemo(
    () =>
      scoped
        .filter((r) => (tab === "all" ? true : tab === "done" ? isDone(r.id) : !isDone(r.id)))
        .sort(
          (a, b) =>
            Number(isDone(a.id)) - Number(isDone(b.id)) ||
            Number(b.status !== "RESOLVED") - Number(a.status !== "RESOLVED") ||
            +new Date(a.created_at) - +new Date(b.created_at),
        ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scoped, tab, reviews, period],
  );

  const toggle = async (id: string, on: boolean) => {
    onToggle(id, on);
    const r = await markReviewed(id, on);
    if (!r.ok) {
      onToggle(id, !on);
      setError(r.error);
    }
  };
  const markAll = () =>
    startBulk(async () => {
      for (const r of list.filter((x) => !isDone(x.id))) await toggle(r.id, true);
    });

  return (
    <section id="vc-checklist" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Review list</span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Tick off each ticket as you go through it</h2>
          <p className="mt-1 text-sm text-muted">Every ticket raised or resolved in this week, plus everything still not cleared.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={sec} onChange={(e) => setSec(e.target.value)} aria-label="Section" className="h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-ink focus:ring-4 focus:ring-saffron-200">
            <option value="ALL">All sections</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.code}
              </option>
            ))}
          </select>
          <button
            onClick={markAll}
            disabled={bulk || counts.todo === 0 || tab === "done"}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-medium text-paper transition hover:-translate-y-0.5 disabled:opacity-40"
          >
            {bulk ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4 text-saffron-400" />} Mark all shown as reviewed
          </button>
        </div>
      </div>

      <LayoutGroup>
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              ["todo", "To review"],
              ["done", "Reviewed"],
              ["all", "All"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn("relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors", tab === id ? "text-paper" : "text-ink-soft hover:text-ink")}
            >
              {tab === id && <motion.span layoutId="vc-check-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              {label}
              <span className={cn("ml-1.5 text-xs", tab === id ? "text-saffron-400" : "text-muted")}>{counts[id]}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <motion.ul layout className="mt-4 space-y-2">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((r) => {
            const done = isDone(r.id);
            const open = r.status !== "RESOLVED";
            const span = now - new Date(r.created_at).getTime();
            return (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}
                className={cn("card flex items-center gap-4 p-4 transition-colors", done && "bg-mist/60")}
              >
                <button
                  onClick={() => toggle(r.id, !done)}
                  aria-pressed={done}
                  aria-label={done ? `Mark ${r.ticket_number} as not reviewed` : `Mark ${r.ticket_number} as reviewed`}
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full border-2 transition-all hover:scale-110",
                    done ? "border-emerald-600 bg-emerald-600 text-white" : "border-line bg-white text-transparent hover:border-ink hover:text-ink/30",
                  )}
                >
                  <motion.span key={String(done)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }}>
                    <Check className="size-4" strokeWidth={3} />
                  </motion.span>
                </button>
                <div className="min-w-0 flex-1">
                  <Link href={`/tickets/${r.id}`} className={cn("block truncate font-medium hover:text-brand-600", done ? "text-ink-soft line-through decoration-ink/20" : "text-ink")}>
                    {clean(r.subject)}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    <span className="font-mono">{r.ticket_number}</span> · {r.department?.code} · {r.category} · {r.student?.full_name} · coach {r.coach?.full_name ?? "not assigned"}
                  </p>
                </div>
                <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                  <StatusBadge status={r.status} />
                  <span className={cn("text-xs", open && span > 7 * DAY ? "font-medium text-brand-600" : "text-muted")}>
                    {open ? `open ${age(span)}` : `raised ${timeAgo(r.created_at)}`}
                  </span>
                </div>
                {done && (
                  <span className="hidden w-24 shrink-0 text-right text-[11px] text-emerald-700 md:block" suppressHydrationWarning>
                    Reviewed {fmtDay(reviews[r.id])}
                  </span>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
        {list.length === 0 && (
          <li className="card flex items-center gap-4 p-6">
            <ClipboardCheck className="size-5 text-emerald-600" />
            <p className="text-sm text-ink-soft">{items.length === 0 ? "No tickets to review for this week." : tab === "todo" ? "All done. Every ticket for this week has been reviewed." : "Nothing here yet."}</p>
          </li>
        )}
      </motion.ul>
    </section>
  );
}
