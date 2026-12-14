import { requireProfile } from "@/lib/auth";
import { listGrievances } from "@/lib/data";
import { PageHeader } from "@/components/app/page-header";
import { TicketTable } from "@/components/app/ticket-table";
import { ButtonLink } from "@/components/ui/button";
import { STATUSES, type Status } from "@/lib/types";
import { FilePlus2 } from "lucide-react";

export const metadata = { title: "Tickets" };

const TITLES = {
  student: ["My tickets", "Every grievance you've raised, with its latest status."],
  success_coach: ["Assigned tickets", "Grievances assigned to you."],
  hod: ["Section tickets", "All grievances raised in your section."],
  vc: ["All grievances", "Every grievance across the university."],
} as const;

export default async function TicketsPage({ searchParams }: PageProps<"/tickets">) {
  const { profile, supabase } = await requireProfile();
  const rows = await listGrievances(supabase);
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as Status) ? (sp.status as Status) : "ALL";
  const [title, sub] = TITLES[profile.role];
  const staff = profile.role !== "student";

  return (
    <>
      <PageHeader
        title={title}
        sub={sub}
        action={
          !staff && (
            <ButtonLink href="/grievances/new">
              <FilePlus2 className="size-4" /> Raise New Grievance
            </ButtonLink>
          )
        }
      />
      <TicketTable
        key={status}
        rows={rows}
        initialStatus={status}
        cols={{ student: staff, coach: profile.role !== "success_coach", department: profile.role === "vc" }}
        emptyText={staff ? "No grievances to show." : "You haven't raised any grievances yet."}
      />
    </>
  );
}
