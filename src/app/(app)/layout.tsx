import { Suspense } from "react";
import { Sidebar } from "@/components/app/sidebar";
import { PageTransition } from "@/components/app/page-transition";
import { requireProfile } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { profile } = await requireProfile();
  return (
    <div className="min-h-svh bg-mist">
      <Suspense>
        <Sidebar name={profile.full_name} role={profile.role} dept={profile.departments?.code} />
      </Suspense>
      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
}
