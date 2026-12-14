-- Run once in the Supabase SQL Editor: adds per-student ticket limits (2/day, 5/week, 3 unresolved).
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
