"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,

  CornerUpLeft,
  Flame,
  Gavel,
  Loader2,
  Quote,
  ShieldAlert,
  UserX,
  Users,
} from "lucide-react";
import { Counter } from "@/components/ui/counter";
import { StatusBadge } from "@/components/ui/status-badge";
import { assignCoach, escalate, updateStatus } from "@/app/(app)/actions";
import { cn, timeAgo } from "@/lib/format";
import { STATUS_LABEL, type GrievanceRow, type Status } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
const STUCK_HOURS = 48;

export type HistoryLite = {
  grievance_id: string;
  old_status: Status | null;
  new_status: Status;
  note: string | null;
  changed_by_name: string;
  created_at: string;
};
type Coach = { id: string; full_name: string };

const clean = (s: string) => s.replace(/^\[Demo\]\s*/, "");
const initials = (n?: string | null) =>
  (n ?? "?")
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
const fmtHours = (h: number) => (h < 1 ? "<1h" : h < 48 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`);
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function HodHome({
  firstName,
  section,
  rows,
  coaches,
  history,
}: {
  firstName: string;
  section: string | null;
  rows: GrievanceRow[];
  coaches: Coach[];
  history: HistoryLite[];
}) {
  const reduce = useReducedMotion();
  const [now] = useState(() => Date.now());
  const [coachFilter, setCoachFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<Status | "ALL">("ALL");

  const m = useMemo(() => {
    const hoursSince = (iso: string) => (now - new Date(iso).getTime()) / 3600_000;
    const active = rows.filter((r) => r.status !== "RESOLVED");
    const resolved = rows.filter((r) => r.status === "RESOLVED");

    // latest escalation entry per ticket = who escalated it and why
    const escalation: Record<string, HistoryLite> = {};
    const resolvedAt: Record<string, string> = {};
    for (const h of history) {
      if (h.new_status === "ESCALATED" && !escalation[h.grievance_id]) escalation[h.grievance_id] = h;
      if (h.new_status === "RESOLVED" && !resolvedAt[h.grievance_id]) resolvedAt[h.grievance_id] = h.created_at;
    }
    const resolveHours = (r: GrievanceRow) => (new Date(resolvedAt[r.id] ?? r.updated_at).getTime() - new Date(r.created_at).getTime()) / 3600_000;

    const toMe = active.filter((r) => r.status === "ESCALATED" && r.escalated_to !== "VC");
    const withVc = active.filter((r) => r.status === "ESCALATED" && r.escalated_to === "VC");
    const unassigned = active.filter((r) => !r.assigned_coach_id && r.status !== "ESCALATED");
    const stuck = active.filter((r) => r.status !== "ESCALATED" && r.assigned_coach_id && hoursSince(r.updated_at) > STUCK_HOURS);
    const avgResolve = resolved.length ? resolved.reduce((s, r) => s + resolveHours(r), 0) / resolved.length : null;
    const rate = rows.length ? Math.round((resolved.length / rows.length) * 100) : 0;
    // health: share of active tickets that are assigned, not stuck and not waiting on the HOD
    const healthy = active.length ? Math.round(((active.length - stuck.length - unassigned.length - toMe.length) / active.length) * 100) : 100;

    const team = coaches.map((c) => {
      const mine = rows.filter((r) => r.assigned_coach_id === c.id);
      const act = mine.filter((r) => r.status !== "RESOLVED");
      const res = mine.filter((r) => r.status === "RESOLVED");
      const overdue = act.filter((r) => r.status !== "ESCALATED" && hoursSince(r.updated_at) > STUCK_HOURS).length;
      const escalatedByThem = act.filter((r) => r.status === "ESCALATED").length;
      const avg = res.length ? res.reduce((s, r) => s + resolveHours(r), 0) / res.length : null;
      return { ...c, active: act.length, resolved: res.length, overdue, escalatedByThem, avg, total: mine.length };
    });
    const maxLoad = Math.max(1, ...team.map((t) => t.active));

    const topics = Object.entries(active.reduce<Record<string, number>>((acc, r) => ((acc[r.category] = (acc[r.category] ?? 0) + 1), acc), {})).sort(
      (a, b) => b[1] - a[1],
    );
    return { active, resolved, toMe, withVc, unassigned, stuck, avgResolve, rate, healthy, team, maxLoad, topics, escalation, hoursSince };
  }, [rows, coaches, history, now]);

  const board = rows.filter(
    (r) =>
      (coachFilter === "ALL" || (coachFilter === "NONE" ? !r.assigned_coach_id : r.assigned_coach_id === coachFilter)) &&
      (statusFilter === "ALL" || r.status === statusFilter),
  );

  const headline =
    m.toMe.length > 0
      ? `${m.toMe.length} escalation${m.toMe.length > 1 ? "s need" : " needs"} your decision.`
      : m.unassigned.length + m.stuck.length > 0
        ? `${m.unassigned.length + m.stuck.length} ticket${m.unassigned.length + m.stuck.length > 1 ? "s need" : " needs"} a nudge.`
        : "Your section is running smoothly.";

  return (
    <div className="space-y-10">
      {/* ---------- hero: section health ---------- */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
        className="overflow-hidden rounded-3xl bg-ink text-paper"
      >
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-saffron-400" suppressHydrationWarning>
              {greeting()}, {firstName} · Head of Department
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.05]">{headline}</h1>
            <p className="mt-3 text-paper/70">
              Section {section ?? "—"} · {coaches.length} Success Coach{coaches.length === 1 ? "" : "es"} · {rows.length} grievance{rows.length === 1 ? "" : "s"} in total
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-paper/15 sm:grid-cols-4">
              {[
                { k: "Escalated to you", v: m.toMe.length, accent: m.toMe.length > 0 },
                { k: "Stuck > 2 days", v: m.stuck.length, accent: m.stuck.length > 0 },
                { k: "Unassigned", v: m.unassigned.length, accent: m.unassigned.length > 0 },
                { k: "Resolution rate", v: m.rate, suffix: "%" },
              ].map((s) => (
                <div key={s.k} className="bg-ink px-4 py-3.5">
                  <dd className={cn("text-2xl font-semibold tracking-tight", s.accent ? "text-saffron-400" : "text-paper")}>
                    <Counter value={s.v} suffix={s.suffix} duration={0.8} />
                  </dd>
                  <dt className="mt-0.5 text-[11px] text-paper/60">{s.k}</dt>
                </div>
              ))}
            </dl>
          </div>
          <HealthRing value={m.healthy} avg={m.avgResolve} reduce={!!reduce} />
        </div>
      </motion.section>

      {/* ---------- needs your decision ---------- */}
      <section>
        <span className="eyebrow">Needs your decision</span>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Escalated to you by your coaches</h2>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {m.toMe.map((t, i) => (
              <EscalationCard key={t.id} t={t} why={m.escalation[t.id]} index={i} />
            ))}
          </AnimatePresence>
          {m.toMe.length === 0 && (
            <div className="card flex items-center gap-4 p-6 lg:col-span-2">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-5" />
              </span>
              <p className="text-sm text-ink-soft">No escalations waiting on you. Your coaches are handling everything.</p>
            </div>
          )}
        </div>
        {m.withVc.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted">
            <ShieldAlert className="size-4 text-rose-600" /> {m.withVc.length} ticket{m.withVc.length > 1 ? "s are" : " is"} now with the Vice Chancellor.
          </p>
        )}
      </section>

      {/* ---------- team ---------- */}
      <section>
        <span className="eyebrow">Your team</span>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">How each Success Coach is doing</h2>
        <p className="mt-1 text-sm text-muted">Click a coach to see only their tickets below.</p>
        {m.team.length === 0 ? (
          <div className="card mt-5 flex items-center gap-4 p-6">
            <Users className="size-5 text-muted" />
            <p className="text-sm text-ink-soft">No Success Coaches in this section yet. Ask the administrator to create one.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {m.team.map((c, i) => {
              const state = c.overdue > 0 ? "Needs a nudge" : c.active >= 8 ? "Overloaded" : c.active === 0 ? "Free" : "On track";
              const on = coachFilter === c.id;
              return (
                <motion.button
                  key={c.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.1 + i * 0.06, ease }}
                  onClick={() => {
                    setCoachFilter(on ? "ALL" : c.id);
                    document.getElementById("section-board")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
                  }}
                  className={cn(
                    "card group p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lift",
                    on && "border-ink ring-4 ring-saffron-200",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 place-items-center rounded-full bg-ink text-sm font-semibold text-saffron-400">{initials(c.full_name)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{c.full_name}</p>
                      <span
                        className={cn(
                          "mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          state === "Needs a nudge" ? "bg-brand-50 text-brand-700" : state === "Overloaded" ? "bg-amber-50 text-amber-700" : state === "Free" ? "bg-mist text-muted" : "bg-emerald-50 text-emerald-700",
                        )}
                      >
                        {state}
                      </span>
                    </div>
                    <ArrowUpRight className="size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-muted">
                      <span>Workload</span>
                      <span className="font-mono">{c.active} active</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(c.active / m.maxLoad) * 100}%` }}
                        transition={{ duration: reduce ? 0 : 0.9, delay: 0.2 + i * 0.06, ease }}
                        className={cn("h-full rounded-full", c.overdue ? "bg-brand-600" : "bg-ink")}
                      />
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {[
                      ["Resolved", c.resolved],
                      ["Overdue", c.overdue],
                      ["Escalated", c.escalatedByThem],
                      ["Avg fix", c.avg === null ? "—" : fmtHours(c.avg)],
                    ].map(([k, v]) => (
                      <div key={k as string} className="rounded-lg bg-mist px-1 py-2">
                        <dd className={cn("text-sm font-semibold", k === "Overdue" && Number(v) > 0 ? "text-brand-600" : "text-ink")}>{v}</dd>
                        <dt className="text-[10px] text-muted">{k}</dt>
                      </div>
                    ))}
                  </dl>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- attention: unassigned + stuck ---------- */}
      {(m.unassigned.length > 0 || m.stuck.length > 0) && (
        <section>
          <span className="eyebrow">Needs a nudge</span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Unassigned or not moving</h2>
          <ul className="mt-5 space-y-3">
            {[...m.unassigned, ...m.stuck].map((t) => (
              <li key={t.id} className="card flex flex-wrap items-center gap-4 p-4">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", t.assigned_coach_id ? "bg-brand-50 text-brand-600" : "bg-amber-50 text-amber-700")}>
                  {t.assigned_coach_id ? <Flame className="size-4" /> : <UserX className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/tickets/${t.id}`} className="block truncate font-medium text-ink hover:text-brand-600">
                    {clean(t.subject)}
                  </Link>
                  <p className="text-xs text-muted">
                    {t.ticket_number} · {t.student?.full_name ?? "Student"} ·{" "}
                    {t.assigned_coach_id ? `no update for ${fmtHours(m.hoursSince(t.updated_at))} with ${t.coach?.full_name ?? "coach"}` : "no coach assigned"}
                  </p>
                </div>
                <CoachPicker ticket={t} coaches={coaches} label={t.assigned_coach_id ? "Reassign to" : "Assign to"} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- section board ---------- */}
      <section id="section-board" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Section board</span>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Every grievance in {section ?? "your section"}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={coachFilter}
              onChange={(e) => setCoachFilter(e.target.value)}
              className="h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-ink"
              aria-label="Filter by coach"
            >
              <option value="ALL">All coaches</option>
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
              <option value="NONE">Unassigned</option>
            </select>
          </div>
        </div>
        <LayoutGroup>
          <div className="mt-4 flex flex-wrap gap-2">
            {(["ALL", "OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn("relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors", statusFilter === s ? "text-paper" : "text-ink-soft hover:text-ink")}
              >
                {statusFilter === s && <motion.span layoutId="hod-status" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                {s === "ALL" ? "All" : STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </LayoutGroup>

        <div className="card mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-mist text-left text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Success Coach</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Last update</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {board.map((r) => (
                    <motion.tr
                      key={r.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-t border-line align-top transition-colors hover:bg-saffron-50"
                    >
                      <td className="max-w-[260px] px-5 py-3.5">
                        <Link href={`/tickets/${r.id}`} className="block truncate font-medium text-ink hover:text-brand-600">
                          {clean(r.subject)}
                        </Link>
                        <span className="font-mono text-xs text-muted">
                          {r.ticket_number} · {r.category}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="block text-ink">{r.student?.full_name ?? "—"}</span>
                        <span className="font-mono text-xs text-muted">{r.student?.student_id}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        {r.status === "RESOLVED" ? (
                          <span className="text-ink-soft">{r.coach?.full_name ?? "—"}</span>
                        ) : (
                          <CoachPicker ticket={r} coaches={coaches} compact />
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={r.status} />
                        {r.status === "ESCALATED" && <span className="mt-1 block text-[11px] text-muted">to {r.escalated_to ?? "HOD"}</span>}
                      </td>
                      <td className="px-5 py-3.5 text-muted">{timeAgo(r.updated_at)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          {board.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">No grievances match these filters.</p>}
        </div>

        {m.topics.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Most raised right now:</span>
            {m.topics.map(([t, n]) => (
              <span key={t} className="rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink">
                {t} <span className="text-muted">· {n}</span>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function HealthRing({ value, avg, reduce }: { value: number; avg: number | null; reduce: boolean }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  const label = value >= 80 ? "Healthy" : value >= 50 ? "Watch closely" : "Needs attention";
  return (
    <div className="flex items-center gap-6 lg:flex-col lg:gap-3">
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
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c * (1 - value / 100) }}
            transition={{ duration: reduce ? 0 : 1.2, delay: 0.3, ease }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-3xl font-semibold tracking-tight">
              <Counter value={value} suffix="%" duration={1} />
            </p>
            <p className="text-[11px] text-paper/60">section health</p>
          </div>
        </div>
      </div>
      <div className="lg:text-center">
        <p className="font-semibold text-saffron-400">{label}</p>
        <p className="mt-0.5 text-xs text-paper/60">Avg time to resolve: {avg === null ? "—" : fmtHours(avg)}</p>
      </div>
    </div>
  );
}

function EscalationCard({ t, why, index }: { t: GrievanceRow; why?: HistoryLite; index: number }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  const [vcOpen, setVcOpen] = useState(false);
  const [note, setNote] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, label: string) =>
    start(async () => {
      const r = await fn();
      setDone(r.ok ? label : (r.error ?? "Something went wrong"));
    });

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease }}
      className="card relative overflow-hidden p-5"
    >
      <span className="absolute inset-y-0 left-0 w-1 bg-rose-600" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted">
            {t.ticket_number} · {t.category}
          </p>
          <Link href={`/tickets/${t.id}`} className="mt-1 block font-semibold text-ink hover:text-brand-600">
            {clean(t.subject)}
          </Link>
          <p className="mt-1 text-xs text-muted">
            {t.student?.full_name ?? "Student"} · {t.student?.student_id} · raised {timeAgo(t.created_at)}
          </p>
        </div>
        <StatusBadge status={t.status} />
      </div>

      {/* who escalated and why */}
      <div className="mt-4 rounded-xl bg-mist p-3.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <AlertTriangle className="size-3.5 text-rose-600" />
          Escalated by {why?.changed_by_name || t.coach?.full_name || "the coach"} · {why ? timeAgo(why.created_at) : timeAgo(t.updated_at)}
        </p>
        {why?.note && (
          <p className="mt-1.5 flex gap-1.5 text-sm text-ink-soft">
            <Quote className="mt-0.5 size-3.5 shrink-0 text-muted" /> {why.note}
          </p>
        )}
      </div>

      {done ? (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="size-4" /> {done}
        </motion.p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              disabled={pending}
              onClick={() => run(() => updateStatus(t.id, "RESOLVED", "Resolved by HOD"), "Resolved")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-sm font-medium text-paper transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Gavel className="size-4 text-saffron-400" />} Resolve
            </button>
            <button
              disabled={pending}
              onClick={() => run(() => updateStatus(t.id, "IN_PROGRESS", "Sent back to the Success Coach by HOD"), "Sent back to the coach")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-ink/30 disabled:opacity-60"
            >
              <CornerUpLeft className="size-4" /> Back to coach
            </button>
            <button
              disabled={pending}
              onClick={() => setVcOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-rose-700 transition hover:-translate-y-0.5 hover:border-rose-300 disabled:opacity-60"
            >
              <ShieldAlert className="size-4" /> Escalate to VC
            </button>
            <Link href={`/tickets/${t.id}`} className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-ink-soft hover:bg-mist hover:text-ink">
              Reply <ArrowRight className="size-4" />
            </Link>
          </div>
          <AnimatePresence>
            {vcOpen && (
              <motion.form
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => escalate(t.id, note.trim()), "Escalated to the Vice Chancellor");
                }}
              >
                <div className="mt-3 flex gap-2">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Why does the VC need to see this?"
                    className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-saffron-200"
                  />
                  <button disabled={pending} className="h-9 rounded-lg bg-rose-600 px-3 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60">
                    Send
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.article>
  );
}

function CoachPicker({ ticket, coaches, label, compact }: { ticket: GrievanceRow; coaches: Coach[]; label?: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useState(ticket.assigned_coach_id ?? "");
  const [flash, setFlash] = useState<string | null>(null);
  if (coaches.length === 0) return <span className="text-xs text-muted">No coaches</span>;
  return (
    <span className="inline-flex items-center gap-2">
      {!compact && label && <span className="text-xs text-muted">{label}</span>}
      <span className="relative">
        <select
          value={value}
          disabled={pending}
          aria-label={`Success Coach for ${ticket.ticket_number}`}
          onChange={(e) => {
            const id = e.target.value;
            if (!id || id === ticket.assigned_coach_id) return setValue(id);
            setValue(id);
            start(async () => {
              const r = await assignCoach(ticket.id, id);
              setFlash(r.ok ? "Saved" : r.error);
              if (!r.ok) setValue(ticket.assigned_coach_id ?? "");
              setTimeout(() => setFlash(null), 2000);
            });
          }}
          className={cn(
            "h-9 rounded-lg border bg-white pl-3 pr-8 text-sm outline-none transition focus:border-ink focus:ring-4 focus:ring-saffron-200 disabled:opacity-60",
            value ? "border-line text-ink" : "border-amber-300 text-amber-700",
          )}
        >
          <option value="">Unassigned</option>
          {coaches.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name}
            </option>
          ))}
        </select>
        {pending && <Loader2 className="absolute right-2.5 top-2.5 size-4 animate-spin text-muted" />}
      </span>
      <AnimatePresence>
        {flash && (
          <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="text-xs font-medium text-emerald-700">
            {flash === "Saved" ? <CheckCircle2 className="inline size-3.5" /> : null} {flash}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
