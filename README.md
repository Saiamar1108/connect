# CONNECT

**Your Voice Matters. We're Listening.**

CONNECT is a university grievance portal. Students create an account, raise grievances, get a unique ticket number (`CON-2026-0001`) and track progress. Success Coaches, HODs and the Vice Chancellor each get their own dashboard to manage and monitor grievances.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Auth, Postgres, Storage), Motion for React, Lucide icons and Recharts.

---

## Features

| Role | What they can do |
|---|---|
| **Student** | Register, log in and out, reset password, raise grievances with an optional private attachment, see the ticket number on submit, view their tickets, status timeline and staff responses, reply to staff |
| **Success Coach** | See grievances assigned to them, read student details, update status (Open / In Progress / Resolved), respond, escalate to HOD |
| **HOD** | See every grievance in their section, assign or reassign Success Coaches, monitor pending, resolved and escalated tickets, respond, escalate to the Vice Chancellor |
| **Vice Chancellor** | University-wide overview: status totals, section-wise chart, status distribution, pending by section, recent grievances. Can view, respond to and update any grievance |
| **Anyone** | Landing page, and public ticket tracking by ticket number plus registered email. Tracking shows status only, never grievance details |

New grievances are **auto-assigned** to the Success Coach in the student's section who has the fewest open tickets. The HOD can reassign.

### Ticket statuses
`OPEN` → `IN_PROGRESS` → `RESOLVED`, plus `ESCALATED`, which records whether a ticket went to the HOD or the VC. Every change is written to `grievance_history` along with who made it, a note and a timestamp.

---

## 1. Installation

