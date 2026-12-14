import type { Status } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { cn } from "@/lib/format";

export const STATUS_STYLE: Record<Status, { pill: string; dot: string; hex: string }> = {
  OPEN: { pill: "bg-blue-50 text-blue-700 ring-blue-100", dot: "bg-[#3a5cf0]", hex: "#3a5cf0" },
  IN_PROGRESS: { pill: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500", hex: "#d97706" },
  RESOLVED: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-100", dot: "bg-emerald-500", hex: "#059669" },
  ESCALATED: { pill: "bg-rose-50 text-rose-700 ring-rose-100", dot: "bg-rose-500", hex: "#e11d48" },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STATUS_STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        s.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot, status === "IN_PROGRESS" && "animate-pulse")} />
      {STATUS_LABEL[status]}
    </span>
  );
}
