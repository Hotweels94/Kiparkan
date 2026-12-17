-- Lot 3 : latitude et longitude lisibles par l'app (PostgREST renvoie la géographie en WKB),
-- et lecture par chaque membre de son propre point de départ.

alter table public.meetups
  add column latitude double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column longitude double precision generated always as (extensions.st_x(location::extensions.geometry)) stored;

alter table public.places
  add column latitude double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column longitude double precision generated always as (extensions.st_x(location::extensions.geometry)) stored;

-- origin n'est pas lisible en direct (droits par colonne) : la fonction lit seulement la ligne de l'appelant.
create or replace function public.get_my_departure(p_meetup_id uuid)
returns table (origin_label text, origin_latitude double precision, origin_longitude double precision, transport public.transport_mode)
language sql
stable
security definer
set search_path = ''
as $$
  select m.origin_label,
         extensions.st_y(m.origin::extensions.geometry),
         extensions.st_x(m.origin::extensions.geometry),
         m.transport
  from public.meetup_members m
  where m.meetup_id = p_meetup_id and m.user_id = (select auth.uid());
$$;
revoke execute on function public.get_my_departure(uuid) from public, anon;
grant execute on function public.get_my_departure(uuid) to authenticated;
