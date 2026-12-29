-- Allow signed-in members to read the public member directory.
-- The view exposes only approved public profile fields; private registration
-- fields remain available only through owner/member-protected policies and RPCs.
-- This is safe to re-run and does not modify or delete member data.

create or replace view public.member_directory
with (security_invoker = false) as
select
  id,
  full_name,
  gender,
  country,
  region_city,
  occupation,
  marital_status
from public.registrations;

grant select on public.member_directory to authenticated;