Requirements: Node.js 20 or newer and a free [Supabase](https://supabase.com) project.

```bash
npm install
cp .env.example .env.local
```

## 2. Environment variables

| Variable | Where to find it | Used by |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | App |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` / publishable key | App |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key | **Only** `scripts/create-staff.mjs`, run locally |

> ⚠️ Never add the service role key to Vercel, never prefix it with `NEXT_PUBLIC_`, and never commit `.env.local`. The web app does not use it at all. Every request runs as the signed-in user, under Row Level Security.

Without the Supabase variables the landing page still renders, and the auth pages show a "Supabase is not configured" notice instead of failing.

## 3. Supabase configuration

1. **Create the database.** In Supabase, open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates:
   - the tables `departments`, `profiles`, `grievances`, `grievance_messages` and `grievance_history`, with 5 seeded sections, S01 to S05 (stored in the `departments` table; edit its `insert` block to change them)
   - the database-generated ticket numbers (a sequence plus a trigger)
   - the trigger that creates a profile for each new user (always with the role `student`)
   - Row Level Security policies on every table
   - the permission-checked staff functions `update_grievance_status`, `escalate_grievance` and `assign_coach`
   - the public `track_ticket` and `public_stats` functions
   - the private `attachments` storage bucket and its policies
2. **Auth URLs.** Under **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (your production URL once deployed)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback`
3. **Email confirmation (optional).** If **Authentication → Providers → Email → Confirm email** is on, students must click the email link before they can sign in. Turn it off for quicker local testing. Supabase's built-in email has a low hourly limit, so configure custom SMTP for production.

## 4. Creating staff accounts

Public registration **always** creates students. The database ignores any role sent from the browser, and users cannot change their own `role`, `department_id`, `email` or `student_id`. Only an administrator can create staff.

Student roll numbers must be `25`, then 3–8 letters, then 3–5 digits (for example `25MVCAIR0003`); the database rejects anything else. Every student is in year 2, so there is no year field.

**Option A: script (recommended).** Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`, then run:

```bash
# Success Coach for section S01
node --env-file=.env.local scripts/create-staff.mjs --username coach.s01 --password 'Choose-A-Strong-1' --name "<Coach Name>" --role success_coach --dept S01

# HOD for section S01
node --env-file=.env.local scripts/create-staff.mjs --username hod.s01 --password 'Choose-A-Strong-2' --name "<HOD Name>" --role hod --dept S01

# Vice Chancellor (no section)
node --env-file=.env.local scripts/create-staff.mjs --username vc --password 'Choose-A-Strong-3' --name "<VC Name>" --role vc
```

Running it for an email that already exists updates that user's role and section instead.

**Option B: Supabase dashboard.**
1. **Authentication → Users → Add user**: enter the email and password and tick *Auto confirm*.
2. In the **SQL Editor**, run:
   ```sql
   update public.profiles
      set role = 'hod',  -- or 'success_coach' / 'vc'
          full_name = '<HOD Name>',
          department_id = (select id from public.departments where code = 'S01')  -- null for vc
    where email = 'hod.cse@uni.edu';
   ```

Staff sign in at **`/staff/login`** with their **username and password** (no email needed; email codes are for students only) and are taken to the dashboard for their role. To reset a staff password, run the same command again with a new `--password`. Section codes: `S01, S02, S03, S04, S05`.

> Create at least one Success Coach per section. Without one, new tickets stay unassigned until the HOD assigns someone.

## 5. Run locally

```bash
npm run dev
```

Open http://localhost:3000.

**Try the whole flow:**
1. Create a Success Coach, HOD (both S01) and a VC with the script.
2. Register a student in *Computer Science & Engineering* at `/register`, then raise a grievance with an attachment. Note the ticket number.
3. Track it at `/track` using the ticket number and the student's email.
4. Sign in as the coach at `/staff/login`: open the ticket, reply, set it to *In Progress*, then *Escalate to HOD*.
5. Sign in as the HOD: reassign the coach, reply, escalate to the VC.
6. Sign in as the VC: see the charts, then resolve the ticket.
7. Sign back in as the student: the timeline and every response are there.

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## 6. Deploy (Vercel)

**Before you deploy:** run every SQL file in Supabase once (`supabase/schema.sql` for a new project, or the files in `supabase/migrations/` in order for an existing one), and run `npm run test:db`, `npm run lint` and `npm run build` locally.

1. Push the repository to GitHub (check `.env.local` is **not** in the commit; `.gitignore` excludes it).
2. In [Vercel](https://vercel.com/new), import the repository. The framework is detected as Next.js; keep the default build settings.
3. Under **Environment Variables**, add exactly two, for Production and Preview:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your publishable key (`sb_publishable_…`)

   Do **not** add `SUPABASE_SERVICE_ROLE_KEY`. The website never uses it; it stays on the admin's computer for `scripts/`.
4. Deploy. Note the URL, for example `https://connect-xyz.vercel.app`.
5. In Supabase → **Authentication → URL Configuration**:
   - **Site URL**: your Vercel URL
   - **Redirect URLs**: add `https://<your-vercel-url>/auth/callback` (keep the localhost one for development)
6. In Supabase → **Authentication**, before real students sign up:
   - turn **Confirm email** back on (Sign In / Providers → User Signups);
   - connect your own email sender under **Emails → SMTP Settings** (the built-in sender only reaches your team, about 2 emails an hour);
   - add `{{ .Token }}` to the **Magic Link** email template so students receive their sign-in code.
7. Remove demo data (`node --env-file=.env.local scripts/demo-tickets.mjs remove`) and change any staff passwords that were shared in chat or messages.

The site sends security headers on every response (no framing, no MIME sniffing, strict referrer, HSTS), hides signed-in pages from search engines (`/robots.txt`) and shows a friendly error page if something fails.

---

## Security model

- **Row Level Security on every table.** Students see only their own grievances. Coaches see only the ones assigned to them. HODs see their section's. The VC sees all. Profiles are readable only where a relationship exists (for example, a student can see their assigned coach's name).
- **No `UPDATE` or `DELETE` policy on grievances.** Status changes, escalations and assignments go only through `SECURITY DEFINER` functions that check the caller's role and write the history row in the same transaction. Students cannot change a status even by calling the API directly.
- **Inserts are hardened by a trigger.** The ticket number, status (`OPEN`), section, year and assigned coach are set by the database, whatever the client sends.
- **Message authors are stamped by the database.** A user cannot post as someone else or fake a staff role.
- **Attachments are private.** They are stored in a private bucket under `<user-id>/…`. Students can only upload to their own folder. Files are readable only by people who can view the linked grievance, through signed URLs that expire after 10 minutes.
- **Routes are protected on the server.** `src/proxy.ts` refreshes the session and redirects signed-out users away from `/dashboard`, `/tickets` and `/grievances`. Every protected page also checks the session and role on the server (`requireProfile`), and server actions check again before calling the database.

`npm run test:db` runs the schema in an in-memory Postgres (PGlite) and runs 82 checks covering role injection at signup, cross-student access, status changes by students, the escalation chain, reassignment, storage folders, anonymous access, ticket limits and the VC review marks.

## Project structure

```
supabase/schema.sql          Database, RLS, functions, storage (run once)
scripts/create-staff.mjs     Admin-only staff account creation
src/proxy.ts                 Session refresh and route protection
src/lib/                     Supabase clients, auth guard, types, helpers
src/app/page.tsx             Landing page
src/app/track/               Public ticket tracking
src/app/(auth)/              Student login/register, staff login, password reset
src/app/auth/                Email-link callback and sign-out route handlers
src/app/(app)/               Signed-in area: dashboard, tickets, ticket detail, new grievance, server actions
src/components/landing/      Hero, animated ticket preview, sections, navbar, footer
src/components/app/          Sidebar, dashboards, charts, ticket table, timeline, conversation, staff actions
src/components/ui/           Buttons, fields, status badge, reveal and counter animations
```

Animations respect the operating system's *reduce motion* setting (`MotionConfig reducedMotion="user"`).
