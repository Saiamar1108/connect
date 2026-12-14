"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Search } from "lucide-react";
import { Student } from "@/components/ui/student";
import { StatusBadge } from "@/components/ui/status-badge";
import { CATEGORIES, STATUSES, STATUS_LABEL, type GrievanceRow, type Status } from "@/lib/types";
import { cn, formatDate, timeAgo } from "@/lib/format";

type Cols = { student?: boolean; coach?: boolean; department?: boolean };

export function TicketTable({
  rows,
  cols = {},
  initialStatus = "ALL",
  showFilters = true,
  emptyText = "No tickets yet.",
}: {
  rows: GrievanceRow[];
  cols?: Cols;
  initialStatus?: Status | "ALL";
  showFilters?: boolean;
  emptyText?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status | "ALL">(initialStatus);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: rows.length };
    STATUSES.forEach((s) => (c[s] = rows.filter((r) => r.status === s).length));
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (status === "ALL" || r.status === status) &&
        (!category || r.category === category) &&
        (!needle ||
          r.ticket_number.toLowerCase().includes(needle) ||
          r.subject.toLowerCase().includes(needle) ||
          r.student?.full_name.toLowerCase().includes(needle) ||
          r.student?.student_id?.toLowerCase().includes(needle)),
    );
  }, [rows, status, q, category]);

  return (
    <div className="card overflow-hidden">
      {showFilters && (
        <div className="space-y-4 border-b border-line p-4 sm:p-5">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {(["ALL", ...STATUSES] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={cn(
                  "relative shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  status === s ? "text-white" : "text-ink-soft hover:bg-cloud",
                )}
              >
                {status === s && (
                  <motion.span layoutId="tab-pill" className="absolute inset-0 -z-0 rounded-lg bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                <span className="relative">
                  {s === "ALL" ? "All" : STATUS_LABEL[s]}
                  <span className={cn("ml-1.5 text-xs", status === s ? "text-white/70" : "text-muted")}>{counts[s]}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={cols.student ? "Search ticket, subject or student…" : "Search ticket or subject…"}
                className="field pl-10"
              />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field sm:w-52">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <Student mood={rows.length ? "think" : "idle"} className="w-24" pokeable />
          <p className="mt-4 font-medium text-ink">{rows.length ? "No tickets match these filters" : emptyText}</p>
        </div>
      ) : (
        <>
          {/* desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-mist/60 text-xs font-medium uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Ticket</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  {cols.student && <th className="px-5 py-3 font-medium">Student</th>}
                  {cols.department && <th className="px-5 py-3 font-medium">Section</th>}
                  {cols.coach && <th className="px-5 py-3 font-medium">Coach</th>}
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {filtered.map((r, i) => (
                    <motion.tr
                      key={r.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { delay: Math.min(i, 12) * 0.025 } }}
                      exit={{ opacity: 0 }}
                      onClick={() => router.push(`/tickets/${r.id}`)}
                      className="group cursor-pointer border-t border-line transition-colors hover:bg-saffron-50"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-[13px] font-medium text-ink">{r.ticket_number}</td>
                      <td className="max-w-[280px] px-5 py-4">
                        <Link href={`/tickets/${r.id}`} className="block truncate font-medium text-ink" onClick={(e) => e.stopPropagation()}>
                          {r.subject}
                        </Link>
                        <span className="text-xs text-muted">{r.category}</span>
                      </td>
                      {cols.student && (
                        <td className="whitespace-nowrap px-5 py-4">
                          <p className="text-ink">{r.student?.full_name ?? "—"}</p>
                          <p className="text-xs text-muted">{r.student?.student_id}</p>
                        </td>
                      )}
                      {cols.department && <td className="px-5 py-4 text-ink-soft">{r.department?.code ?? "—"}</td>}
                      {cols.coach && (
                        <td className="whitespace-nowrap px-5 py-4 text-ink-soft">
                          {r.coach?.full_name ?? <span className="text-amber-600">Unassigned</span>}
                        </td>
                      )}
                      <td className="px-5 py-4">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-ink-soft" title={formatDate(r.updated_at, true)}>
                        {timeAgo(r.updated_at)}
                      </td>
                      <td className="pr-4">
                        <ChevronRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
          {/* mobile cards */}
          <ul className="divide-y divide-line md:hidden">
            {filtered.map((r) => (
              <li key={r.id}>
                <Link href={`/tickets/${r.id}`} className="block px-4 py-4 active:bg-mist">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-medium text-muted">{r.ticket_number}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-2 font-medium text-ink">{r.subject}</p>
                  <p className="mt-1 text-xs text-muted">
                    {r.category}
                    {cols.student && r.student ? ` · ${r.student.full_name}` : ""} · {timeAgo(r.updated_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
