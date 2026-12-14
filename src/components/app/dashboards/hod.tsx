import type { SupabaseClient } from "@supabase/supabase-js";
import { HodHome, type HistoryLite } from "@/components/app/dashboards/hod-home";
import type { GrievanceRow, Profile } from "@/lib/types";

export async function HodDashboard({
  profile,
  rows,
  coaches,
  supabase,
}: {
  profile: Profile;
  rows: GrievanceRow[];
  coaches: { id: string; full_name: string }[];
  supabase: SupabaseClient;
}) {
  // Status history for the section (RLS scopes it to this HOD's section).
  const ids = rows.map((r) => r.id);
  let history: HistoryLite[] = [];
  if (ids.length) {
    const { data } = await supabase
      .from("grievance_history")
      .select("grievance_id, old_status, new_status, note, changed_by_name, created_at")
      .in("grievance_id", ids)
      .order("created_at", { ascending: false });
    history = (data ?? []) as HistoryLite[];
  }
  return (
    <HodHome
      firstName={profile.full_name.split(" ")[0] || "HOD"}
      section={profile.departments?.code ?? null}
      rows={rows}
      coaches={coaches}
      history={history}
    />
  );
}
