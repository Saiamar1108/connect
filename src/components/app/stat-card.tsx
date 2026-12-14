"use client";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, CircleDot, Clock, Inbox, Layers, Loader, Ticket, UserX } from "lucide-react";
import { Counter } from "@/components/ui/counter";
import { cn } from "@/lib/format";

const ICONS = { AlertTriangle, CheckCircle2, CircleDot, Clock, Inbox, Layers, Loader, Ticket, UserX };
export type StatIcon = keyof typeof ICONS;

const tones = {
  brand: "bg-brand-50 text-brand-600",
  amber: "bg-amber-50 text-amber-600",
  emerald: "bg-emerald-50 text-emerald-600",
  rose: "bg-rose-50 text-rose-600",
  ink: "bg-ink text-white",
};

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  index = 0,
  hint,
}: {
  label: string;
  value: number;
  icon: StatIcon;
  tone?: keyof typeof tones;
  index?: number;
  hint?: string;
}) {
  const Icon = ICONS[icon];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      className="card p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-ink-soft">{label}</p>
        <span className={cn("grid size-9 place-items-center rounded-xl", tones[tone])}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-ink">
        <Counter value={value} duration={0.9} />
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </motion.div>
  );
}
