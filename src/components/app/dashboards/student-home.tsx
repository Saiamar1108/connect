"use client";
import Link from "next/link";
import { QuotaMeter, blockedMessage } from "@/components/app/quota-meter";
import type { Quota } from "@/lib/quota";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Bus,
  CalendarCheck,
  CheckCircle2,
  CircleDot,
  GraduationCap,
  HelpCircle,
  Home,
  IndianRupee,
  Inbox,
  Loader,
  PenSquare,
  Siren,
  Ticket,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import { Student, type Mood } from "@/components/ui/student";
import { Counter } from "@/components/ui/counter";
import { StatusBadge } from "@/components/ui/status-badge";
import { ButtonLink } from "@/components/ui/button";
import { TicketTable } from "@/components/app/ticket-table";
import { cn, timeAgo } from "@/lib/format";
import type { Category, GrievanceRow, Status } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

const CATEGORY_TILES: { c: Category; icon: typeof Home; hint: string }[] = [
  { c: "Academic Issues", icon: BookOpen, hint: "Syllabus, classes, timetable..." },
  { c: "Attendance", icon: CalendarCheck, hint: "Marked absent by mistake?" },
  { c: "Examination", icon: PenSquare, hint: "Hall tickets, clashes, papers..." },
  { c: "Results", icon: GraduationCap, hint: "Marks missing or wrong?" },
  { c: "Faculty Related", icon: UserRound, hint: "Concerns about teaching." },
  { c: "Fees", icon: IndianRupee, hint: "Charged twice? Refund pending?" },
  { c: "Hostel", icon: Home, hint: "Wi-Fi, rooms, mess, water..." },
  { c: "Transport", icon: Bus, hint: "Bus timings, routes, passes..." },
  { c: "Infrastructure", icon: Building2, hint: "Labs, classrooms, washrooms..." },
  { c: "Other", icon: HelpCircle, hint: "Anything else on your mind." },
];

