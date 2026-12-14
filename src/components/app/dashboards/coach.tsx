import type { SupabaseClient } from "@supabase/supabase-js";
import { CoachHome, type LastMessage } from "@/components/app/dashboards/coach-home";
import type { GrievanceRow, Profile } from "@/lib/types";

export async function CoachDashboard({ profile, rows, supabase }: { profile: Profile; rows: GrievanceRow[]; supabase: SupabaseClient }) {
  // Who spoke last on each active ticket? (RLS limits this to the coach's own tickets.)
  const activeIds = rows.filter((r) => r.status !== "RESOLVED").map((r) => r.id);
  const lastMessages: Record<string, LastMessage> = {};
  if (activeIds.length) {
    const { data } = await supabase
      .from("grievance_messages")
      .select("grievance_id, author_role, created_at")
      .in("grievance_id", activeIds)
      .order("created_at", { ascending: false });
    for (const m of data ?? []) if (!lastMessages[m.grievance_id]) lastMessages[m.grievance_id] = { role: m.author_role, at: m.created_at };
  }
  return (
    <CoachHome
      firstName={profile.full_name.split(" ")[0] || "Coach"}
      section={profile.departments?.code ?? null}
      rows={rows}
      lastMessages={lastMessages}
    />
  );
}
