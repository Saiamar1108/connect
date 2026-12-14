import type { SupabaseClient } from "@supabase/supabase-js";
import { VcHome, type StaffLite } from "@/components/app/dashboards/vc-home";
import type { HistoryLite } from "@/components/app/dashboards/hod-home";
import type { Department, GrievanceRow, Profile } from "@/lib/types";

export async function VcDashboard({
  profile,
  rows,
  departments,
  supabase,
}: {
  profile: Profile;
  rows: GrievanceRow[];
  departments: Department[];
  supabase: SupabaseClient;
}) {
  const [{ data: staff }, { data: history }, { data: reviews }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role, department_id").in("role", ["hod", "success_coach"]),
    rows.length
      ? supabase
          .from("grievance_history")
          .select("grievance_id, old_status, new_status, note, changed_by_name, created_at")
          .order("created_at", { ascending: false })
          .limit(2000)
      : Promise.resolve({ data: [] }),
    // If the weekly-review migration hasn't been run yet this just returns nothing.
    supabase.from("vc_reviews").select("grievance_id, reviewed_at"),
  ]);
  return (
    <VcHome
      name={profile.full_name}
      rows={rows}
      departments={departments}
      staff={(staff ?? []) as StaffLite[]}
      history={(history ?? []) as HistoryLite[]}
      reviews={Object.fromEntries((reviews ?? []).map((r) => [r.grievance_id as string, r.reviewed_at as string]))}
    />
  );
}
