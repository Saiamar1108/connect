"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Clock, Inbox, MessageSquare, Sparkles } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Status } from "@/lib/types";
import { cn } from "@/lib/format";

const steps: { status: Status; title: string; note: string; icon: typeof Inbox }[] = [
  { status: "OPEN", title: "Grievance received", note: "Ticket created and routed to your section", icon: Inbox },
  { status: "IN_PROGRESS", title: "Success Coach assigned", note: "Your Success Coach is looking into it", icon: Clock },
  { status: "RESOLVED", title: "Resolved", note: "Router replaced in Block C, 2nd floor", icon: Check },
];

/** Animated ticket card. Pass `step` to drive it from outside (e.g. scroll); otherwise it auto-cycles. */
export function TicketPreview({ step: controlled, chips = true }: { step?: number; chips?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [auto, setAuto] = useState(0);
  const step = controlled ?? (reduce ? 2 : auto);

  useEffect(() => {
    if (reduce || controlled !== undefined) return;
    const t = setInterval(() => setAuto((s) => (s + 1) % 4), 2200);
    return () => clearInterval(t);
  }, [reduce, controlled]);

  const active = Math.min(step, 2);
  const status = steps[active].status;

  return (
    <div className="relative">

      <motion.div
        initial={{ opacity: 0, y: 30, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="card relative overflow-hidden p-6 shadow-lift sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-muted">TICKET</p>
            <p className="mt-1 font-mono text-lg font-semibold text-ink">CON-2026-0042</p>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={status}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25 }}
            >
              <StatusBadge status={status} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 rounded-xl bg-mist p-4">
          <p className="text-xs font-medium text-brand-700">Hostel</p>
          <p className="mt-1 font-medium text-ink">Wi-Fi outage in Block C for 3 days</p>
          <p className="mt-1 text-sm text-muted">Computer Science · Submitted 12 Mar 2026</p>
        </div>

        <ol className="mt-6 space-y-0">
          {steps.map((s, i) => {
            const done = i <= active;
            const Icon = s.icon;
            return (
              <li key={s.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                {i < steps.length - 1 && (
                  <span className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-0.5 overflow-hidden rounded bg-line">
                    <motion.span
                      className="block w-full bg-saffron-500"
                      initial={false}
                      animate={{ height: i < active ? "100%" : "0%" }}
                      transition={{ duration: 0.6, ease: "easeInOut" }}
                    />
                  </span>
                )}
                <motion.span
                  initial={false}
                  animate={{ scale: i === active ? [1, 1.12, 1] : 1 }}
                  transition={{ duration: 0.5 }}
                  className={cn(
                    "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border transition-colors duration-500",
                    done ? "border-ink bg-ink text-saffron-400" : "border-line bg-white text-muted",
                  )}
                >
                  <Icon className="size-4" />
                </motion.span>
                <div className={cn("pt-1 transition-opacity duration-500", done ? "opacity-100" : "opacity-45")}>
                  <p className="text-sm font-medium text-ink">{s.title}</p>
                  <p className="text-[13px] text-muted">{s.note}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </motion.div>

      {/* floating chips */}
      {chips && (<>
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0, y: reduce ? 0 : [0, -6, 0] }}
        transition={{ opacity: { delay: 0.8 }, x: { delay: 0.8 }, y: { duration: 4, repeat: Infinity, ease: "easeInOut" } }}
        className="card absolute -top-7 left-10 hidden items-center gap-2.5 px-3.5 py-2.5 sm:flex"
      >
        <span className="grid size-7 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <MessageSquare className="size-3.5" />
        </span>
        <span className="text-xs font-medium text-ink">New response from your coach</span>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0, y: reduce ? 0 : [0, 6, 0] }}
        transition={{ opacity: { delay: 1 }, x: { delay: 1 }, y: { duration: 5, repeat: Infinity, ease: "easeInOut" } }}
        className="card absolute -bottom-5 -right-4 hidden items-center gap-2 px-3.5 py-2.5 sm:flex"
      >
        <Sparkles className="size-4 text-brand-600" />
        <span className="text-xs font-medium text-ink">Tracked end-to-end</span>
      </motion.div>
      </>)}
    </div>
  );
}
