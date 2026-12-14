import { requireProfile } from "@/lib/auth";
import { PageHeader } from "@/components/app/page-header";
import { GrievanceForm } from "@/components/app/grievance-form";
import { QuotaBlocked, QuotaMeter } from "@/components/app/quota-meter";
import { getQuota } from "@/lib/quota";
import { CATEGORIES, type Category } from "@/lib/types";

export const metadata = { title: "Raise a grievance" };

export default async function NewGrievancePage({ searchParams }: PageProps<"/grievances/new">) {
  const { profile, supabase } = await requireProfile(["student"]);
  const quota = await getQuota(supabase);
  const raw = (await searchParams).category;
  const initialCategory = CATEGORIES.find((c) => c === raw) as Category | undefined;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="New grievance" title="Raise a grievance" sub="Tell us what's wrong. Only the staff handling your ticket can see it." />
      {quota?.blocked ? (
        <QuotaBlocked quota={quota} />
      ) : (
        <>
      {quota && (
        <div className="mb-6">
          <p className="mb-2 text-sm font-medium text-ink">Your ticket allowance</p>
          <QuotaMeter quota={quota} />
        </div>
      )}
      <GrievanceForm
        initialCategory={initialCategory}
        student={{
          id: profile.id,
          full_name: profile.full_name,
          student_id: profile.student_id,
          department: profile.departments?.code ?? null,
          email: profile.email,
          phone: profile.phone,
          year: profile.year,
        }}
      />
        </>
      )}
    </div>
  );
}
