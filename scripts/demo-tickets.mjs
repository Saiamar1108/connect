#!/usr/bin/env node
// Add or remove 5 DEMO grievances so you can see every status and screen in action.
//
//   node --env-file=.env.local scripts/demo-tickets.mjs add      # create them
//   node --env-file=.env.local scripts/demo-tickets.mjs remove   # delete them (and their messages/history)
//
// Demo tickets are marked by a subject that starts with "[Demo]". They are raised by the
// first student account (or --roll <roll number>) and go to that student's section coach.
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Run locally only.
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";

const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { roll: { type: "string" } } });
const cmd = positionals[0];
const MARK = "[Demo]";
const fail = (m) => (console.error(`✖ ${m}`), process.exit(1));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
if (!["add", "remove"].includes(cmd)) fail('Use "add" or "remove".');
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

if (cmd === "remove") {
  const { data, error } = await db.from("grievances").delete().like("subject", `${MARK}%`).select("ticket_number");
  if (error) fail(error.message);
  console.log(`✔ Removed ${data.length} demo ticket(s)${data.length ? `: ${data.map((d) => d.ticket_number).join(", ")}` : ""}`);
  process.exit(0);
}

// ---------- add ----------
const { count } = await db.from("grievances").select("id", { count: "exact", head: true }).like("subject", `${MARK}%`);
if (count) fail(`${count} demo ticket(s) already exist. Run "remove" first.`);

let q = db.from("profiles").select("id, full_name, phone, department_id, student_id").eq("role", "student");
if (a.roll) q = q.eq("student_id", a.roll.toUpperCase());
const { data: students, error: sErr } = await q.order("created_at").limit(1);
if (sErr) fail(sErr.message);
const student = students?.[0];
if (!student) fail("No student account found. Register one first.");

const ago = (h) => new Date(Date.now() - h * 3600_000).toISOString();

const TICKETS = [
  {
    category: "Hostel",
    subject: "Wi-Fi in Block C has been down for three days",
    description: "The Wi-Fi in Hostel Block C, 2nd floor, has not worked since Monday. We can't submit online assignments from our rooms.",
    status: "IN_PROGRESS",
    createdH: 52,
    history: [{ h: 30, from: "OPEN", to: "IN_PROGRESS", by: "coach", note: "Raised with the IT team" }],
    messages: [
      { h: 30, by: "coach", body: "Thanks for reporting this. I've raised it with the IT team and they're checking the router on your floor." },
      { h: 6, by: "student", body: "Still down this morning. Is there an update?" },
    ],
  },
  {
    category: "Examination",
    subject: "Hall ticket shows the wrong exam centre",
    description: "My hall ticket for the mid-semester exams lists the Main Block as my centre, but my section writes in the Science Block.",
    status: "OPEN",
    createdH: 3,
  },
  {
    category: "Fees",
    subject: "Charged twice for the semester fee",
    description: "The semester fee was debited twice from my account on the same day. I have attached the bank statement.",
    status: "RESOLVED",
    createdH: 120,
    history: [
      { h: 100, from: "OPEN", to: "IN_PROGRESS", by: "coach", note: "Sent to accounts office" },
      { h: 26, from: "IN_PROGRESS", to: "RESOLVED", by: "coach", note: "Refund processed" },
    ],
    messages: [
      { h: 100, by: "coach", body: "I've forwarded your statement to the accounts office." },
      { h: 26, by: "coach", body: "Accounts confirmed the duplicate payment. The refund was processed today and should reach you in 3–5 working days." },
      { h: 20, by: "student", body: "Got it, thank you so much!" },
    ],
  },
  {
    category: "Transport",
    subject: "College bus on Route 7 skips our stop",
    description: "For the last two weeks the Route 7 bus has not stopped at Gandhi Nagar in the morning. Several students are late every day.",
    status: "ESCALATED",
    escalated_to: "HOD",
    createdH: 75,
    history: [
      { h: 60, from: "OPEN", to: "IN_PROGRESS", by: "coach", note: "Spoke to the transport desk" },
      { h: 10, from: "IN_PROGRESS", to: "ESCALATED", by: "coach", note: "Needs a route change approved by the HOD" },
    ],
    messages: [{ h: 10, by: "coach", body: "This needs a route change, so I've escalated it to the HOD for approval." }],
  },
  {
    category: "Attendance",
    subject: "Marked absent for a lab I attended",
    description: "I was marked absent for the Data Structures lab last Thursday even though I attended and signed the register.",
    status: "OPEN",
    createdH: 70,
  },
];

const { data: coachRow } = await db.from("profiles").select("id, full_name").eq("role", "success_coach").eq("department_id", student.department_id).limit(1);
const coach = coachRow?.[0] ?? null;

for (const t of TICKETS) {
  const { data: g, error } = await db
    .from("grievances")
    .insert({
      student_id: student.id,
      category: t.category,
      subject: `${MARK} ${t.subject}`,
      description: t.description,
      contact_phone: student.phone,
    })
    .select("id, ticket_number, assigned_coach_id")
    .single();
  if (error) fail(error.message);
  const coachId = g.assigned_coach_id ?? coach?.id ?? null;

  // Backdate the ticket and its "submitted" history row so the timeline looks real.
  const lastH = Math.min(t.createdH, ...(t.history ?? []).map((x) => x.h), ...(t.messages ?? []).map((x) => x.h));
  await db.from("grievance_history").update({ created_at: ago(t.createdH) }).eq("grievance_id", g.id);

  for (const h of t.history ?? []) {
    await db.from("grievance_history").insert({
      grievance_id: g.id,
      changed_by: h.by === "coach" ? coachId : student.id,
      changed_by_name: h.by === "coach" ? (coach?.full_name ?? "Success Coach") : student.full_name,
      old_status: h.from,
      new_status: h.to,
      note: h.note,
      created_at: ago(h.h),
    });
  }
  for (const m of t.messages ?? []) {
    const author = m.by === "coach" ? coachId : student.id;
    if (!author) continue;
    const { data: msg } = await db.from("grievance_messages").insert({ grievance_id: g.id, author_id: author, message: m.body }).select("id").single();
    if (msg) await db.from("grievance_messages").update({ created_at: ago(m.h) }).eq("id", msg.id);
  }
  const { error: uErr } = await db
    .from("grievances")
    .update({ status: t.status, escalated_to: t.escalated_to ?? null, created_at: ago(t.createdH), updated_at: ago(lastH) })
    .eq("id", g.id);
  if (uErr) fail(uErr.message);
  console.log(`✔ ${g.ticket_number}  ${t.status.padEnd(11)}  ${t.subject}`);
}
console.log(`\nRaised by ${student.full_name} (${student.student_id}); assigned to ${coach?.full_name ?? "no coach yet"}.`);
console.log('Remove them any time with: node --env-file=.env.local scripts/demo-tickets.mjs remove');
