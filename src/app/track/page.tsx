import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { TrackForm } from "@/components/landing/track-form";
import { getSession } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = { title: "Track your ticket" };

export default async function TrackPage() {
  const session = await getSession();
  return (
    <>
      <Navbar signedIn={Boolean(session)} />
      <main className="relative flex-1 overflow-hidden pt-32 pb-24">
        <div className="dot-bg absolute inset-x-0 top-0 -z-10 h-96 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="container-x max-w-3xl">
          <span className="eyebrow">Track Ticket</span>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">Where&apos;s my grievance?</h1>
          <p className="mt-3 text-lg text-ink-soft">
            Enter your ticket number and the email you registered with. We only show the status, never the details.
          </p>
          <div className="mt-10">
            <TrackForm configured={isSupabaseConfigured()} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
