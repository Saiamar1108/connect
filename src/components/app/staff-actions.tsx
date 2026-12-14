"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowUpCircle, CheckCircle2, CircleDot, Loader, UserCog } from "lucide-react";
import { assignCoach, escalate, updateStatus } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Alert, Select } from "@/components/ui/field";
import { STATUS_LABEL, type Role, type Status } from "@/lib/types";
import { cn } from "@/lib/format";

const OPTIONS: { s: Exclude<Status, "ESCALATED">; icon: typeof CircleDot; cls: string }[] = [
  { s: "OPEN", icon: CircleDot, cls: "data-[on=true]:border-blue-400 data-[on=true]:bg-blue-50 data-[on=true]:text-blue-700" },
  { s: "IN_PROGRESS", icon: Loader, cls: "data-[on=true]:border-amber-400 data-[on=true]:bg-amber-50 data-[on=true]:text-amber-700" },
  { s: "RESOLVED", icon: CheckCircle2, cls: "data-[on=true]:border-emerald-400 data-[on=true]:bg-emerald-50 data-[on=true]:text-emerald-700" },
];

export function StaffActions({
  gid,
  role,
  status,
  escalatedTo,
  coachId,
  coaches,
}: {
  gid: string;
  role: Role;
  status: Status;
  escalatedTo: "HOD" | "VC" | null;
  coachId: string | null;
  coaches: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [target, setTarget] = useState<Status>(status === "ESCALATED" ? "IN_PROGRESS" : status);
  const [note, setNote] = useState("");
  const [coach, setCoach] = useState(coachId ?? "");
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  function run(key: string, fn: () => Promise<{ ok: boolean; error?: string }>, success: string) {
    setMsg(null);
    setBusy(key);
    start(async () => {
      const r = await fn();
      setBusy(null);
      if (!r.ok) return setMsg({ tone: "error", text: r.error ?? "Something went wrong." });
      setMsg({ tone: "success", text: success });
      setNote("");
      router.refresh();
    });
  }

  const canEscalate = (role === "success_coach" && !(status === "ESCALATED" && escalatedTo)) || (role === "hod" && escalatedTo !== "VC");
  const escalateLabel = role === "success_coach" ? "Escalate to HOD" : "Escalate to Vice Chancellor";

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-ink">Manage ticket</h2>
      {msg && (
        <div className="mt-4">
          <Alert tone={msg.tone}>{msg.text}</Alert>
        </div>
      )}

      <p className="mt-5 text-sm font-medium text-ink">Update status</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {OPTIONS.map(({ s, icon: Icon, cls }) => (
          <button
            key={s}
            type="button"
            data-on={target === s}
            onClick={() => setTarget(s)}
            className={cn("flex flex-col items-center gap-1.5 rounded-xl border border-line px-2 py-3 text-xs font-medium text-ink-soft transition hover:border-brand-200", cls)}
          >
            <Icon className="size-4" />
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="Optional note for the history (visible to the student)"
        className="field mt-3 resize-y text-sm"
      />
      <Button
        className="mt-3 w-full"
        loading={pending && busy === "status"}
        disabled={pending || target === status}
        onClick={() => run("status", () => updateStatus(gid, target, note), `Status updated to ${STATUS_LABEL[target]}.`)}
      >
        {target === "RESOLVED" ? "Mark as resolved" : "Save status"}
      </Button>

      {canEscalate && (
        <Button
          variant="secondary"
          className="mt-2 w-full hover:!border-rose-200 hover:!text-rose-700"
          loading={pending && busy === "escalate"}
          disabled={pending}
          onClick={() => {
            if (confirm(`${escalateLabel}? Add a note in the box above to explain why.`))
              run("escalate", () => escalate(gid, note), role === "success_coach" ? "Escalated to your HOD." : "Escalated to the Vice Chancellor.");
          }}
        >
          <ArrowUpCircle className="size-4" /> {escalateLabel}
        </Button>
      )}

      {(role === "hod" || role === "vc") && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="flex items-center gap-2 text-sm font-medium text-ink">
            <UserCog className="size-4 text-brand-600" /> Assign Success Coach
          </p>
          {coaches.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No Success Coaches exist in this section yet.</p>
          ) : (
            <div className="mt-2 flex gap-2">
              <Select value={coach} onChange={(e) => setCoach(e.target.value)} className="text-sm">
                <option value="">Select a coach</option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </Select>
              <Button
                variant="dark"
                loading={pending && busy === "assign"}
                disabled={pending || !coach || coach === coachId}
                onClick={() => run("assign", () => assignCoach(gid, coach), "Success Coach assigned.")}
              >
                Assign
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
