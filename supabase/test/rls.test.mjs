// Runs supabase/schema.sql in an in-memory Postgres (PGlite) with stubbed
// Supabase auth/storage schemas and checks every RLS / permission rule.
//   npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const schema = readFileSync(process.argv[2], "utf8").replace(/create extension[^;]+;/i, "");
const db = new PGlite();

const stubs = `
create role anon; create role authenticated; create role service_role; create role supabase_admin;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter table storage.objects enable row level security;
`;
const grants = `
grant usage on schema public, auth, storage to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function auth.uid(), auth.role() to anon, authenticated;
`;

await db.exec(stubs);
await db.exec(schema);
await db.exec(grants);

let pass = 0, fail = 0;
const ok = (cond, name, extra = "") => {
  if (cond) { pass++; console.log("  ✔", name); }
  else { fail++; console.log("  ✖", name, extra); }
};

const ids = {
  A: "00000000-0000-0000-0000-00000000000a",
  B: "00000000-0000-0000-0000-00000000000b",
  C1: "00000000-0000-0000-0000-0000000000c1",
  C2: "00000000-0000-0000-0000-0000000000c2",
  H: "00000000-0000-0000-0000-0000000000d1",
  V: "00000000-0000-0000-0000-0000000000e1",
};

async function as(uid, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); select set_config('request.jwt.claim.role', '${uid ? "authenticated" : "anon"}', false); set role ${uid ? "authenticated" : "anon"};`);
  try { return await fn(); } finally { await db.exec("reset role;"); }
}
async function tryq(sql, params) {
  try { return { rows: (await db.query(sql, params)).rows }; } catch (e) { return { error: e.message }; }
}

console.log("Setup");
const dept = async (code) => (await db.query("select id from departments where code=$1", [code])).rows[0].id;
const CSE = await dept("S01"), ECE = await dept("S02");
ok((await db.query("select count(*)::int n from departments")).rows[0].n === 5, "5 sections seeded (S01-S05)");

const mk = (id, email, meta) =>
  db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1,$2,$3)", [id, email, JSON.stringify(meta)]);
await mk(ids.A, "a@uni.edu", { full_name: "Asha A", student_id: "25mvcair0001", phone: "9999999999", department_id: String(CSE), year: "4", role: "vc" });
await mk(ids.B, "b@uni.edu", { full_name: "Bala B", student_id: "25MVCCSE0002", department_code: "s02" });
for (const [k, e, n] of [["C1", "c1@uni.edu", "Coach One"], ["C2", "c2@uni.edu", "Coach Two"], ["H", "h@uni.edu", "Hod Cse"], ["V", "v@uni.edu", "Vice Chancellor"]])
  await mk(ids[k], e, { full_name: n });

const roleA = (await db.query("select role, department_id, year from profiles where id=$1", [ids.A])).rows[0];
ok(roleA.role === "student", "role in signup metadata is ignored (student)", JSON.stringify(roleA));
ok(roleA.department_id === CSE && roleA.year === 2, "section copied, year forced to 2");
const dup = await tryq("insert into auth.users (id,email,raw_user_meta_data) values (gen_random_uuid(),'x@uni.edu',$1)", [JSON.stringify({ student_id: "25MVCAIR0001" })]);
ok((await db.query("select department_id from profiles where id=$1", [ids.B])).rows[0].department_id === ECE, "section code from signup maps to the section");
ok(!!dup.error, "duplicate student id is rejected");
const sidA = (await db.query("select student_id from profiles where id=$1", [ids.A])).rows[0].student_id;
ok(sidA === "25MVCAIR0001", "roll number stored uppercase", sidA);
for (const bad of ["21CSE001", "25MVCAIR12", "25MVCAIR123456", "25AB0003", "26MVCAIR0003", "25MVC-AIR0003"]) {
  const r = await tryq("insert into auth.users (id,email,raw_user_meta_data) values (gen_random_uuid(),$2,$1)", [JSON.stringify({ student_id: bad }), `${bad}@uni.edu`]);
  ok(!!r.error, `roll number ${bad} is rejected`);
}
const badUpd = await as(ids.B, () => tryq("update profiles set student_id='XYZ' where id=$1", [ids.B]));
ok(!!badUpd.error || (await db.query("select student_id from profiles where id=$1", [ids.B])).rows[0].student_id === "25MVCCSE0002", "student cannot change roll number");

// promote staff as admin (postgres)
await db.query("update profiles set role='success_coach', department_id=$1 where id in ($2,$3)", [CSE, ids.C1, ids.C2]);
await db.query("update profiles set role='hod', department_id=$1 where id=$2", [CSE, ids.H]);
await db.query("update profiles set role='vc' where id=$1", [ids.V]);

console.log("Student A submits");
const ins = await as(ids.A, () =>
  tryq(`insert into grievances (student_id, category, subject, description, status, assigned_coach_id, department_id)
        values ($1,'Hostel','Wifi down','The wifi has been down for days',
        'RESOLVED', null, $2) returning id, ticket_number, status, assigned_coach_id, department_id`, [ids.A, ECE]));
ok(!ins.error, "student can insert own grievance", ins.error);
const g = ins.rows?.[0];
ok(/^CON-\d{4}-0001$/.test(g?.ticket_number), `ticket number generated (${g?.ticket_number})`);
ok(g?.status === "OPEN", "status forced to OPEN");
ok(g?.department_id === CSE, "department forced from profile");
ok([ids.C1, ids.C2].includes(g?.assigned_coach_id), "auto-assigned to a section coach");
const ins2 = await as(ids.A, () => tryq(`insert into grievances (student_id, category, subject, description) values ($1,'Fees','Fee issue','Charged twice for fees') returning ticket_number`, [ids.A]));
ok(ins2.rows?.[0]?.ticket_number?.endsWith("-0002"), "second ticket is -0002");
const forge = await as(ids.A, () => tryq(`insert into grievances (student_id, category, subject, description) values ($1,'Fees','Forged','Pretending to be B')`, [ids.B]));
ok(!!forge.error, "student cannot file for another student");
const badAtt = await as(ids.A, () => tryq(`insert into grievances (student_id, category, subject, description, attachment_path) values ($1,'Fees','Att','Attachment path test', $2)`, [ids.A, `${ids.B}/x.pdf`]));
ok(!!badAtt.error, "attachment path must be in own folder");
const coachIns = await as(ids.C1, () => tryq(`insert into grievances (student_id, category, subject, description) values ($1,'Fees','Coach','Coach filing ticket')`, [ids.C1]));
ok(!!coachIns.error, "staff cannot file grievances");
ok((await db.query("select count(*)::int n from grievance_history where grievance_id=$1", [g.id])).rows[0].n === 1, "history row written on submit");

console.log("Student permissions");
const upd = await as(ids.A, () => tryq("update grievances set status='RESOLVED' where id=$1 returning id", [g.id]));
ok(!upd.error && upd.rows.length === 0, "student UPDATE affects 0 rows");
const rpcS = await as(ids.A, () => tryq("select update_grievance_status($1,'RESOLVED','x')", [g.id]));
ok(!!rpcS.error, "student cannot call update_grievance_status");
const roleUp = await as(ids.A, () => tryq("update profiles set role='vc' where id=$1", [ids.A]));
ok(!!roleUp.error, "student cannot change own role", JSON.stringify(roleUp));
const phoneUp = await as(ids.A, () => tryq("update profiles set phone='8888888888' where id=$1 returning id", [ids.A]));
ok(phoneUp.rows?.length === 1, "student can update own phone");
const bSees = await as(ids.B, () => tryq("select id from grievances"));
ok(bSees.rows.length === 0, "student B sees none of A's grievances");
const bProf = await as(ids.B, () => tryq("select id from profiles where id=$1", [ids.A]));
ok(bProf.rows.length === 0, "student B cannot read A's profile");
const del = await as(ids.A, () => tryq("delete from grievances where id=$1 returning id", [g.id]));
ok(del.rows?.length === 0, "student cannot delete grievance");

console.log("Coach");
const assigned = g.assigned_coach_id, other = assigned === ids.C1 ? ids.C2 : ids.C1;
ok((await as(assigned, () => tryq("select id from grievances where id=$1", [g.id]))).rows.length === 1, "assigned coach sees ticket");
ok((await as(other, () => tryq("select id from grievances where id=$1", [g.id]))).rows.length === 0, "other coach does not");
ok(!!(await as(other, () => tryq("select update_grievance_status($1,'IN_PROGRESS',null)", [g.id]))).error, "other coach cannot update");
const prog = await as(assigned, () => tryq("select update_grievance_status($1,'IN_PROGRESS','Looking into it')", [g.id]));
ok(!prog.error, "assigned coach sets IN_PROGRESS", prog.error);
ok((await as(assigned, () => tryq("select id, full_name from profiles where id=$1", [ids.A]))).rows.length === 1, "coach can read student's profile");
ok((await as(ids.A, () => tryq("select full_name from profiles where id=$1", [assigned]))).rows.length === 1, "student can read assigned coach's name");
const esc1 = await as(assigned, () => tryq("select escalate_grievance($1,'Needs HOD')", [g.id]));
ok(!esc1.error, "coach escalates to HOD", esc1.error);
let st = (await db.query("select status, escalated_to from grievances where id=$1", [g.id])).rows[0];
ok(st.status === "ESCALATED" && st.escalated_to === "HOD", "status ESCALATED → HOD");
ok(!!(await as(assigned, () => tryq("select update_grievance_status($1,'ESCALATED',null)", [g.id]))).error, "ESCALATED can't be set via status RPC");

console.log("HOD / VC");
ok((await as(ids.H, () => tryq("select id from grievances"))).rows.length === 2, "HOD sees section grievances");
const asg = await as(ids.H, () => tryq("select assign_coach($1,$2)", [g.id, other]));
ok(!asg.error, "HOD assigns another coach", asg.error);
ok(!!(await as(ids.H, () => tryq("select assign_coach($1,$2)", [g.id, ids.A]))).error, "HOD cannot assign a student as coach");
ok(!!(await as(assigned, () => tryq("select assign_coach($1,$2)", [g.id, assigned]))).error, "coach cannot assign");
ok((await as(assigned, () => tryq("select id from grievances where id=$1", [g.id]))).rows.length === 0, "previous coach loses access after reassignment");
const esc2 = await as(ids.H, () => tryq("select escalate_grievance($1,'Serious')", [g.id]));
ok(!esc2.error, "HOD escalates to VC", esc2.error);
st = (await db.query("select status, escalated_to from grievances where id=$1", [g.id])).rows[0];
ok(st.escalated_to === "VC", "escalated_to = VC");
ok((await as(ids.V, () => tryq("select id from grievances"))).rows.length === 2, "VC sees all grievances");
ok(!!(await as(ids.V, () => tryq("select escalate_grievance($1,null)", [g.id]))).error, "VC cannot escalate further");
ok(!(await as(ids.V, () => tryq("select update_grievance_status($1,'RESOLVED','Done')", [g.id]))).error, "VC resolves");
ok((await as(ids.B, () => tryq("select id from grievances"))).rows.length === 0, "still nothing for B");

console.log("Messages & history");
const m1 = await as(ids.A, () => tryq("insert into grievance_messages (grievance_id, author_id, message, author_role) values ($1,$2,'Thanks','vc') returning author_role, author_name", [g.id, ids.A]));
ok(m1.rows?.[0]?.author_role === "student" && m1.rows[0].author_name === "Asha A", "author role/name stamped by DB");
ok(!!(await as(ids.B, () => tryq("insert into grievance_messages (grievance_id, author_id, message) values ($1,$2,'hi')", [g.id, ids.B]))).error, "B cannot post on A's ticket");
ok(!!(await as(ids.A, () => tryq("insert into grievance_messages (grievance_id, author_id, message) values ($1,$2,'hi')", [g.id, ids.H]))).error, "cannot post as someone else");
ok((await as(ids.A, () => tryq("select * from grievance_history where grievance_id=$1", [g.id]))).rows.length >= 5, "student reads full history");
ok(!!(await as(ids.A, () => tryq("insert into grievance_history (grievance_id,new_status) values ($1,'RESOLVED')", [g.id]))).error, "history not writable by users");

console.log("Public tracking & stats");
const tr = await as(null, () => tryq("select track_ticket($1,$2) t", [g.ticket_number.toLowerCase(), "A@UNI.EDU"]));
ok(tr.rows?.[0]?.t?.status === "RESOLVED" && !("subject" in tr.rows[0].t), "anon track with matching email (no subject leaked)", tr.error);
const tr2 = await as(null, () => tryq("select track_ticket($1,$2) t", [g.ticket_number, "b@uni.edu"]));
ok(tr2.rows?.[0]?.t === null, "wrong email returns nothing");
ok(!!(await as(null, () => tryq("select id from grievances"))).error || (await as(null, () => tryq("select id from grievances"))).rows?.length === 0, "anon cannot read grievances");
const ps = await as(null, () => tryq("select public_stats() s"));
ok(ps.rows?.[0]?.s?.total === 2, "public_stats works for anon", ps.error);
ok(!!(await as(null, () => tryq("select update_grievance_status($1,'OPEN',null)", [g.id]))).error, "anon cannot call staff RPC");

console.log("Storage");
ok(!(await as(ids.A, () => tryq("insert into storage.objects (bucket_id, name) values ('attachments', $1)", [`${ids.A}/f.pdf`]))).error, "student uploads to own folder");
ok(!!(await as(ids.A, () => tryq("insert into storage.objects (bucket_id, name) values ('attachments', $1)", [`${ids.B}/f.pdf`]))).error, "cannot upload to another folder");
await db.query("update grievances set attachment_path=$1 where id=$2", [`${ids.A}/f.pdf`, g.id]);
ok((await as(other, () => tryq("select name from storage.objects"))).rows.length === 1, "assigned coach can read attachment");
ok((await as(ids.B, () => tryq("select name from storage.objects"))).rows.length === 0, "other student cannot read attachment");
ok((await db.query("select public from storage.buckets where id='attachments'")).rows[0].public === false, "bucket is private");

console.log("Ticket limits (2/day, 5/week, 3 unresolved)");
const L = "00000000-0000-0000-0000-0000000000f1";
await mk(L, "l@uni.edu", { full_name: "Limit Test", student_id: "25MVCAIR0099", department_code: "S01" });
let nRaise = 0;
const raise = () => as(L, () => tryq(`insert into grievances (student_id, category, subject, description) values ($1,'Hostel',$2,'Limit test description') returning ticket_number`, [L, `Limit ${++nRaise}`]));
const age = (sql) => db.query(`update grievances set ${sql} where student_id=$1`, [L]);
ok(!(await raise()).error && !(await raise()).error, "2 tickets in a day are allowed");
const q1 = await as(L, () => tryq("select my_ticket_quota() q"));
ok(q1.rows?.[0]?.q?.day_used === 2 && q1.rows[0].q.blocked === "day" && !!q1.rows[0].q.next_at, "quota shows the day limit reached", JSON.stringify(q1.rows?.[0]?.q ?? q1.error));
const seqBefore = (await db.query("select last_value from ticket_number_seq")).rows[0].last_value;
const third = await raise();
ok(/LIMIT_DAY/.test(third.error ?? ""), "3rd ticket in 24h is refused", third.error);
ok((await db.query("select last_value from ticket_number_seq")).rows[0].last_value === seqBefore, "refused ticket does not use up a ticket number");
await age("created_at = now() - interval '2 days'");
const r3 = await raise();
ok(!r3.error, "after 24h the student can raise again", r3.error);
const active = await raise();
ok(/LIMIT_ACTIVE/.test(active.error ?? ""), "4th unresolved ticket is refused (3 active max)", active.error);
await age("status = 'RESOLVED', created_at = now() - interval '2 days'");
const r4 = await raise(), r5 = await raise();
ok(!r4.error && !r5.error, "tickets 4 and 5 of the week are allowed", r4.error ?? r5.error);
const wk = await as(L, () => tryq("select my_ticket_quota() q"));
ok(wk.rows?.[0]?.q?.week_used === 5 && wk.rows[0].q.blocked === "week", "quota shows the week limit reached", JSON.stringify(wk.rows?.[0]?.q ?? wk.error));
await age("status = 'RESOLVED', created_at = now() - interval '2 days'");
const r6 = await raise();
ok(/LIMIT_WEEK/.test(r6.error ?? ""), "6th ticket in 7 days is refused", r6.error);
ok((await db.query("select count(*)::int n from grievances where student_id=$1", [L])).rows[0].n === 5, "exactly 5 tickets were saved this week");
await db.query("delete from grievances where student_id=$1", [L]);

console.log("VC weekly review marks");
const anyG = (await db.query("select id from grievances limit 1")).rows[0].id;
ok(!(await as(ids.V, () => tryq("insert into vc_reviews (grievance_id) values ($1)", [anyG]))).error, "VC can mark a ticket reviewed");
ok((await as(ids.V, () => tryq("select * from vc_reviews"))).rows.length === 1, "VC sees review marks");
ok(!!(await as(ids.H, () => tryq("insert into vc_reviews (grievance_id) values ($1) on conflict do nothing", [anyG]))).error || (await db.query("select reviewed_by from vc_reviews")).rows[0].reviewed_by === ids.V, "HOD cannot add review marks");
ok((await as(ids.H, () => tryq("select * from vc_reviews"))).rows.length === 0, "HOD cannot see review marks");
ok((await as(ids.A, () => tryq("select * from vc_reviews"))).rows.length === 0, "student cannot see review marks");
ok(!!(await as(ids.V, () => tryq("insert into vc_reviews (grievance_id, reviewed_by) values ($1,$2) on conflict (grievance_id) do update set reviewed_by = excluded.reviewed_by, reviewed_at = now()", [anyG, ids.H]))).error, "VC cannot record a review in someone else's name");
ok((await as(ids.V, () => tryq("delete from vc_reviews where grievance_id=$1 returning grievance_id", [anyG]))).rows?.length === 1, "VC can un-mark a review");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
