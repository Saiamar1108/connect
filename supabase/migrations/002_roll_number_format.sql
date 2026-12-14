-- Migration: widen the roll number rule to 25 + 3-8 letters + 3-5 digits (e.g. 25ABCDE0001).
-- Run once in the Supabase SQL Editor on a database that already has schema.sql applied.
-- Safe to run more than once.

alter table public.profiles drop constraint if exists profiles_student_id_format;
alter table public.profiles add constraint profiles_student_id_format
  check (student_id is null or student_id ~ '^25[A-Z]{3,8}[0-9]{3,5}$');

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
