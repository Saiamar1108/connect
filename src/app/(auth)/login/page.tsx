import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Student login" };

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to raise and track your grievances.">
      <Suspense>
        <LoginForm mode="student" />
      </Suspense>
    </AuthShell>
  );
}
