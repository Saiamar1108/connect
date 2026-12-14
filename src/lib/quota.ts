import type { SupabaseClient } from "@supabase/supabase-js";

export type Quota = {
  per_day: number;
  per_week: number;
  active: number;
  day_used: number;
  week_used: number;
  active_used: number;
  blocked: "day" | "week" | "active" | null;
  next_at: string | null;
};

/** The signed-in student's ticket allowance. Null if the limits migration hasn't been run yet. */
export async function getQuota(supabase: SupabaseClient): Promise<Quota | null> {
  const { data, error } = await supabase.rpc("my_ticket_quota");
  if (error || !data) return null;
  return data as Quota;
}

/** Turns the database's "LIMIT_DAY: …" error into the friendly sentence after the code. */
export function friendlyLimitError(message: string) {
  const m = message.match(/LIMIT_(?:DAY|WEEK|ACTIVE):\s*([\s\S]*)$/);
  return m ? m[1] : null;
}
