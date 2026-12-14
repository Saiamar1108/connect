import { Navbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { CallToAction, CategoryRibbon, Features, Stats } from "@/components/landing/sections";
import { TicketStory } from "@/components/landing/ticket-story";
import { ScrollProgress } from "@/components/landing/motion-fx";
import { Footer } from "@/components/landing/footer";
import { getSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

async function loadStats() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("public_stats");
    if (error || !data) return null;
    return data as { total: number; resolved: number; departments: number };
  } catch {
    return null;
  }
}

export default async function Home() {
  const [session, stats] = await Promise.all([getSession(), loadStats()]);
  return (
    <>
      <ScrollProgress />
      <Navbar signedIn={Boolean(session)} />
      <main className="flex-1">
        <Hero />
        <CategoryRibbon />
        <TicketStory />
        <Features />
        <Stats stats={stats} />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
