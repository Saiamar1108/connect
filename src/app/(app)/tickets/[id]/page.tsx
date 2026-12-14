import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { StatusBadge } from "@/components/ui/status-badge";
import { Timeline } from "@/components/app/timeline";
import { Conversation } from "@/components/app/conversation";
import { StaffActions } from "@/components/app/staff-actions";
import { formatDate } from "@/lib/format";
import { GRIEVANCE_SELECT, type GrievanceRow, type HistoryEntry, type Message } from "@/lib/types";

export const metadata = { title: "Ticket" };

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink">{children}</dd>
    </div>
  );
}

export default async function TicketPage({ params }: PageProps<"/tickets/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { profile, supabase } = await requireProfile();

  const { data } = await supabase.from("grievances").select(GRIEVANCE_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound(); // RLS returns nothing if the user may not see it
  const g = data as unknown as GrievanceRow;

  const [{ data: history }, { data: messages }] = await Promise.all([
    supabase.from("grievance_history").select("*").eq("grievance_id", id).order("created_at"),
    supabase.from("grievance_messages").select("*").eq("grievance_id", id).order("created_at"),
  ]);

  let attachmentUrl: string | null = null;
  if (g.attachment_path) {
    const { data: signed } = await supabase.storage.from("attachments").createSignedUrl(g.attachment_path, 600);
    attachmentUrl = signed?.signedUrl ?? null;
  }

  const isStaff = profile.role !== "student";
  let coaches: { id: string; full_name: string }[] = [];
  if (profile.role === "hod" || profile.role === "vc") {
    const { data: c } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("role", "success_coach")
      .eq("department_id", g.department_id ?? -1)
      .order("full_name");
    coaches = c ?? [];
  }

  return (
    <>
      <Link href="/tickets" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-ink">
        <ArrowLeft className="size-4" /> All tickets
      </Link>

      <div className="card relative overflow-hidden p-6 sm:p-8">
                <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="font-mono text-sm font-medium text-brand-700">{g.ticket_number}</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-3xl">{g.subject}</h1>
            <p className="mt-2 text-sm text-muted">
              {g.category} · Submitted {formatDate(g.created_at, true)}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <StatusBadge status={g.status} className="text-sm" />
            {g.status === "ESCALATED" && g.escalated_to && (
              <span className="text-xs text-rose-600">Escalated to {g.escalated_to === "VC" ? "Vice Chancellor" : "HOD"}</span>
            )}
          </div>
        </div>
        <dl className="relative mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 lg:grid-cols-4">
          <Detail label="Student">
            {g.student?.full_name ?? "—"}
            {g.student?.student_id && <span className="block text-xs text-muted">{g.student.student_id}</span>}
          </Detail>
          <Detail label="Section">{g.department?.code ?? "—"}</Detail>
          <Detail label="Assigned Success Coach">{g.coach?.full_name ?? <span className="text-amber-600">Awaiting assignment</span>}</Detail>
          <Detail label="Last updated">{formatDate(g.updated_at, true)}</Detail>
          {isStaff && (
            <>
              <Detail label="Email">{g.student?.email ?? "—"}</Detail>
              <Detail label="Mobile">{g.contact_phone ?? g.student?.phone ?? "—"}</Detail>
            </>
          )}
        </dl>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="font-semibold text-ink">Description</h2>
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-soft">{g.description}</p>
            {g.attachment_path && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-mist p-3">
                <span className="grid size-10 place-items-center rounded-lg bg-white text-brand-600 shadow-soft">
                  <FileText className="size-5" />
                </span>
                <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{g.attachment_name ?? "Attachment"}</p>
                {attachmentUrl ? (
                  <a href={attachmentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-brand-700 shadow-soft hover:bg-brand-50">
                    <Download className="size-4" /> Open
                  </a>
                ) : (
                  <span className="text-xs text-muted">Unavailable</span>
                )}
              </div>
            )}
          </section>
          <Conversation gid={g.id} messages={(messages ?? []) as Message[]} meId={profile.id} canReply />
        </div>
        <div className="space-y-6">
          {isStaff && (
            <StaffActions
              key={`${g.status}-${g.assigned_coach_id}`}
              gid={g.id}
              role={profile.role}
              status={g.status}
              escalatedTo={g.escalated_to}
              coachId={g.assigned_coach_id}
              coaches={coaches}
            />
          )}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-5 font-semibold text-ink">Status history</h2>
            <Timeline history={(history ?? []) as HistoryEntry[]} />
          </section>
        </div>
      </div>
    </>
  );
}
