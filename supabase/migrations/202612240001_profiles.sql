-- True Love: Supabase Auth profile bridge only.
-- Existing registration, likes, matches, messages and payment data remain in the
-- separate Neon test database. This migration does not read, copy, or alter Glide.

create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  registration_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists member_profiles_registration_id_unique
  on public.member_profiles (registration_id)
  where registration_id is not null;

alter table public.member_profiles enable row level security;
alter table public.member_profiles force row level security;

-- Authenticated members can read only their own profile. Admin access is granted
-- only by a trusted app_metadata claim set server-side, never by a client update.
drop policy if exists "Members read own profile or admin reads all" on public.member_profiles;
create policy "Members read own profile or admin reads all"
  on public.member_profiles for select to authenticated
  using (
    user_id = (select auth.uid())
    or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Members may change only display_name. Email and registration_id are maintained
-- by trusted server-side code / the auth trigger, not by browser clients.
revoke all on public.member_profiles from anon, authenticated;
grant select on public.member_profiles to authenticated;
grant update (display_name) on public.member_profiles to authenticated;

drop policy if exists "Members update own display name" on public.member_profiles;
create policy "Members update own display name"
  on public.member_profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.member_profiles (user_id, email, display_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (user_id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();
