-- Déplace les fonctions d'aide des règles d'accès dans un schéma privé,
-- non exposé par l'API REST (seuls get_meetup_members, preview_meetup et join_meetup restent appelables).
create schema if not exists private;
grant usage on schema private to authenticated;

alter function public.is_member(uuid) set schema private;
alter function public.has_active_subscription(uuid) set schema private;
alter function public.is_premium(uuid) set schema private;
alter function public.shares_meetup_with(uuid) set schema private;

create or replace function private.is_premium(p_meetup_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_active_subscription(m.organizer_id)
  from public.meetups m where m.id = p_meetup_id;
$$;

create or replace function public.get_meetup_members(p_meetup_id uuid)
returns table (
  user_id uuid, first_name text, avatar_url text, role public.member_role,
  response public.member_response, transport public.transport_mode,
  trip_minutes integer, depart_at timestamptz, route jsonb, unlocked boolean
)
language sql stable security definer set search_path = '' as $$
  with ctx as (select private.is_premium(p_meetup_id) as premium,
                      private.has_active_subscription((select auth.uid())) as self_sub)
  select mm.user_id, p.first_name, p.avatar_url, mm.role, mm.response, mm.transport,
         case when u.ok then mm.trip_minutes end,
         case when u.ok then mm.depart_at end,
         case when u.ok then mm.route end,
         u.ok
  from public.meetup_members mm
  join public.profiles p on p.id = mm.user_id
  cross join ctx
  cross join lateral (select (ctx.premium or (mm.user_id = (select auth.uid()) and ctx.self_sub)) as ok) u
  where mm.meetup_id = p_meetup_id and private.is_member(p_meetup_id)
  order by mm.role, p.first_name;
$$;
