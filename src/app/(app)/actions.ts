"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { STATUSES, type Status } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

async function staffSession() {
  const session = await getSession();
  if (!session) return null;
  return session;
}

function done(gid: string): Result {
  revalidatePath(`/tickets/${gid}`);
  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  return { ok: true };
}

// Authorisation for all of these is enforced again inside Postgres
// (SECURITY DEFINER functions + RLS), not just here.

export async function updateStatus(gid: string, status: Status, note: string): Promise<Result> {
  const s = await staffSession();
  if (!s || s.profile.role === "student") return { ok: false, error: "Only staff can change ticket status." };
  if (!STATUSES.includes(status) || status === "ESCALATED") return { ok: false, error: "Invalid status." };
  const { error } = await s.supabase.rpc("update_grievance_status", { gid, new_status: status, note: note || null });
  if (error) return { ok: false, error: error.message };
  return done(gid);
}

export async function escalate(gid: string, note: string): Promise<Result> {
  const s = await staffSession();
  if (!s || !["success_coach", "hod"].includes(s.profile.role)) return { ok: false, error: "You can't escalate this ticket." };
  const { error } = await s.supabase.rpc("escalate_grievance", { gid, note: note || null });
  if (error) return { ok: false, error: error.message };
  return done(gid);
}

export async function assignCoach(gid: string, coachId: string): Promise<Result> {
  const s = await staffSession();
  if (!s || !["hod", "vc"].includes(s.profile.role)) return { ok: false, error: "Only HODs can assign coaches." };
  const { error } = await s.supabase.rpc("assign_coach", { gid, coach: coachId });
  if (error) return { ok: false, error: error.message };
  return done(gid);
}

export async function addMessage(gid: string, message: string): Promise<Result> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  const text = message.trim();
  if (!text) return { ok: false, error: "Write a message first." };
  if (text.length > 4000) return { ok: false, error: "Message is too long." };
  const { error } = await s.supabase.from("grievance_messages").insert({ grievance_id: gid, author_id: s.user.id, message: text });
  if (error) return { ok: false, error: "Could not send message." };
  return done(gid);
}

export async function markReviewed(gid: string, reviewed: boolean): Promise<Result> {
  const s = await getSession();
  if (!s || s.profile.role !== "vc") return { ok: false, error: "Only the Vice Chancellor can mark reviews." };
  const { error } = reviewed
    ? await s.supabase
        .from("vc_reviews")
        .upsert({ grievance_id: gid, reviewed_by: s.user.id, reviewed_at: new Date().toISOString() }, { onConflict: "grievance_id" })
    : await s.supabase.from("vc_reviews").delete().eq("grievance_id", gid);
  if (error) return { ok: false, error: error.message.includes("vc_reviews") ? "Run the weekly review update in Supabase first." : error.message };
  revalidatePath("/dashboard");
  return { ok: true };
}
