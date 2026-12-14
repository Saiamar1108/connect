import { requireProfile } from "@/lib/auth";
import { listGrievances } from "@/lib/data";
import { StudentDashboard } from "@/components/app/dashboards/student";
import { CoachDashboard } from "@/components/app/dashboards/coach";
import { HodDashboard } from "@/components/app/dashboards/hod";
import { VcDashboard } from "@/components/app/dashboards/vc";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { profile, supabase } = await requireProfile();
  const rows = await listGrievances(supabase);

  switch (profile.role) {
    case "student":
      return <StudentDashboard profile={profile} rows={rows} supabase={supabase} />;
    case "success_coach":
      return <CoachDashboard profile={profile} rows={rows} supabase={supabase} />;
    case "hod": {
      const { data: coaches } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("role", "success_coach")
        .eq("department_id", profile.department_id ?? -1)
        .order("full_name");
      return <HodDashboard profile={profile} rows={rows} coaches={coaches ?? []} supabase={supabase} />;
    }
    case "vc": {
      const { data: departments } = await supabase.from("departments").select("id, code, name").order("code");
      return <VcDashboard profile={profile} rows={rows} departments={departments ?? []} supabase={supabase} />;
    }
  }
}