const STEPS = [
  { label: "Received", icon: Inbox },
  { label: "With your coach", icon: UserRoundCheck },
  { label: "Resolved", icon: CheckCircle2 },
];
const STEP_OF: Record<Status, number> = { OPEN: 0, ESCALATED: 1, IN_PROGRESS: 1, RESOLVED: 2 };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function StudentHome({
  firstName,
  rollNumber,
  section,
  rows,
  quota,
}: {
  firstName: string;
  rollNumber: string | null;
  section: string | null;
  rows: GrievanceRow[];
  quota?: Quota | null;
}) {
  const reduce = useReducedMotion();
  const counts = useMemo(() => {
    const c = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0, ESCALATED: 0 } as Record<Status, number>;
    rows.forEach((r) => c[r.status]++);
    return c;
  }, [rows]);
  const active = rows.filter((r) => r.status !== "RESOLVED");
  const resolvedPct = rows.length ? Math.round((counts.RESOLVED / rows.length) * 100) : 0;

  // What the student says depends on what you're doing on the page.
  const [hoverCat, setHoverCat] = useState<(typeof CATEGORY_TILES)[number] | null>(null);
  const [poke, setPoke] = useState(0);
  const pokeLines = ["Hey! I'm your CONNECT buddy.", "Every ticket is tracked. Promise.", "Your coach can see your replies.", "Ok ok, that tickles!"];

  const idleLine =
    rows.length === 0
      ? "Nothing raised yet. Pick a topic below to start."
      : active.length === 0
        ? "All your tickets are resolved. Nice."
        : counts.ESCALATED
          ? `${counts.ESCALATED} ticket${counts.ESCALATED > 1 ? "s are" : " is"} with senior staff now.`
          : `${active.length} ticket${active.length > 1 ? "s are" : " is"} being looked at.`;

  const line = hoverCat ? hoverCat.hint : poke > 0 ? pokeLines[(poke - 1) % pokeLines.length] : idleLine;
  const mood: Mood = hoverCat ? "ask" : poke > 0 ? "happy" : rows.length && active.length === 0 ? "happy" : active.length ? "think" : "wave";

  const stats = [
    { label: "Total tickets", value: rows.length, icon: Ticket, href: "/tickets", tone: "bg-ink text-saffron-400" },
    { label: "Open", value: counts.OPEN, icon: CircleDot, href: "/tickets?status=OPEN", tone: "bg-blue-50 text-blue-700" },
    { label: "In progress", value: counts.IN_PROGRESS, icon: Loader, href: "/tickets?status=IN_PROGRESS", tone: "bg-amber-50 text-amber-700" },
    { label: "Resolved", value: counts.RESOLVED, icon: CheckCircle2, href: "/tickets?status=RESOLVED", tone: "bg-emerald-50 text-emerald-700" },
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
              {greeting()}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.035em] sm:text-[40px] sm:leading-[1.05]">
              Hi {firstName}, what&apos;s on your mind?
            </h1>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
              {rollNumber && <span className="rounded-full border border-paper/20 px-3 py-1 font-mono tracking-wider">{rollNumber}</span>}
              {section && <span className="rounded-full border border-paper/20 px-3 py-1">{section}</span>}
              <span className="rounded-full border border-paper/20 px-3 py-1">Year 2</span>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/grievances/new" variant="saffron" size="lg">
                Raise New Grievance <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </ButtonLink>
              {rows.length > 0 && (
                <ButtonLink href="/tickets" variant="ghost" size="lg" className="border border-paper/20 !text-paper hover:!bg-paper/10">
                  My tickets
                </ButtonLink>
              )}
            </div>
            {rows.length > 0 && (
              <div className="mt-8 max-w-sm">
                <div className="flex justify-between text-xs text-paper/70">
                  <span>Resolved so far</span>
                  <span className="font-mono">{resolvedPct}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper/15">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${resolvedPct}%` }}
                    transition={{ duration: reduce ? 0 : 1.1, delay: 0.3, ease }}
                    className="h-full rounded-full bg-saffron-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* buddy + speech bubble */}
          <div className="relative mx-auto w-52 pt-16 sm:mr-10 sm:w-56 sm:pt-[72px]">
            <AnimatePresence mode="wait">
              <motion.p
                key={line}
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="absolute left-1/2 top-3 z-10 text-center w-max max-w-[230px] -translate-x-1/2 rounded-2xl bg-saffron-500 px-4 py-2.5 text-sm font-medium text-ink"
                aria-live="polite"
              >
                {line}
              </motion.p>
            </AnimatePresence>
            <div className="absolute inset-x-3 bottom-0 top-24 rounded-t-full bg-paper sm:top-28" />
            <Student mood={mood} className="relative w-full" onPoke={() => setPoke((p) => p + 1)} label="Your CONNECT buddy. Click to say hi." />
          </div>
        </div>
      </motion.section>

      {/* ---------- stats ---------- */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.06, ease }}
          >
            <Link
              href={s.href}
              className="group card relative block p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/25 hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-ink-soft">{s.label}</p>
                <span className={cn("grid size-9 place-items-center rounded-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110", s.tone)}>
                  <s.icon className="size-[18px]" />
                </span>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">
                <Counter value={s.value} duration={0.9} />
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors group-hover:text-brand-600">
                View <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </motion.div>
        ))}
      </section>

      {/* ---------- active ticket journeys ---------- */}
      {active.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <span className="eyebrow">In motion</span>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Where your tickets are</h2>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {active.slice(0, 4).map((t, i) => (
              <Journey key={t.id} t={t} index={i} reduce={!!reduce} />
            ))}
          </div>
        </section>
      )}

      {/* ---------- quick raise ---------- */}
      <section onMouseLeave={() => setHoverCat(null)}>
        <span className="eyebrow">Quick raise</span>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">What&apos;s it about?</h2>
        <p className="mt-1 text-sm text-muted">For serious issues only, like Wi-Fi down for days or a problem with faculty. Pick a topic and we&apos;ll open the form with it selected.</p>
        {quota && (
          <div className="mt-4">
            <QuotaMeter quota={quota} compact />
            {quota.blocked && <p className="mt-2 text-sm font-medium text-brand-600">{blockedMessage(quota)}</p>}
          </div>
        )}
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.2 } } }}
          className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {CATEGORY_TILES.map((t) => (
            <motion.div
              key={t.c}
              variants={{ hidden: { opacity: 0, y: 12, scale: 0.96 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease } } }}
            >
              <Link
                href={`/grievances/new?category=${encodeURIComponent(t.c)}`}
                onMouseEnter={() => setHoverCat(t)}
                onFocus={() => setHoverCat(t)}
                onBlur={() => setHoverCat(null)}
                className="group relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-ink hover:bg-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-saffron-300"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-saffron-100 text-ink transition-all duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-saffron-500">
                  <t.icon className="size-5" />
                </span>
                <span className="text-sm font-semibold text-ink transition-colors group-hover:text-paper">{t.c}</span>
                <ArrowUpRight className="absolute right-3 top-3 size-4 text-muted opacity-0 transition-all duration-300 group-hover:text-saffron-400 group-hover:opacity-100" />
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ---------- all tickets ---------- */}
      {rows.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <span className="eyebrow">History</span>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">Recent tickets</h2>
            </div>
            {rows.length > 5 && (
              <ButtonLink href="/tickets" variant="ghost" size="sm">
                View all
              </ButtonLink>
            )}
          </div>
          <TicketTable rows={rows.slice(0, 5)} showFilters={false} cols={{ coach: true }} emptyText="" />
        </section>
      )}
    </div>
  );
}

