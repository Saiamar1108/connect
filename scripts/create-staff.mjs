#!/usr/bin/env node
// Create (or promote) a staff account. Run locally by an administrator only.
//
//   node --env-file=.env.local scripts/create-staff.mjs \
//     --username ankitha --password 'Choose-A-Strong-1' --name "<Coach Name>" \
//     --role success_coach --dept S01
//
// Staff sign in with --username + password (no email needed). Their account email is
// <username>@staff.connect.invalid, which is never emailed. Pass --email instead to use a real address.
// Run again with a new --password to reset a staff member's password.
//
// Roles: success_coach | hod | vc      (vc needs no --dept)
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from "@supabase/supabase-js";
import { parseArgs } from "node:util";

const { values: a } = parseArgs({
  options: {
    username: { type: "string" },
    email: { type: "string" },
    password: { type: "string" },
    name: { type: "string" },
    role: { type: "string" },
    dept: { type: "string" },
  },
});

const ROLES = ["success_coach", "hod", "vc"];
function fail(msg) {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local).");
if (a.username) {
  if (!/^[a-z0-9._-]{2,30}$/i.test(a.username)) fail("--username: use 2-30 letters, digits, dots, dashes or underscores.");
  a.email = `${a.username.toLowerCase()}@staff.connect.invalid`;
}
if (!a.email || !a.name || !a.role) fail("--username (or --email), --name and --role are required.");
if (!ROLES.includes(a.role)) fail(`--role must be one of ${ROLES.join(", ")}`);
if (a.role !== "vc" && !a.dept) fail("--dept (section code S01–S05) is required for success_coach and hod.");

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let departmentId = null;
if (a.dept) {
  const { data, error } = await admin.from("departments").select("id").eq("code", a.dept.toUpperCase()).single();
  if (error || !data) fail(`Section "${a.dept}" not found. Use S01, S02, S03, S04 or S05.`);
  departmentId = data.id;
}

// Find an existing auth user with this email, or create one.
let userId = null;
for (let page = 1; page < 50 && !userId; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) fail(error.message);
  const hit = data.users.find((u) => u.email?.toLowerCase() === a.email.toLowerCase());
  if (hit) userId = hit.id;
  if (data.users.length < 200) break;
}

if (!userId) {
  if (a.username && !a.password) fail("--password is required for username accounts (they have no email to recover with).");
  // --password is optional for real emails. Without it the account has no password: the person signs in
  // with an email code, or sets their own password via "Forgot password".
  const { data, error } = await admin.auth.admin.createUser({
    email: a.email,
    ...(a.password ? { password: a.password } : {}),
    email_confirm: true,
    user_metadata: { full_name: a.name },
  });
  if (error) fail(error.message);
  userId = data.user.id;
  console.log(`✔ Created auth user ${a.email}${a.password ? "" : " (no password: sign in with an email code, or use Forgot password)"}`);
} else {
  console.log(`• Auth user ${a.email} already exists — updating role`);
  if (a.password) {
    const { error } = await admin.auth.admin.updateUserById(userId, { password: a.password });
    if (error) fail(error.message);
    console.log("✔ Password reset");
  }
}

const { error: upErr } = await admin
  .from("profiles")
  .upsert({ id: userId, email: a.email, full_name: a.name, role: a.role, department_id: departmentId, student_id: null });
if (upErr) fail(upErr.message);

console.log(
  `✔ ${a.name} is now ${a.role}${a.dept ? ` (${a.dept.toUpperCase()})` : ""}. Sign in at /staff/login with ${a.username ? `username "${a.username.toLowerCase()}"` : a.email}.`,
);
