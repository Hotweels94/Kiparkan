-- Lot 8 : suppression du compte, et nouveaux calculs automatiques de l'heure de départ.

-- Supprime le compte de l'appelant (obligatoire sur l'App Store). Tout part en cascade :
-- profil, lieux, participations, et les rendez-vous qu'il organise.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Dernier essai de calcul (réussi ou non), pour espacer les nouveaux essais après un échec.
alter table public.meetup_members add column if not exists compute_attempted_at timestamptz;

-- Un RDV modifié efface aussi la trace du dernier essai : le calcul repart tout de suite.
create or replace function private.reset_trips_on_move()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'scheduled' and (new.arrive_at is distinct from old.arrive_at
     or extensions.st_astext(new.location) is distinct from extensions.st_astext(old.location)) then
    update public.meetup_members set compute_attempted_at = null where meetup_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists meetups_reset_trips on public.meetups;
create trigger meetups_reset_trips after update on public.meetups
  for each row execute function private.reset_trips_on_move();
revoke execute on function private.reset_trips_on_move() from public, anon, authenticated;

-- Membres dont l'heure de départ doit être (re)calculée :
-- jamais calculée ou effacée (RDV modifié, échec d'API : nouvel essai toutes les 15 min),
-- puis 2 h avant et 20 min avant le départ.
create or replace function public.departure_due(p_limit integer default 50)
returns table (meetup_id uuid, user_id uuid)
language sql stable security definer set search_path = '' as $$
  select mm.meetup_id, mm.user_id
  from public.meetup_members mm
  join public.meetups m on m.id = mm.meetup_id
  where m.status = 'scheduled'
    and m.arrive_at > now()
    and mm.response <> 'not_going'
    and mm.origin is not null
    and (private.has_active_subscription(m.organizer_id) or private.has_active_subscription(mm.user_id))
    and (
      (mm.depart_at is null and (mm.compute_attempted_at is null or mm.compute_attempted_at < now() - interval '15 minutes'))
      or (mm.depart_at > now() and mm.depart_at - now() <= interval '2 hours' and mm.computed_at < mm.depart_at - interval '2 hours')
      or (mm.depart_at > now() and mm.depart_at - now() <= interval '20 minutes' and mm.computed_at < mm.depart_at - interval '20 minutes')
    )
  order by m.arrive_at
  limit p_limit;
$$;
revoke execute on function public.departure_due(integer) from public, anon, authenticated;
grant execute on function public.departure_due(integer) to service_role;
