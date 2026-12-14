import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import type { Profile, Role } from "./types";

/** Current user + profile, or null. Cached per request. */
export const getSession = cache(async () => {
  await connection(); // always render per request — never prerender auth state
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("*, departments(code, name)")
    .eq("id", user.id)
    .single<Profile>();
  if (!profile) return null;
  return { user, profile, supabase };
});

/** Server-side guard for protected pages. */
export async function requireProfile(roles?: Role[]) {
  await connection();
  if (!isSupabaseConfigured()) redirect("/setup");
  const session = await getSession();
  if (!session) redirect("/login");
  if (roles && !roles.includes(session.profile.role)) redirect("/dashboard");
  return session;
}
