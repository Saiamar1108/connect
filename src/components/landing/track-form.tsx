"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Field, Input } from "@/components/ui/field";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge, STATUS_STYLE } from "@/components/ui/status-badge";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Student, type Mood } from "@/components/ui/student";

type Result = {
  ticket_number: string;
  category: string;
  status: Status;
  department: string | null;
  created_at: string;
  updated_at: string;
  history: { new_status: Status; created_at: string }[];
};

export function TrackForm({ configured }: { configured: boolean }) {
  const [ticket, setTicket] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (!/^CON-\d{4}-\d{4,}$/i.test(ticket.trim())) return setError("Ticket numbers look like CON-2026-0001.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter the email you registered with.");
    if (!configured) return setError("Ticket tracking needs Supabase to be configured.");
    setLoading(true);
    const { data, error } = await createClient().rpc("track_ticket", { p_ticket: ticket.trim(), p_email: email.trim() });
    setLoading(false);
    if (error) return setError("Could not look up the ticket. Please try again.");
    if (!data) return setError("No ticket matches that number and email.");
    setResult(data as Result);
  }

  const mood: Mood = loading ? "think" : error ? "think" : result ? (result.status === "RESOLVED" ? "happy" : "ask") : "wave";
  const line = loading
    ? "Looking it up..."
    : error
      ? "Hmm, can't find that one."
      : result
        ? result.status === "RESOLVED"
          ? "Resolved!"
          : "Here's where it stands."
        : "Got a ticket number?";

  // Collapse to the status path (skip non-status updates like reassignment)
  const path = result?.history.filter((h, i, arr) => i === 0 || h.new_status !== arr[i - 1].new_status) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3">
        <Student mood={mood} className="w-20 shrink-0" pokeable />
        <AnimatePresence mode="wait">
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="mb-5 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-2 text-sm text-ink shadow-soft"
          >
            {line}
          </motion.p>
        </AnimatePresence>
      </div>
      <form onSubmit={onSubmit} className="card space-y-5 p-6 sm:p-8" noValidate>
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Ticket number">
            <Input value={ticket} onChange={(e) => setTicket(e.target.value.toUpperCase())} placeholder="CON-2026-0001" className="font-mono" />
          </Field>
          <Field label="Registered email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@student.university.edu" />
          </Field>
        </div>
        <Button type="submit" loading={loading} className="w-full sm:w-auto">
          <Search className="size-4" /> Track ticket
        </Button>
      </form>

      <AnimatePresence mode="wait">
        {result && (
          <motion.div key={result.ticket_number} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-lg font-semibold text-ink">{result.ticket_number}</p>
                <p className="mt-1 text-sm text-muted">
                  {result.category} · {result.department ?? "—"}
                </p>
              </div>
              <StatusBadge status={result.status} />
            </div>
            <ol className="mt-8 flex flex-col gap-0 sm:flex-row">
              {path.map((h, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 * i }}
                  className="relative flex flex-1 gap-3 pb-5 sm:flex-col sm:pb-0"
                >
                  {i < path.length - 1 && (
                    <motion.span
                      className="absolute left-[7px] top-5 h-full w-0.5 origin-top bg-line sm:left-5 sm:top-[7px] sm:h-0.5 sm:w-[calc(100%-20px)] sm:origin-left"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.15 * i + 0.1, duration: 0.4 }}
                    />
                  )}
                  <span className="relative z-10 size-4 shrink-0 rounded-full ring-4 ring-white" style={{ background: STATUS_STYLE[h.new_status].hex }} />
                  <div className="sm:pr-4">
                    <p className="text-sm font-medium text-ink">{STATUS_LABEL[h.new_status]}</p>
                    <p className="text-xs text-muted">{formatDate(h.created_at, true)}</p>
                  </div>
                </motion.li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="text-sm text-muted">Last updated {formatDate(result.updated_at, true)}</p>
              <ButtonLink href="/login?next=/tickets" variant="secondary" size="sm">
                Sign in for full details & responses
              </ButtonLink>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