function Journey({ t, index, reduce }: { t: GrievanceRow; index: number; reduce: boolean }) {
  const step = STEP_OF[t.status];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15 + index * 0.08, ease }}
    >
      <Link
        href={`/tickets/${t.id}`}
        className="group card block p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ink/25 hover:shadow-lift"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted">{t.ticket_number}</p>
            <p className="mt-1 truncate font-semibold text-ink">{t.subject}</p>
            <p className="mt-0.5 text-xs text-muted">
              {t.category} · updated {timeAgo(t.updated_at)}
            </p>
          </div>
          <StatusBadge status={t.status} />
        </div>

        {/* three-step track */}
        <div className="relative mt-6">
          <div className="absolute left-4 right-4 top-4 h-0.5 rounded bg-line" />
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: step / 2 }}
            transition={{ duration: reduce ? 0 : 0.9, delay: 0.3 + index * 0.08, ease }}
            className="absolute left-4 right-4 top-4 h-0.5 origin-left rounded bg-saffron-500"
          />
          <ol className="relative flex justify-between">
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li key={s.label} className="flex flex-col items-center gap-2 text-center">
                  <span
                    className={cn(
                      "relative grid size-8 place-items-center rounded-full border-2 transition-colors",
                      done ? "border-ink bg-ink text-saffron-400" : current ? "border-ink bg-saffron-500 text-ink" : "border-line bg-white text-muted",
                    )}
                  >
                    {current && !reduce && <span className="absolute inset-0 animate-ping rounded-full bg-saffron-400/40" />}
                    <s.icon className="relative size-4" />
                  </span>
                  <span className={cn("text-[11px] font-medium", done || current ? "text-ink" : "text-muted")}>{s.label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs">
          <span className="text-muted">
            {t.status === "ESCALATED" ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-rose-700">
                <Siren className="size-3.5" /> Escalated to {t.escalated_to ?? "senior staff"}
              </span>
            ) : t.coach ? (
              <>Coach: <span className="font-medium text-ink">{t.coach.full_name}</span></>
            ) : (
              "Waiting for a coach"
            )}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-ink transition-colors group-hover:text-brand-600">
            Open <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
