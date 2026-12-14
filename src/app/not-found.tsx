import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { Student } from "@/components/ui/student";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-mist px-6 text-center">
      <Logo />
      <Student mood="think" className="mt-10 w-36" pokeable label="A confused student" />
      <p className="mt-4 font-mono text-sm font-medium text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">We couldn&apos;t find that page</h1>
      <p className="mt-2 max-w-md text-ink-soft">It may have moved, or you may not have access to it.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
    </main>
  );
}
