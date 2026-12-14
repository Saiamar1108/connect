import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SetupNotice } from "@/components/auth/setup-notice";

export default function SetupPage() {
  // Only useful before Supabase is connected; hide it once the site is live.
  if (isSupabaseConfigured()) redirect("/");
  return (
    <AuthShell title="Finish setting up" subtitle="One configuration step stands between you and a working portal.">
      <SetupNotice />
    </AuthShell>
  );
}
