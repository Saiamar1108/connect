"use client";
import Link from "next/link";
import { Children, useMemo, useState, useTransition } from "react";
import { Reveal } from "@/components/ui/reveal";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle2, CornerUpLeft, Gavel, Loader2, Quote, ShieldAlert, TrendingDown, TrendingUp } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { VcReview, buildPeriods, weekStats } from "@/components/app/dashboards/vc-review";
import { AttentionFlags, CheckupHero, ReviewChecklist, reviewList, type Flag } from "@/components/app/dashboards/vc-checkup";
import { DepartmentChart, Legend, StatusDistribution, type DeptDatum } from "@/components/app/charts";
import { updateStatus } from "@/app/(app)/actions";
import { cn, timeAgo } from "@/lib/format";
import { STATUSES, type Department, type GrievanceRow, type Status } from "@/lib/types";
import type { HistoryLite } from "@/components/app/dashboards/hod-home";

const ease = [0.22, 1, 0.36, 1] as const;
const STUCK_HOURS = 48;
export type StaffLite = { id: string; full_name: string; role: "hod" | "success_coach"; department_id: number | null };

function countByStatus(rows: { status: Status }[]) {
  const c = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  rows.forEach((r) => c[r.status]++);
  return c;
}
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const clean = (s: string) => s.replace(/^\[Demo\]\s*/, "");
const fmtHours = (h: number) => (h < 1 ? "<1h" : h < 48 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`);

export function VcHome({
  name,
  rows,
  departments,
  staff,
  history,
  reviews: initialReviews,
}: {
  name: string;
  rows: GrievanceRow[];
  departments: Department[];
  staff: StaffLite[];
  history: HistoryLite[];
  reviews: Record<string, string>;
}) {
  const reduce = useReducedMotion();
  const [now] = useState(() => Date.now());
  const [reviews, setReviews] = useState(initialReviews);
  const periods = useMemo(() => buildPeriods(rows, now), [rows, now]);
  const [periodId, setPeriodId] = useState(periods[0]?.id ?? "");
  const period = periods.find((x) => x.id === periodId) ?? periods[0];
  const prev = useMemo(() => ({ from: period.from - 7 * 86400_000, to: period.from }), [period]);

  const m = useMemo(() => {
    const hrs = (iso: string) => (now - new Date(iso).getTime()) / 3600_000;
    const escalation: Record<string, HistoryLite> = {};
    const resolvedAt: Record<string, string> = {};
    for (const h of history) {
      if (h.new_status === "ESCALATED" && !escalation[h.grievance_id]) escalation[h.grievance_id] = h;
      if (h.new_status === "RESOLVED" && !resolvedAt[h.grievance_id]) resolvedAt[h.grievance_id] = h.created_at;
    }
    const fixHours = (r: GrievanceRow) => (new Date(resolvedAt[r.id] ?? r.updated_at).getTime() - new Date(r.created_at).getTime()) / 3600_000;
    const avg = (rs: GrievanceRow[]) => (rs.length ? rs.reduce((s, r) => s + fixHours(r), 0) / rs.length : null);

    const c = countByStatus(rows);
    const resolved = rows.filter((r) => r.status === "RESOLVED");
    const onDesk = rows.filter((r) => r.status === "ESCALATED" && r.escalated_to === "VC");
    const withHods = rows.filter((r) => r.status === "ESCALATED" && r.escalated_to !== "VC");
    const pending = rows.filter((r) => r.status !== "RESOLVED");
    const rate = rows.length ? Math.round((resolved.length / rows.length) * 100) : 0;

    // 14-day intake vs. resolutions
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now - (13 - i) * 86400_000);
      return d.toISOString().slice(0, 10);
    });
    const raised = days.map((d) => rows.filter((r) => r.created_at.slice(0, 10) === d).length);
    const closed = days.map((d) => resolved.filter((r) => (resolvedAt[r.id] ?? r.updated_at).slice(0, 10) === d).length);
    const week = (a: number[], from: number) => a.slice(from, from + 7).reduce((s, n) => s + n, 0);
    const thisWeek = week(raised, 7);
    const lastWeek = week(raised, 0);

    const sections = departments.map((d) => {
      const dr = rows.filter((r) => r.department_id === d.id);
      const dc = countByStatus(dr);
      const dp = dr.filter((r) => r.status !== "RESOLVED");
      const oldest = dp.reduce<number>((mx, r) => Math.max(mx, hrs(r.created_at)), 0);
      const stuck = dp.filter((r) => r.status !== "ESCALATED" && hrs(r.updated_at) > STUCK_HOURS).length;
      const hod = staff.find((s) => s.role === "hod" && s.department_id === d.id);
      const coaches = staff.filter((s) => s.role === "success_coach" && s.department_id === d.id).length;
      const r = dr.length ? Math.round((dc.RESOLVED / dr.length) * 100) : null;
      const state = dr.length === 0 ? "Quiet" : stuck > 0 || dc.ESCALATED > 0 ? "Watch" : (r ?? 0) >= 60 ? "Strong" : "Steady";
      return { ...d, rows: dr, c: dc, pending: dp.length, oldest, stuck, hod, coaches, rate: r, avg: avg(dr.filter((x) => x.status === "RESOLVED")), state };
    });

    const byDept: DeptDatum[] = sections.map((s) => ({ code: s.code, name: s.name, ...s.c, total: s.rows.length }));
    const topics = Object.entries(rows.reduce<Record<string, number>>((a, r) => ((a[r.category] = (a[r.category] ?? 0) + 1), a), {}))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return { resolvedAt, c, onDesk, withHods, pending, rate, avgAll: avg(resolved), raised, closed, days, thisWeek, lastWeek, sections, byDept, topics, escalation };
  }, [rows, departments, staff, history, now]);

  const trendUp = m.thisWeek > m.lastWeek;

  // ---------- weekly check-up content ----------
  const checklist = useMemo(() => reviewList(rows, period, m.resolvedAt), [rows, period, m.resolvedAt]);
  const w = useMemo(() => weekStats(rows, departments, m.resolvedAt, period), [rows, departments, m.resolvedAt, period]);
  const pw = useMemo(() => weekStats(rows, departments, m.resolvedAt, prev), [rows, departments, m.resolvedAt, prev]);

  const briefing: { tone: "good" | "bad" | "neutral"; text: string }[] = [];
  {
    const n = w.raised.length;
    const diff = n - pw.raised.length;
    briefing.push(
      n === 0
        ? { tone: "good", text: "No new grievances were raised in this week." }
        : {
            tone: diff > 0 ? "bad" : "neutral",
            text: `${plural(n, "new grievance")} raised${pw.raised.length || diff ? `, ${diff === 0 ? "the same as" : diff > 0 ? `up ${diff} from` : `down ${-diff} from`} the week before` : ""}.`,
          },
    );
    if (n > 0)
      briefing.push(
        w.notCleared.length === 0
          ? { tone: "good", text: `All of them are already cleared.` }
          : { tone: "bad", text: `${w.cleared.length} cleared so far; ${w.notCleared.length} not cleared yet.` },
      );
    if (w.carried.length) briefing.push({ tone: "bad", text: `${plural(w.carried.length, "older ticket")} from earlier weeks ${w.carried.length === 1 ? "is" : "are"} still pending.` });
    const topic = Object.entries(w.raised.reduce<Record<string, number>>((a, r) => ((a[r.category] = (a[r.category] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1])[0];
    if (topic && n > 1) briefing.push({ tone: "neutral", text: `Most raised topic: ${topic[0]} (${topic[1]} of ${n}).` });
    const oldest = rows.filter((r) => r.status !== "RESOLVED").sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))[0];
    if (oldest) {
      const d = Math.round((now - new Date(oldest.created_at).getTime()) / 86400_000);
      briefing.push({ tone: d > 7 ? "bad" : "neutral", text: `Oldest open ticket: ${oldest.ticket_number} in ${oldest.department?.code ?? "—"}, waiting ${d < 1 ? "under a day" : plural(d, "day")}.` });
    }
    if (m.onDesk.length) briefing.push({ tone: "bad", text: `${plural(m.onDesk.length, "matter")} ${m.onDesk.length === 1 ? "is" : "are"} waiting for your decision.` });
  }

  const lastCheck = Object.values(reviews).reduce<number>((mx, v) => Math.max(mx, new Date(v).getTime()), 0);
  const sinceLast = lastCheck
    ? (() => {
        const fresh = rows.filter((r) => new Date(r.created_at).getTime() > lastCheck).length;
        const done = rows.filter((r) => r.status === "RESOLVED" && new Date(m.resolvedAt[r.id] ?? r.updated_at).getTime() > lastCheck).length;
        const when = new Date(lastCheck).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
        return `Since your last check-up on ${when}: ${plural(fresh, "new ticket")}, ${done} resolved.`;
      })()
    : "Your first check-up. Tick off tickets in the review list as you go through them.";

  const flags: Flag[] = [];
  if (m.onDesk.length) flags.push({ icon: "desk", title: `${plural(m.onDesk.length, "matter")} on your desk`, detail: "Escalated to you by HODs and waiting for your decision.", href: "#vc-desk" });
  const old = rows.filter((r) => r.status !== "RESOLVED" && now - new Date(r.created_at).getTime() > 7 * 86400_000);
  if (old.length) flags.push({ icon: "old", title: `${plural(old.length, "ticket")} open for over a week`, detail: old.slice(0, 3).map((r) => `${r.ticket_number} (${r.department?.code})`).join(", ") + (old.length > 3 ? "…" : ""), href: "#vc-checklist" });
  const unassigned = rows.filter((r) => r.status !== "RESOLVED" && !r.assigned_coach_id);
  if (unassigned.length) flags.push({ icon: "unassigned", title: `${plural(unassigned.length, "ticket")} with no Success Coach`, detail: "Ask the section HOD to assign someone.", href: "#vc-checklist" });
  const unstaffed = m.sections.filter((s) => !s.hod || s.coaches === 0).map((s) => s.code);
  if (unstaffed.length) flags.push({ icon: "staff", title: `${unstaffed.join(", ")} ${unstaffed.length === 1 ? "is" : "are"} missing staff`, detail: "No HOD or Success Coach yet, so new tickets there won't reach anyone." });
  const pattern = Object.entries(w.raised.reduce<Record<string, number>>((a, r) => ((a[r.category] = (a[r.category] ?? 0) + 1), a), {})).find(([, n]) => n >= 3);
  if (pattern) flags.push({ icon: "pattern", title: `${pattern[1]} ${pattern[0]} complaints this week`, detail: "Several students raised the same kind of issue. It may be a wider problem." });
  const maxDay = Math.max(1, ...m.raised, ...m.closed);

  return (
    <RevealStack>
      <CheckupHero
        name={name}
        periods={periods}
        periodId={period.id}
        setPeriodId={setPeriodId}
        briefing={briefing}
        reviewed={checklist.filter((r) => reviews[r.id] && new Date(reviews[r.id]).getTime() >= period.from).length}
        total={checklist.length}
        sinceLast={sinceLast}
      />

      {/* ---------- on your desk ---------- */}
      <section id="vc-desk" className="scroll-mt-24">
        <span className="eyebrow">On your desk</span>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Escalated to the Vice Chancellor</h2>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {m.onDesk.map((t, i) => (
              <DeskCard key={t.id} t={t} why={m.escalation[t.id]} index={i} />
            ))}
          </AnimatePresence>
          {m.onDesk.length === 0 && (
            <div className="card flex items-center gap-4 p-6 lg:col-span-2">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-5" />
              </span>
              <p className="text-sm text-ink-soft">
                Nothing needs your decision. {m.withHods.length > 0 && `${m.withHods.length} escalation${m.withHods.length > 1 ? "s are" : " is"} being handled by HODs.`}
              </p>
            </div>
          )}
        </div>
      </section>

      <AttentionFlags flags={flags} />

      <ReviewChecklist
        items={checklist}
        period={period}
        departments={departments}
        reviews={reviews}
        now={now}
        onToggle={(id, on) =>
          setReviews((r) => {
            const next = { ...r };
            if (on) next[id] = new Date().toISOString();
            else delete next[id];
            return next;
          })
        }
      />

      <VcReview rows={rows} departments={departments} resolvedAt={m.resolvedAt} now={now} period={period} prev={prev} />

      {/* ---------- sections ---------- */}
      <section>
        <span className="eyebrow">Sections</span>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">How each section is performing</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {m.sections.map((s, i) => {
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.02, ease }}
                className="card p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-semibold tracking-tight text-ink">{s.code}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      s.state === "Watch" ? "bg-brand-50 text-brand-700" : s.state === "Strong" ? "bg-emerald-50 text-emerald-700" : s.state === "Steady" ? "bg-saffron-100 text-ink" : "bg-mist text-muted",
                    )}
                  >
                    {s.state}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-muted">
                  HOD: {s.hod?.full_name ?? <span className="text-brand-600">not assigned</span>} · {s.coaches} coach{s.coaches === 1 ? "" : "es"}
                </p>
                {/* status stack */}
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-mist">
                  {s.rows.length > 0 &&
                    (["RESOLVED", "IN_PROGRESS", "OPEN", "ESCALATED"] as const).map((st) => (
                      <motion.span
                        key={st}
                        initial={{ width: 0 }}
                        animate={{ width: `${(s.c[st] / s.rows.length) * 100}%` }}
                        transition={{ duration: reduce ? 0 : 0.3, delay: i * 0.02, ease }}
                        className={cn("h-full", st === "RESOLVED" ? "bg-emerald-500" : st === "IN_PROGRESS" ? "bg-amber-400" : st === "OPEN" ? "bg-[#3a5cf0]" : "bg-rose-500")}
                      />
                    ))}
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-muted">Total</dt>
                    <dd className="font-semibold text-ink">{s.rows.length}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Pending</dt>
                    <dd className="font-semibold text-ink">{s.pending}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Resolved</dt>
                    <dd className="font-semibold text-ink">{s.rate === null ? "—" : `${s.rate}%`}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Oldest open</dt>
                    <dd className={cn("font-semibold", s.oldest > 72 ? "text-brand-600" : "text-ink")}>{s.pending ? fmtHours(s.oldest) : "—"}</dd>
                  </div>
                </dl>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ---------- trend ---------- */}
          {/* 14-day pulse */}
          <div className="rounded-3xl bg-ink p-6 text-paper">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold">Last 14 days</p>
                <p className="mt-0.5 text-xs text-paper/60">Raised vs. resolved, per day</p>
              </div>
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", trendUp ? "bg-saffron-500 text-ink" : "bg-paper/10 text-paper")}>
                {trendUp ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {m.thisWeek} this week
              </span>
            </div>
            <div className="mt-5 flex h-24 items-end gap-1" role="img" aria-label={`Grievances raised this week: ${m.thisWeek}; last week: ${m.lastWeek}`}>
              {m.days.map((d, i) => (
                <div key={d} className="group relative flex h-full flex-1 items-end gap-px" title={`${d}: ${m.raised[i]} raised, ${m.closed[i]} resolved`}>
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height: `${(m.raised[i] / maxDay) * 100}%` }}
                    transition={{ duration: reduce ? 0 : 0.3, delay: i * 0.02, ease }}
                    className="w-1/2 min-h-[2px] rounded-t-[3px] bg-saffron-500"
                  />
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height: `${(m.closed[i] / maxDay) * 100}%` }}
                    transition={{ duration: reduce ? 0 : 0.3, delay: i * 0.02, ease }}
                    className="w-1/2 min-h-[2px] rounded-t-[3px] bg-paper/70"
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-[11px] text-paper/70">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-saffron-500" /> Raised</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-paper/70" /> Resolved</span>
            </div>
          </div>

      {/* ---------- charts ---------- */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-5">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-ink">Grievances by section</h2>
              <p className="text-xs text-muted">Stacked by current status</p>
            </div>
            <Legend />
          </div>
          <DepartmentChart data={m.byDept} />
        </section>
        <section className="card p-5">
          <h2 className="font-semibold text-ink">Status distribution</h2>
          <p className="mb-5 text-xs text-muted">Share of all {rows.length} grievances</p>
          <StatusDistribution counts={m.c} />
          {m.topics.length > 0 && (
            <>
              <h3 className="mt-7 text-sm font-semibold text-ink">Most raised topics</h3>
              <ul className="mt-3 space-y-2.5">
                {m.topics.map(([t, n]) => (
                  <li key={t} className="flex items-center gap-3 text-sm">
                    <span className="w-24 shrink-0 truncate text-ink-soft">{t}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: `${(n / m.topics[0][1]) * 100}%` }}
                        transition={{ duration: reduce ? 0 : 0.3, ease }}
                        className="block h-full rounded-full bg-ink"
                      />
                    </span>
                    <span className="w-6 text-right font-mono text-xs text-muted">{n}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

    </RevealStack>
  );
}

/** Each section fades up quickly as it scrolls into view (once). The hero shows immediately. */
function RevealStack({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-10">
      {Children.toArray(children).map((c, i) =>
        i === 0 ? (
          c
        ) : (
          <Reveal key={i} y={12} transition={{ duration: 0.28, ease }}>
            {c}
          </Reveal>
        ),
      )}
    </div>
  );
}

function DeskCard({ t, why, index }: { t: GrievanceRow; why?: HistoryLite; index: number }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const run = (status: "RESOLVED" | "IN_PROGRESS", label: string, fallback: string) =>
    start(async () => {
      const r = await updateStatus(t.id, status, note.trim() || fallback);
      setDone(r.ok ? label : r.error);
    });
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, delay: index * 0.02, ease }}
      className="card relative overflow-hidden p-5"
    >
      <span className="absolute inset-y-0 left-0 w-1 bg-rose-600" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted">
            {t.ticket_number} · {t.department?.code} · {t.category}
          </p>
          <Link href={`/tickets/${t.id}`} className="mt-1 block font-semibold text-ink hover:text-brand-600">
            {clean(t.subject)}
          </Link>
          <p className="mt-1 text-xs text-muted">
            {t.student?.full_name} · {t.student?.student_id} · raised {timeAgo(t.created_at)}
          </p>
        </div>
        <StatusBadge status={t.status} />
      </div>
      <div className="mt-4 rounded-xl bg-mist p-3.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <ShieldAlert className="size-3.5 text-rose-600" /> Escalated by {why?.changed_by_name || "the HOD"} · {timeAgo(why?.created_at ?? t.updated_at)}
        </p>
        {why?.note && (
          <p className="mt-1.5 flex gap-1.5 text-sm text-ink-soft">
            <Quote className="mt-0.5 size-3.5 shrink-0 text-muted" /> {why.note.replace(/^Escalated to VC:?\s*/, "") || "No reason given"}
          </p>
        )}
      </div>
      {done ? (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="size-4" /> {done}
        </motion.p>
      ) : (
        <>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Your decision or instruction (optional)"
            className="mt-4 h-9 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-ink focus:ring-4 focus:ring-saffron-200"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              disabled={pending}
              onClick={() => run("RESOLVED", "Resolved by the Vice Chancellor", "Resolved by the Vice Chancellor")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-sm font-medium text-paper transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Gavel className="size-4 text-saffron-400" />} Resolve
            </button>
            <button
              disabled={pending}
              onClick={() => run("IN_PROGRESS", "Sent back to the section", "Sent back to the section by the Vice Chancellor")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-ink/30 disabled:opacity-60"
            >
              <CornerUpLeft className="size-4" /> Send back to section
            </button>
            <Link href={`/tickets/${t.id}`} className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-ink-soft hover:bg-mist hover:text-ink">
              Open & reply <ArrowRight className="size-4" />
            </Link>
          </div>
        </>
      )}
    </motion.article>
  );
}
