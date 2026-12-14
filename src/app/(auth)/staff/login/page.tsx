import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Staff login" };

export default async function StaffLoginPage() {
  const session = await getSession();
  if (session && session.profile.role !== "student") redirect("/dashboard");
  return (
    <AuthShell
      aside="staff"
      title="Staff sign in"
      subtitle="For Success Coaches, Heads of Department and the Vice Chancellor's office."
    >
      <Suspense>
        <LoginForm mode="staff" />
      </Suspense>
      <p className="mt-6 rounded-xl bg-mist px-4 py-3 text-[13px] text-muted">
        Staff accounts are created by the system administrator. Contact them if you need access.
      </p>
    </AuthShell>
  );
}
