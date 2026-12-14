"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, CircleDashed, Download, Hourglass, Search, ShieldAlert, Inbox } from "lucide-react";
import { Counter } from "@/components/ui/counter";
import { StatusBadge } from "@/components/ui/status-badge";
import { cn } from "@/lib/format";
import { CATEGORIES, type Department, type GrievanceRow, type Status } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
const DAY = 86400_000;
const clean = (s: string) => s.replace(/^\[Demo\]\s*/, "");
const fmtDate = (t: number | string) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtDays = (ms: number) => {
  const h = ms / 3600_000;
  return h < 1 ? "<1h" : h < 24 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`;
};

function startOfWeek(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
  return d.getTime();
}

export type Period = { id: string; label: string; from: number; to: number };

export function buildPeriods(rows: GrievanceRow[], now: number): Period[] {
  const thisWeek = startOfWeek(now);
  const earliest = rows.reduce((mn, r) => Math.min(mn, new Date(r.created_at).getTime()), now);
  const weeks: Period[] = [];
  for (let s = thisWeek, i = 0; s >= startOfWeek(earliest) && i < 26; s -= 7 * DAY, i++) {
    const e = s + 7 * DAY;
    const range = `${fmtDate(s)} – ${fmtDate(e - DAY)}`;
    weeks.push({ id: String(s), label: i === 0 ? `This week · ${range}` : i === 1 ? `Last week · ${range}` : range, from: s, to: e });
  }
  return weeks;
}

/** Numbers for one week (used for the chosen week and the week before it). */
export function weekStats(rows: GrievanceRow[], departments: Department[], resolvedAt: Record<string, string>, p: { from: number; to: number }) {
    const t = (iso: string) => new Date(iso).getTime();
    const raised = rows.filter((r) => t(r.created_at) >= p.from && t(r.created_at) < p.to);
    const cleared = raised.filter((r) => r.status === "RESOLVED");
    const notCleared = raised.filter((r) => r.status !== "RESOLVED");
    const escalated = raised.filter((r) => r.status === "ESCALATED");
    const closedInWeek = rows.filter((r) => r.status === "RESOLVED" && t(resolvedAt[r.id] ?? r.updated_at) >= p.from && t(resolvedAt[r.id] ?? r.updated_at) < p.to);
    const carried = rows.filter((r) => r.status !== "RESOLVED" && t(r.created_at) < p.from);
    const perSection = departments.map((d) => {
      const dr = raised.filter((r) => r.department_id === d.id);
      return { code: d.code, raised: dr.length, cleared: dr.filter((r) => r.status === "RESOLVED").length, open: dr.filter((r) => r.status !== "RESOLVED").length };
    });
    const pct = raised.length ? Math.round((cleared.length / raised.length) * 100) : null;
    return { raised, cleared, notCleared, escalated, closedInWeek, carried, perSection, pct };
}

export function VcReview({
  rows,
  departments,
  resolvedAt,
  now,
  period: p,
  prev,
}: {
  rows: GrievanceRow[];
  departments: Department[];
  resolvedAt: Record<string, string>;
  now: number;
  period: Period;
  prev: { from: number; to: number };
}) {
  const reduce = useReducedMotion();
  const periods = useMemo(() => buildPeriods(rows, now), [rows, now]);
  const w = useMemo(() => weekStats(rows, departments, resolvedAt, p), [rows, departments, resolvedAt, p]);
  const pw = useMemo(() => weekStats(rows, departments, resolvedAt, prev), [rows, departments, resolvedAt, prev]);

  const cards = [
    { k: "Raised", sub: "new tickets in this week", v: w.raised.length, pv: pw.raised.length, upGood: null, icon: Inbox, tone: "bg-ink text-saffron-400" },
    { k: "Cleared", sub: "of this week's tickets", v: w.cleared.length, pv: pw.cleared.length, upGood: true, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
    { k: "Not cleared", sub: "still open or in progress", v: w.notCleared.length, pv: pw.notCleared.length, upGood: false, icon: CircleDashed, tone: "bg-brand-50 text-brand-700" },
    { k: "Escalated", sub: "sent up to HOD or VC", v: w.escalated.length, pv: pw.escalated.length, upGood: false, icon: ShieldAlert, tone: "bg-rose-50 text-rose-700" },
    { k: "Carried over", sub: "older tickets still pending", v: w.carried.length, pv: pw.carried.length, upGood: false, icon: Hourglass, tone: "bg-saffron-100 text-ink" },
  ];

  return (
    <div className="space-y-10">
      {/* ---------- weekly review ---------- */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Weekly review</span>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">The week in numbers</h2>
          </div>
          <p className="text-sm text-muted">{p.label} · compared with the week before</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
          {cards.map((c, i) => (
            <motion.div
              key={c.k + p.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.05, ease }}
              className="card p-4"
            >
              <span className={cn("grid size-9 place-items-center rounded-lg", c.tone)}>
                <c.icon className="size-4" />
              </span>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">
                <Counter value={c.v} duration={0.6} />
              </p>
              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                {c.k}
                <Delta now={c.v} before={c.pv} upGood={c.upGood} />
              </p>
              <p className="text-xs text-muted">{c.sub}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          {/* cleared meter */}
          <div className="card p-5">
            <p className="text-sm font-semibold text-ink">Cleared this week</p>
            <p className="text-xs text-muted">Share of this week&apos;s tickets that are resolved</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight text-ink">{w.pct === null ? "—" : `${w.pct}%`}</p>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-mist">
              <motion.span
                key={p.id}
                initial={{ width: 0 }}
                animate={{ width: `${w.pct ?? 0}%` }}
                transition={{ duration: reduce ? 0 : 0.9, ease }}
                className="h-full bg-emerald-500"
              />
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              {w.raised.length === 0
                ? "No tickets were raised in this week."
                : `${w.cleared.length} cleared, ${w.notCleared.length} not cleared. ${w.closedInWeek.length} ticket${w.closedInWeek.length === 1 ? " was" : "s were"} resolved during the week in total (including older ones).`}
            </p>
          </div>
          {/* per section */}
          <div className="card overflow-hidden">
            <p className="px-5 pt-5 text-sm font-semibold text-ink">By section, this week</p>
            <table className="mt-3 w-full text-sm">
              <thead className="bg-mist text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-2.5 text-left font-medium">Section</th>
                  <th className="px-3 py-2.5 text-right font-medium">Raised</th>
                  <th className="px-3 py-2.5 text-right font-medium">Cleared</th>
                  <th className="px-5 py-2.5 text-right font-medium">Not cleared</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {w.perSection.map((s) => (
                  <tr key={s.code} className="border-t border-line">
                    <td className="px-5 py-2.5 font-medium text-ink">{s.code}</td>
                    <td className="px-3 py-2.5 text-right text-ink">{s.raised}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-700">{s.cleared}</td>
                    <td className={cn("px-5 py-2.5 text-right font-medium", s.open ? "text-brand-600" : "text-muted")}>{s.open}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Register rows={rows} departments={departments} periods={periods} resolvedAt={resolvedAt} now={now} />
    </div>
  );
}

function Delta({ now, before, upGood }: { now: number; before: number; upGood: boolean | null }) {
  const d = now - before;
  if (d === 0) return <span className="text-[11px] font-medium text-muted">= last week</span>;
  const good = upGood === null ? null : d > 0 === upGood;
  return (
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
        good === null ? "bg-mist text-ink-soft" : good ? "bg-emerald-50 text-emerald-700" : "bg-brand-50 text-brand-700",
      )}
      title={`Week before: ${before}`}
    >
      {d > 0 ? "▲" : "▼"} {Math.abs(d)}
    </span>
  );
}

/* ------------------------------------------------------------------ */

type View = "ALL" | "NOT_CLEARED" | Status;
const VIEWS: { id: View; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "NOT_CLEARED", label: "Not cleared" },
  { id: "OPEN", label: "Open" },
  { id: "IN_PROGRESS", label: "In progress" },
  { id: "ESCALATED", label: "Escalated" },
  { id: "RESOLVED", label: "Resolved" },
];
const PAGE = 25;

function Register({
  rows,
  departments,
  periods,
  resolvedAt,
  now,
}: {
  rows: GrievanceRow[];
  departments: Department[];
  periods: Period[];
  resolvedAt: Record<string, string>;
  now: number;
}) {
  const [view, setView] = useState<View>("ALL");
  const [q, setQ] = useState("");
  const [sec, setSec] = useState("ALL");
  const [cat, setCat] = useState("ALL");
  const [period, setPeriod] = useState("ALL");
  const [sort, setSort] = useState<"new" | "old" | "waiting">("new");
  const [limit, setLimit] = useState(PAGE);

  const base = useMemo(() => {
    const per = periods.find((x) => x.id === period);
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      const t = new Date(r.created_at).getTime();
      if (per && (t < per.from || t >= per.to)) return false;
      if (sec !== "ALL" && String(r.department_id) !== sec) return false;
      if (cat !== "ALL" && r.category !== cat) return false;
      if (needle) {
        const hay = [r.ticket_number, r.subject, r.student?.full_name, r.student?.student_id, r.coach?.full_name, r.category].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, periods, period, q, sec, cat]);

  const counts = useMemo(() => {
    const c: Record<View, number> = { ALL: base.length, NOT_CLEARED: 0, OPEN: 0, IN_PROGRESS: 0, ESCALATED: 0, RESOLVED: 0 };
    base.forEach((r) => {
      c[r.status]++;
      if (r.status !== "RESOLVED") c.NOT_CLEARED++;
    });
    return c;
  }, [base]);

  const list = useMemo(() => {
    const age = (r: GrievanceRow) => now - new Date(r.created_at).getTime();
    const l = base.filter((r) => (view === "ALL" ? true : view === "NOT_CLEARED" ? r.status !== "RESOLVED" : r.status === view));
    return l.sort((a, b) =>
      sort === "new"
        ? +new Date(b.created_at) - +new Date(a.created_at)
        : sort === "old"
          ? +new Date(a.created_at) - +new Date(b.created_at)
          : Number(b.status !== "RESOLVED") - Number(a.status !== "RESOLVED") || age(b) - age(a),
    );
  }, [base, view, sort, now]);

  const exportCsv = () => {
    const head = ["Ticket", "Raised on", "Section", "Student", "Roll number", "Category", "Subject", "Success Coach", "Status", "Resolved on", "Days open"];
    const lines = list.map((r) => {
      const end = r.status === "RESOLVED" ? new Date(resolvedAt[r.id] ?? r.updated_at).getTime() : now;
      return [
        r.ticket_number,
        new Date(r.created_at).toLocaleString("en-IN"),
        r.department?.code ?? "",
        r.student?.full_name ?? "",
        r.student?.student_id ?? "",
        r.category,
        clean(r.subject),
        r.coach?.full_name ?? "Unassigned",
        r.status,
        r.status === "RESOLVED" ? new Date(resolvedAt[r.id] ?? r.updated_at).toLocaleString("en-IN") : "",
        ((end - new Date(r.created_at).getTime()) / DAY).toFixed(1),
      ];
    });
    const csv = [head, ...lines].map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `connect-grievances-${new Date(now).toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const selectCls = "h-10 rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-ink focus:ring-4 focus:ring-saffron-200";

  return (
    <section id="vc-register" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">Complete register</span>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Every ticket raised by students</h2>
          <p className="mt-1 text-sm text-muted">
            {rows.length} in total. Nothing is hidden: every section, every status.
          </p>
        </div>
        <button
          onClick={exportCsv}
          disabled={list.length === 0}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-ink/30 disabled:opacity-50"
        >
          <Download className="size-4" /> Download for weekly report
        </button>
      </div>

      {/* filters */}
      <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(4,1fr)]">
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search ticket, student, roll number, subject…"
            aria-label="Search tickets"
            className={cn(selectCls, "w-full pl-9")}
          />
        </label>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className={selectCls} aria-label="Raised in">
          <option value="ALL">Any time</option>
          {periods.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
        <select value={sec} onChange={(e) => setSec(e.target.value)} className={selectCls} aria-label="Section">
          <option value="ALL">All sections</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.code}
            </option>
          ))}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={selectCls} aria-label="Category">
          <option value="ALL">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={selectCls} aria-label="Sort">
          <option value="new">Newest first</option>
          <option value="old">Oldest first</option>
          <option value="waiting">Longest waiting</option>
        </select>
      </div>

      <LayoutGroup>
        <div className="mt-4 flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => {
                setView(v.id);
                setLimit(PAGE);
              }}
              className={cn("relative isolate rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors", view === v.id ? "text-paper" : "text-ink-soft hover:text-ink")}
            >
              {view === v.id && <motion.span layoutId="vc-view" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              {v.label}
              <span className={cn("ml-1.5 text-xs", view === v.id ? "text-saffron-400" : v.id === "NOT_CLEARED" && counts[v.id] ? "text-brand-600" : "text-muted")}>
                {counts[v.id]}
              </span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      <div className="card mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-mist text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Section</th>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Coach</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Raised</th>
                <th className="px-5 py-3 font-medium">Time taken</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {list.slice(0, limit).map((r) => {
                  const open = r.status !== "RESOLVED";
                  const span = (open ? now : new Date(resolvedAt[r.id] ?? r.updated_at).getTime()) - new Date(r.created_at).getTime();
                  const late = open && span > 7 * DAY;
                  return (
                    <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-t border-line align-top transition-colors hover:bg-saffron-50">
                      <td className="max-w-[300px] px-5 py-3.5">
                        <Link href={`/tickets/${r.id}`} className="block truncate font-medium text-ink hover:text-brand-600">
                          {clean(r.subject)}
                        </Link>
                        <span className="font-mono text-xs text-muted">
                          {r.ticket_number} · {r.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-ink">{r.department?.code ?? "—"}</td>
                      <td className="px-4 py-3.5">
                        <span className="block text-ink">{r.student?.full_name ?? "—"}</span>
                        <span className="font-mono text-xs text-muted">{r.student?.student_id}</span>
                      </td>
                      <td className="px-4 py-3.5 text-ink-soft">{r.coach?.full_name ?? <span className="text-amber-700">Unassigned</span>}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={r.status} />
                        {r.status === "ESCALATED" && <span className="mt-1 block text-[11px] text-muted">with {r.escalated_to ?? "HOD"}</span>}
                      </td>
                      <td className="px-4 py-3.5 text-ink-soft">{fmtDate(r.created_at)}</td>
                      <td className="px-5 py-3.5">
                        {open ? (
                          <span className={cn("font-medium", late ? "text-brand-600" : "text-ink")}>
                            Open {fmtDays(span)}
                            {late && <span className="ml-1 text-[11px]">· over a week</span>}
                          </span>
                        ) : (
                          <span className="text-emerald-700">Cleared in {fmtDays(span)}</span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        {list.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No tickets match these filters.</p>}
        {list.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
            <span>
              Showing {Math.min(limit, list.length)} of {list.length}
            </span>
            {limit < list.length && (
              <button onClick={() => setLimit((l) => l + PAGE)} className="font-medium text-ink hover:text-brand-600">
                Show {Math.min(PAGE, list.length - limit)} more
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
