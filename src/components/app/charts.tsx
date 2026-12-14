"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { motion } from "motion/react";
import { STATUS_STYLE } from "@/components/ui/status-badge";
import { STATUS_LABEL, type Status } from "@/lib/types";

// Stack order chosen so adjacent colours stay distinguishable for colour-blind readers.
const STACK: Status[] = ["OPEN", "RESOLVED", "IN_PROGRESS", "ESCALATED"];

export type DeptDatum = { code: string; name: string } & Record<Status, number> & { total: number };

const axis = { fontSize: 12, fill: "#6a6e7a" };

function TooltipCard({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((a, p) => a + (p.value || 0), 0);
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs shadow-lift">
      <p className="mb-1.5 font-semibold text-ink">{label}</p>
      {payload
        .slice()
        .reverse()
        .map((p) => (
          <p key={p.name} className="flex items-center justify-between gap-6 text-ink-soft">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm" style={{ background: p.color }} />
              {p.name}
            </span>
            <span className="font-medium tabular-nums text-ink">{p.value}</span>
          </p>
        ))}
      {payload.length > 1 && (
        <p className="mt-1.5 flex justify-between border-t border-line pt-1.5 font-medium text-ink">
          <span>Total</span>
          <span className="tabular-nums">{total}</span>
        </p>
      )}
    </div>
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {STACK.map((s) => (
        <span key={s} className="flex items-center gap-1.5 text-xs text-ink-soft">
          <span className="size-2.5 rounded-sm" style={{ background: STATUS_STYLE[s].hex }} />
          {STATUS_LABEL[s]}
        </span>
      ))}
    </div>
  );
}

export function DepartmentChart({ data }: { data: DeptDatum[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="#efe7d8" />
          <XAxis dataKey="code" tickLine={false} axisLine={{ stroke: "#ebe3d4" }} tick={axis} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axis} />
          <Tooltip cursor={{ fill: "#f4eee3" }} content={<TooltipCard />} />
          {STACK.map((s, i) => (
            <Bar
              key={s}
              dataKey={s}
              name={STATUS_LABEL[s]}
              stackId="a"
              fill={STATUS_STYLE[s].hex}
              stroke="#fff"
              strokeWidth={2}
              maxBarSize={24}
              radius={i === STACK.length - 1 ? [4, 4, 0, 0] : 0}
              animationDuration={700}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PendingChart({ data }: { data: { code: string; pending: number }[] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid horizontal={false} stroke="#efe7d8" />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={axis} />
          <YAxis type="category" dataKey="code" tickLine={false} axisLine={false} tick={axis} width={56} />
          <Tooltip cursor={{ fill: "#f4eee3" }} content={<TooltipCard />} />
          <Bar
            dataKey="pending"
            name="Pending"
            fill="#13203b"
            maxBarSize={18}
            radius={[0, 4, 4, 0]}
            animationDuration={700}
            label={{ position: "right", fontSize: 12, fill: "#434a5e" }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Status distribution as labelled horizontal bars (easier to compare than a pie). */
export function StatusDistribution({ counts }: { counts: Record<Status, number> }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const order: Status[] = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED"];
  return (
    <div className="space-y-4">
      {order.map((s, i) => {
        const pct = total ? Math.round((counts[s] / total) * 100) : 0;
        return (
          <div key={s}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-ink-soft">
                <span className="size-2.5 rounded-sm" style={{ background: STATUS_STYLE[s].hex }} />
                {STATUS_LABEL[s]}
              </span>
              <span className="tabular-nums text-ink">
                <span className="font-medium">{counts[s]}</span> <span className="text-muted">· {pct}%</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-mist">
              <motion.div
                className="h-full rounded-full"
                style={{ background: STATUS_STYLE[s].hex }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
