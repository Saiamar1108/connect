import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { GRIEVANCE_SELECT, STATUSES, type GrievanceRow, type Status } from "./types";

/** All grievances the current user may see — scoping is done by Postgres RLS. */
export async function listGrievances(supabase: SupabaseClient, limit = 1000) {
  const { data, error } = await supabase
    .from("grievances")
    .select(GRIEVANCE_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as GrievanceRow[];
}

export function countByStatus(rows: { status: Status }[]) {
  const c = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  rows.forEach((r) => c[r.status]++);
  return c;
}
