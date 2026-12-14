import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";
import { ButtonLink } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const session = await getSession();
  return (
    <AuthShell title="Choose a new password" subtitle="Pick something you don't use anywhere else.">
      {session ? (
        <ResetForm />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-ink-soft">This reset link has expired or was already used. Request a new one.</p>
          <ButtonLink href="/forgot-password">Request a new link</ButtonLink>
        </div>
      )}
    </AuthShell>
  );
}
