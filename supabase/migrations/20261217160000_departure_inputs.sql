-- Lot 5 : données dont la fonction compute-departure a besoin, lisibles seulement avec la clé serveur.
create or replace function public.departure_inputs(p_meetup_id uuid)
returns table (
  user_id uuid,
  origin_latitude double precision,
  origin_longitude double precision,
  transport public.transport_mode,
  margin_minutes integer,
  arrive_at timestamptz,
  dest_latitude double precision,
  dest_longitude double precision,
  status public.meetup_status,
  organizer_id uuid,
  unlocked boolean
)
language sql stable security definer set search_path = '' as $$
  select mm.user_id,
         extensions.st_y(mm.origin::extensions.geometry),
         extensions.st_x(mm.origin::extensions.geometry),
         coalesce(mm.transport, p.preferred_transport),
         p.margin_minutes,
         m.arrive_at,
         m.latitude,
         m.longitude,
         m.status,
         m.organizer_id,
         private.has_active_subscription(m.organizer_id) or private.has_active_subscription(mm.user_id)
  from public.meetup_members mm
  join public.meetups m on m.id = mm.meetup_id
  join public.profiles p on p.id = mm.user_id
  where mm.meetup_id = p_meetup_id;
$$;
revoke execute on function public.departure_inputs(uuid) from public, anon, authenticated;
grant execute on function public.departure_inputs(uuid) to service_role;
