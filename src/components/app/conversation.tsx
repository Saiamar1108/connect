"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessagesSquare, Send } from "lucide-react";
import { addMessage } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/field";
import { ROLE_LABEL, type Message } from "@/lib/types";
import { cn, formatDate } from "@/lib/format";

export function Conversation({ gid, messages, meId, canReply }: { gid: string; messages: Message[]; meId: string; canReply: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setError(null);
    start(async () => {
      const r = await addMessage(gid, text);
      if (!r.ok) return setError(r.error);
      setText("");
      router.refresh();
    });
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <MessagesSquare className="size-4 text-brand-600" /> Conversation
      </h2>
      {messages.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No responses yet. Messages between you and staff will appear here.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((m) => {
              const mine = m.author_id === meId;
              const staff = m.author_role !== "student";
              return (
                <motion.li
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("flex", mine ? "justify-end" : "justify-start")}
                >
                  <div className={cn("max-w-[85%] rounded-2xl px-4 py-3", mine ? "rounded-br-md bg-ink text-paper" : staff ? "rounded-bl-md border border-brand-100 bg-brand-50" : "rounded-bl-md bg-mist")}>
                    <p className={cn("text-xs font-medium", mine ? "text-white/80" : "text-ink")}>
                      {mine ? "You" : m.author_name}{" "}
                      <span className={mine ? "text-white/60" : "text-muted"}>· {ROLE_LABEL[m.author_role]}</span>
                    </p>
                    <p className={cn("mt-1 whitespace-pre-wrap text-sm leading-relaxed", mine ? "text-white" : "text-ink")}>{m.message}</p>
                    <p className={cn("mt-1.5 text-[11px]", mine ? "text-white/60" : "text-muted")}>{formatDate(m.created_at, true)}</p>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
      {canReply && (
        <form onSubmit={send} className="mt-5 space-y-3 border-t border-line pt-5">
          {error && <Alert>{error}</Alert>}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a response…"
            rows={3}
            maxLength={4000}
            className="field resize-y"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
            }}
          />
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">⌘/Ctrl + Enter to send</p>
            <Button type="submit" size="sm" loading={pending} disabled={!text.trim()}>
              <Send className="size-3.5" /> Send
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
