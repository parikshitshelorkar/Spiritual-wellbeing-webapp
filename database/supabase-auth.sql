-- Sādhana Tracker: Supabase Auth + approved-user profiles
-- Run this once in Supabase Dashboard > SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  category text not null default 'Arjun'
    check (category in ('Arjun', 'Bhim', 'Yud')),
  role text not null default 'user'
    check (role in ('user', 'admin')),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

-- Enforce exactly one super-admin account.
create unique index if not exists one_sadhna_super_admin
  on public.profiles (role)
  where role = 'admin';

create or replace function public.handle_new_sadhna_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_category text;
begin
  requested_category := coalesce(new.raw_user_meta_data ->> 'category', 'Arjun');
  if requested_category not in ('Arjun', 'Bhim', 'Yud') then
    requested_category := 'Arjun';
  end if;

  insert into public.profiles (id, email, full_name, category, role, approval_status)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    requested_category,
    'user',
    'pending'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_sadhna on auth.users;
create trigger on_auth_user_created_sadhna
  after insert on auth.users
  for each row execute procedure public.handle_new_sadhna_user();

create or replace function public.is_sadhna_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
      and p.approval_status = 'approved'
  );
$$;

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.is_sadhna_admin() to authenticated;

drop policy if exists "Users can read own profile; admin can read all" on public.profiles;
create policy "Users can read own profile; admin can read all"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select public.is_sadhna_admin()));

drop policy if exists "Only admin can update profiles" on public.profiles;
create policy "Only admin can update profiles"
  on public.profiles for update
  to authenticated
  using ((select public.is_sadhna_admin()))
  with check ((select public.is_sadhna_admin()));

-- IMPORTANT: After registering the intended administrator account, replace the
-- email below and run this statement separately in the SQL Editor.
-- The unique index prevents a second admin from being created.
-- update public.profiles
-- set role = 'admin', approval_status = 'approved', approved_at = now()
-- where lower(email) = lower('YOUR-ADMIN-EMAIL@example.com');
