-- Run once in the Supabase SQL Editor: lets the Vice Chancellor tick off tickets during the weekly check-up.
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
