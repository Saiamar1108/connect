-- =====================================================================
-- CONNECT — University Grievance Management
-- Run this whole file once in Supabase → SQL Editor → New query → Run.
-- It is idempotent enough to re-run on a fresh project.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'success_coach', 'hod', 'vc');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.grievance_status as enum ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table if not exists public.departments (
  id          serial primary key,
  code        text not null unique,
  name        text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null default '',
  email          text not null default '',
  student_id     text,
  phone          text,
  department_id  int references public.departments (id),
  year           int not null default 2 check (year = 2),   -- every student is in year 2
  role           public.user_role not null default 'student',
  created_at     timestamptz not null default now()
);

-- Roll numbers: 25, then 3-8 letters, then 3-5 digits, e.g. 25ABCDE0001. Staff have none.
alter table public.profiles drop constraint if exists profiles_student_id_format;
alter table public.profiles add constraint profiles_student_id_format
  check (student_id is null or student_id ~ '^25[A-Z]{3,8}[0-9]{3,5}$');

create unique index if not exists profiles_student_id_key
  on public.profiles (lower(student_id)) where student_id is not null and student_id <> '';

create sequence if not exists public.ticket_number_seq;

create table if not exists public.grievances (
  id                 uuid primary key default gen_random_uuid(),
  ticket_number      text not null unique,
  student_id         uuid not null references public.profiles (id) on delete cascade,
  department_id      int references public.departments (id),
  assigned_coach_id  uuid references public.profiles (id) on delete set null,
  category           text not null check (category in (
                       'Academic Issues','Attendance','Examination','Results','Faculty Related',
                       'Fees','Hostel','Transport','Infrastructure','Other')),
  subject            text not null check (char_length(subject) between 3 and 200),
  description        text not null check (char_length(description) between 10 and 5000),
  contact_phone      text,
  year               int,
  attachment_path    text,
  attachment_name    text,
  status             public.grievance_status not null default 'OPEN',
  escalated_to       text check (escalated_to in ('HOD', 'VC')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists grievances_student_idx on public.grievances (student_id);
create index if not exists grievances_coach_idx   on public.grievances (assigned_coach_id);
create index if not exists grievances_dept_idx    on public.grievances (department_id);

create table if not exists public.grievance_messages (
  id            uuid primary key default gen_random_uuid(),
  grievance_id  uuid not null references public.grievances (id) on delete cascade,
  author_id     uuid not null references public.profiles (id) on delete cascade,
  author_name   text not null default '',
  author_role   public.user_role not null default 'student',
  message       text not null check (char_length(message) between 1 and 4000),
  created_at    timestamptz not null default now()
);
create index if not exists grievance_messages_g_idx on public.grievance_messages (grievance_id);

create table if not exists public.grievance_history (
  id               uuid primary key default gen_random_uuid(),
  grievance_id     uuid not null references public.grievances (id) on delete cascade,
  changed_by       uuid references public.profiles (id) on delete set null,
  changed_by_name  text not null default '',
  old_status       public.grievance_status,
  new_status       public.grievance_status not null,
  note             text,
  created_at       timestamptz not null default now()
);
create index if not exists grievance_history_g_idx on public.grievance_history (grievance_id);

-- ---------------------------------------------------------------------
-- Seed sections. (The table keeps the name "departments" internally;
-- everywhere in the UI it is called a Section.)
-- ---------------------------------------------------------------------
insert into public.departments (code, name) values
  ('S01', 'Section S01'),
  ('S02', 'Section S02'),
  ('S03', 'Section S03'),
  ('S04', 'Section S04'),
  ('S05', 'Section S05')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so policies don't recurse)
-- ---------------------------------------------------------------------
create or replace function public.my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.my_department()
returns int language sql stable security definer set search_path = public as $$
  select department_id from public.profiles where id = auth.uid()
$$;

create or replace function public.can_view_grievance(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.grievances g
    where g.id = gid and (
         g.student_id = auth.uid()
      or (public.my_role() = 'success_coach' and g.assigned_coach_id = auth.uid())
      or (public.my_role() = 'hod' and g.department_id = public.my_department())
      or public.my_role() = 'vc'
    )
  )
$$;

create or replace function public.can_manage_grievance(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.grievances g
    where g.id = gid and (
         (public.my_role() = 'success_coach' and g.assigned_coach_id = auth.uid())
      or (public.my_role() = 'hod' and g.department_id = public.my_department())
      or public.my_role() = 'vc'
    )
  )
$$;

create or replace function public.can_view_profile(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select
       pid = auth.uid()
    or public.my_role() = 'vc'
    or (public.my_role() = 'hod' and exists (
          select 1 from public.profiles p where p.id = pid and p.department_id = public.my_department()))
    or (public.my_role() = 'hod' and exists (
          select 1 from public.grievances g
          where g.department_id = public.my_department() and (g.student_id = pid or g.assigned_coach_id = pid)))
    or (public.my_role() = 'success_coach' and exists (
          select 1 from public.grievances g where g.assigned_coach_id = auth.uid() and g.student_id = pid))
    or exists (
          select 1 from public.grievances g where g.student_id = auth.uid() and g.assigned_coach_id = pid)
$$;

-- ---------------------------------------------------------------------
-- New auth user → profile (role is ALWAYS 'student' here; staff roles are
-- granted only by an administrator — see README / scripts/create-staff.mjs)
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  dept int;
  roll text := nullif(upper(btrim(coalesce(meta->>'student_id', ''))), '');
begin
  -- The signup form sends the section code (S01-S05); department_id is still accepted.
  select id into dept from public.departments where code = upper(btrim(coalesce(meta->>'department_code', '')));
  if dept is null then
    begin dept := nullif(meta->>'department_id', '')::int; exception when others then dept := null; end;
  end if;
  if dept is not null and not exists (select 1 from public.departments where id = dept) then
    dept := null;
  end if;
  if roll is not null and roll !~ '^25[A-Z]{3,8}[0-9]{3,5}$' then
    raise exception 'Roll number must be 25, then 3-8 letters, then 3-5 digits';
  end if;

  insert into public.profiles (id, full_name, email, student_id, phone, department_id, year, role)
  values (
    new.id,
    coalesce(meta->>'full_name', ''),
    coalesce(new.email, ''),
    roll,
    nullif(meta->>'phone', ''),
    dept,
    2,
    'student'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nobody but the database owner / service role may change role, email,
-- department or student id on a profile.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if new.role is distinct from old.role
       or new.department_id is distinct from old.department_id
       or new.email is distinct from old.email
       or new.student_id is distinct from old.student_id then
      raise exception 'You are not allowed to change these profile fields';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- Grievance insert: database-generated ticket number, forced defaults,
-- auto-assignment to the least-loaded Success Coach in the department.
-- ---------------------------------------------------------------------
create or replace function public.before_grievance_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  prof public.profiles;
  coach uuid;
begin
  select * into prof from public.profiles where id = new.student_id;

  new.ticket_number := 'CON-' || to_char(now(), 'YYYY') || '-' ||
                       lpad(nextval('public.ticket_number_seq')::text, 4, '0');
  new.department_id := prof.department_id;
  new.year          := 2;
  new.status        := 'OPEN';
  new.escalated_to  := null;
  new.created_at    := now();
  new.updated_at    := now();

  select p.id into coach
  from public.profiles p
  left join public.grievances g
    on g.assigned_coach_id = p.id and g.status <> 'RESOLVED'
  where p.role = 'success_coach' and p.department_id = prof.department_id
  group by p.id
  order by count(g.id), random()
  limit 1;
  new.assigned_coach_id := coach;

  return new;
end $$;

drop trigger if exists grievances_before_insert on public.grievances;
create trigger grievances_before_insert
  before insert on public.grievances
  for each row execute function public.before_grievance_insert();

-- ---------------------------------------------------------------------
-- Ticket limits per student (anti-spam). Change the numbers here only.
-- Enforced inside Postgres, so they can't be bypassed from the browser.
-- ---------------------------------------------------------------------
create or replace function public.ticket_limits()
returns jsonb language sql immutable as $$
  select jsonb_build_object('per_day', 2, 'per_week', 5, 'active', 3)
$$;

-- What the signed-in student has used, and when the next ticket is allowed.
create or replace function public.my_ticket_quota()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  lim jsonb := public.ticket_limits();
  uid uuid := auth.uid();
  day_used int; week_used int; active_used int;
  day_free timestamptz; week_free timestamptz;
  blocked text := null; next_at timestamptz := null;
begin
  if uid is null then return null; end if;
  select count(*) into day_used  from grievances where student_id = uid and created_at > now() - interval '24 hours';
  select count(*) into week_used from grievances where student_id = uid and created_at > now() - interval '7 days';
  select count(*) into active_used from grievances where student_id = uid and status <> 'RESOLVED';

  if active_used >= (lim->>'active')::int then
    blocked := 'active';
  elsif week_used >= (lim->>'per_week')::int then
    blocked := 'week';
    select created_at + interval '7 days' into next_at from grievances
     where student_id = uid and created_at > now() - interval '7 days'
     order by created_at desc offset (lim->>'per_week')::int - 1 limit 1;
  elsif day_used >= (lim->>'per_day')::int then
    blocked := 'day';
    select created_at + interval '24 hours' into next_at from grievances
     where student_id = uid and created_at > now() - interval '24 hours'
     order by created_at desc offset (lim->>'per_day')::int - 1 limit 1;
  end if;

  return lim || jsonb_build_object(
    'day_used', day_used, 'week_used', week_used, 'active_used', active_used,
    'blocked', blocked, 'next_at', next_at);
end $$;

create or replace function public.enforce_ticket_limits()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  lim jsonb := public.ticket_limits();
  n int;
begin
  -- Only students are limited (the service role / admin scripts are not).
  if public.my_role() is distinct from 'student' then return new; end if;
  -- One submission at a time per student, so double-clicks can't slip past.
  perform pg_advisory_xact_lock(hashtext(new.student_id::text));

  select count(*) into n from grievances where student_id = new.student_id and status <> 'RESOLVED';
  if n >= (lim->>'active')::int then
    raise exception 'LIMIT_ACTIVE: You already have % unresolved tickets. You can raise a new one once one of them is resolved.', n;
  end if;
  select count(*) into n from grievances where student_id = new.student_id and created_at > now() - interval '7 days';
  if n >= (lim->>'per_week')::int then
    raise exception 'LIMIT_WEEK: You can raise up to % tickets in 7 days. Please try again later.', lim->>'per_week';
  end if;
  select count(*) into n from grievances where student_id = new.student_id and created_at > now() - interval '24 hours';
  if n >= (lim->>'per_day')::int then
    raise exception 'LIMIT_DAY: You can raise up to % tickets in 24 hours. Please try again tomorrow.', lim->>'per_day';
  end if;
  return new;
end $$;

-- Named to fire before grievances_before_insert, so a refused ticket doesn't use up a ticket number.
drop trigger if exists grievances_0_limits on public.grievances;
create trigger grievances_0_limits
  before insert on public.grievances
  for each row execute function public.enforce_ticket_limits();

revoke all on function public.my_ticket_quota() from public, anon;
grant execute on function public.my_ticket_quota() to authenticated;

create or replace function public.after_grievance_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.grievance_history (grievance_id, changed_by, changed_by_name, old_status, new_status, note)
  select new.id, new.student_id, coalesce(p.full_name, ''), null, 'OPEN', 'Grievance submitted'
  from public.profiles p where p.id = new.student_id;
  return new;
end $$;

drop trigger if exists grievances_after_insert on public.grievances;
create trigger grievances_after_insert
  after insert on public.grievances
  for each row execute function public.after_grievance_insert();

-- Messages: author name / role are stamped by the database, not the client.
create or replace function public.before_message_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name, role into new.author_name, new.author_role
  from public.profiles where id = new.author_id;
  new.created_at := now();
  update public.grievances set updated_at = now() where id = new.grievance_id;
  return new;
end $$;

drop trigger if exists grievance_messages_before_insert on public.grievance_messages;
create trigger grievance_messages_before_insert
  before insert on public.grievance_messages
  for each row execute function public.before_message_insert();

-- ---------------------------------------------------------------------
-- Staff actions (RPC). Grievances have NO update policy, so status can
-- only change through these permission-checked functions.
-- ---------------------------------------------------------------------
create or replace function public.update_grievance_status(gid uuid, new_status public.grievance_status, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  g public.grievances;
  actor text;
begin
  if not public.can_manage_grievance(gid) then
    raise exception 'Not authorised to update this grievance';
  end if;
  if new_status = 'ESCALATED' then
    raise exception 'Use escalate_grievance to escalate';
  end if;
  select * into g from public.grievances where id = gid for update;
  if g.status = new_status then return; end if;

  select full_name into actor from public.profiles where id = auth.uid();

  update public.grievances
     set status = new_status,
         updated_at = now()
   where id = gid;

  insert into public.grievance_history (grievance_id, changed_by, changed_by_name, old_status, new_status, note)
  values (gid, auth.uid(), coalesce(actor, ''), g.status, new_status, nullif(trim(note), ''));
end $$;

create or replace function public.escalate_grievance(gid uuid, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  g public.grievances;
  r public.user_role := public.my_role();
  target text;
  actor text;
begin
  if not public.can_manage_grievance(gid) then
    raise exception 'Not authorised to escalate this grievance';
  end if;
  if r = 'success_coach' then target := 'HOD';
  elsif r = 'hod' then target := 'VC';
  else raise exception 'Only Success Coaches and HODs can escalate';
  end if;

  select * into g from public.grievances where id = gid for update;
  select full_name into actor from public.profiles where id = auth.uid();

  update public.grievances
     set status = 'ESCALATED', escalated_to = target, updated_at = now()
   where id = gid;

  insert into public.grievance_history (grievance_id, changed_by, changed_by_name, old_status, new_status, note)
  values (gid, auth.uid(), coalesce(actor, ''), g.status, 'ESCALATED',
          'Escalated to ' || target || coalesce(': ' || nullif(trim(note), ''), ''));
end $$;

create or replace function public.assign_coach(gid uuid, coach uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  g public.grievances;
  r public.user_role := public.my_role();
  coach_name text;
  actor text;
begin
  select * into g from public.grievances where id = gid for update;
  if g.id is null then raise exception 'Grievance not found'; end if;
  if not (r = 'vc' or (r = 'hod' and g.department_id = public.my_department())) then
    raise exception 'Only the department HOD can assign Success Coaches';
  end if;
  select full_name into coach_name from public.profiles
   where id = coach and role = 'success_coach'
     and (r = 'vc' or department_id = g.department_id);
  if coach_name is null then
    raise exception 'Selected user is not a Success Coach in this department';
  end if;
  select full_name into actor from public.profiles where id = auth.uid();

  update public.grievances set assigned_coach_id = coach, updated_at = now() where id = gid;

  insert into public.grievance_history (grievance_id, changed_by, changed_by_name, old_status, new_status, note)
  values (gid, auth.uid(), coalesce(actor, ''), g.status, g.status, 'Assigned to ' || coach_name);
end $$;

-- Public ticket tracking: needs ticket number AND the student's email,
-- returns no personal data or complaint text.
create or replace function public.track_ticket(p_ticket text, p_email text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'ticket_number', g.ticket_number,
    'category',      g.category,
    'status',        g.status,
    'department',    d.name,
    'created_at',    g.created_at,
    'updated_at',    g.updated_at,
    'history', (select coalesce(json_agg(json_build_object(
                    'new_status', h.new_status, 'created_at', h.created_at) order by h.created_at), '[]'::json)
                from public.grievance_history h where h.grievance_id = g.id)
  )
  from public.grievances g
  join public.profiles p on p.id = g.student_id
  left join public.departments d on d.id = g.department_id
  where upper(trim(g.ticket_number)) = upper(trim(p_ticket))
    and lower(trim(p.email)) = lower(trim(p_email))
  limit 1
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.departments        enable row level security;
alter table public.profiles           enable row level security;
alter table public.grievances         enable row level security;
alter table public.grievance_messages enable row level security;
alter table public.grievance_history  enable row level security;

drop policy if exists "departments readable by everyone" on public.departments;
create policy "departments readable by everyone" on public.departments
  for select to anon, authenticated using (true);

drop policy if exists "profiles visible by relationship" on public.profiles;
create policy "profiles visible by relationship" on public.profiles
  for select to authenticated using (public.can_view_profile(id));

drop policy if exists "users update own contact details" on public.profiles;
create policy "users update own contact details" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- (role / department / email / student id are additionally locked by trigger)

drop policy if exists "grievances visible by role" on public.grievances;
create policy "grievances visible by role" on public.grievances
  for select to authenticated using (
       student_id = auth.uid()
    or (public.my_role() = 'success_coach' and assigned_coach_id = auth.uid())
    or (public.my_role() = 'hod' and department_id = public.my_department())
    or public.my_role() = 'vc'
  );

drop policy if exists "students create own grievances" on public.grievances;
create policy "students create own grievances" on public.grievances
  for insert to authenticated with check (
        student_id = auth.uid()
    and public.my_role() = 'student'
    and (attachment_path is null or attachment_path like auth.uid()::text || '/%')
  );
-- No UPDATE / DELETE policies on grievances: changes go through the RPCs above.

drop policy if exists "messages visible with grievance" on public.grievance_messages;
create policy "messages visible with grievance" on public.grievance_messages
  for select to authenticated using (public.can_view_grievance(grievance_id));

drop policy if exists "participants post messages" on public.grievance_messages;
create policy "participants post messages" on public.grievance_messages
  for insert to authenticated with check (
    author_id = auth.uid() and public.can_view_grievance(grievance_id)
  );

drop policy if exists "history visible with grievance" on public.grievance_history;
create policy "history visible with grievance" on public.grievance_history
  for select to authenticated using (public.can_view_grievance(grievance_id));
-- History rows are written only by SECURITY DEFINER functions.

-- Function execution grants
revoke all on function public.update_grievance_status(uuid, public.grievance_status, text) from public, anon;
revoke all on function public.escalate_grievance(uuid, text) from public, anon;
revoke all on function public.assign_coach(uuid, uuid) from public, anon;
grant execute on function public.update_grievance_status(uuid, public.grievance_status, text) to authenticated;
grant execute on function public.escalate_grievance(uuid, text) to authenticated;
grant execute on function public.assign_coach(uuid, uuid) to authenticated;
grant execute on function public.track_ticket(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Private storage for attachments
-- Files live at  attachments/<user-id>/<random>-<filename>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;

drop policy if exists "students upload to own folder" on storage.objects;
create policy "students upload to own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "attachments readable with grievance" on storage.objects;
create policy "attachments readable with grievance" on storage.objects
  for select to authenticated using (
    bucket_id = 'attachments' and (
         (storage.foldername(name))[1] = auth.uid()::text
      or exists (
           select 1 from public.grievances g
           where g.attachment_path = storage.objects.name
             and public.can_view_grievance(g.id))
    )
  );

-- Aggregate, anonymous numbers for the landing page (no personal data).
create or replace function public.public_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'total',    count(*),
    'resolved', count(*) filter (where status = 'RESOLVED'),
    'departments', (select count(*) from public.departments)
  ) from public.grievances
$$;
grant execute on function public.public_stats() to anon, authenticated;

-- Explicit API grants (newer Supabase projects may not auto-grant on new tables).
-- RLS above still decides which rows each user can touch.
grant usage on schema public to anon, authenticated;
grant select on public.departments to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert on public.grievances to authenticated;
grant select, insert on public.grievance_messages to authenticated;
grant select on public.grievance_history to authenticated;

-- ---------------------------------------------------------------------
-- Vice Chancellor's weekly check-up: which tickets the VC has reviewed.
-- One row per ticket holding the latest review. Only the VC can see or change it.
-- ---------------------------------------------------------------------
create table if not exists public.vc_reviews (
  grievance_id uuid primary key references public.grievances (id) on delete cascade,
  reviewed_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  reviewed_at  timestamptz not null default now()
);
alter table public.vc_reviews enable row level security;

drop policy if exists "vc reads reviews" on public.vc_reviews;
create policy "vc reads reviews" on public.vc_reviews
  for select to authenticated using (public.my_role() = 'vc');
drop policy if exists "vc adds reviews" on public.vc_reviews;
create policy "vc adds reviews" on public.vc_reviews
  for insert to authenticated with check (public.my_role() = 'vc' and reviewed_by = auth.uid());
drop policy if exists "vc updates reviews" on public.vc_reviews;
create policy "vc updates reviews" on public.vc_reviews
  for update to authenticated using (public.my_role() = 'vc') with check (public.my_role() = 'vc' and reviewed_by = auth.uid());
drop policy if exists "vc removes reviews" on public.vc_reviews;
create policy "vc removes reviews" on public.vc_reviews
  for delete to authenticated using (public.my_role() = 'vc');
