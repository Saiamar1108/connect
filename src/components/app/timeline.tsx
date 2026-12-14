"use client";
import { motion } from "motion/react";
import { STATUS_STYLE } from "@/components/ui/status-badge";
import { STATUS_LABEL, type HistoryEntry } from "@/lib/types";
import { formatDate } from "@/lib/format";

export function Timeline({ history }: { history: HistoryEntry[] }) {
  return (
    <ol className="relative">
      {history.map((h, i) => {
        const last = i === history.length - 1;
        const changed = h.old_status !== h.new_status;
        return (
          <motion.li
            key={h.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.12, duration: 0.4 }}
            className="relative flex gap-4 pb-6 last:pb-0"
          >
            {!last && (
              <motion.span
                className="absolute left-[7px] top-5 w-0.5 origin-top rounded bg-line"
                style={{ height: "calc(100% - 12px)" }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: i * 0.12 + 0.2, duration: 0.4 }}
              />
            )}
            <span className="relative mt-1 grid size-4 shrink-0 place-items-center">
              {last && (
                <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ background: STATUS_STYLE[h.new_status].hex }} />
              )}
              <span className="relative size-3.5 rounded-full ring-4 ring-white" style={{ background: STATUS_STYLE[h.new_status].hex }} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">
                {changed ? (h.old_status ? `${STATUS_LABEL[h.old_status]} → ${STATUS_LABEL[h.new_status]}` : STATUS_LABEL[h.new_status]) : "Update"}
              </p>
              {h.note && <p className="mt-0.5 text-sm text-ink-soft">{h.note}</p>}
              <p className="mt-0.5 text-xs text-muted">
                {h.changed_by_name || "System"} · {formatDate(h.created_at, true)}
              </p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
