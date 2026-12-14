import type { SupabaseClient } from "@supabase/supabase-js";
import { StudentHome } from "@/components/app/dashboards/student-home";
import { getQuota } from "@/lib/quota";
import type { GrievanceRow, Profile } from "@/lib/types";

export async function StudentDashboard({ profile, rows, supabase }: { profile: Profile; rows: GrievanceRow[]; supabase: SupabaseClient }) {
  const quota = await getQuota(supabase);
  return (
    <StudentHome
      firstName={profile.full_name.split(" ")[0] || "there"}
      rollNumber={profile.student_id}
      section={profile.departments?.code ?? null}
      rows={rows}
      quota={quota}
    />
  );
}
