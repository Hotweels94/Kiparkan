-- Lot 6 : notifications.
-- Les événements (réponse, RDV modifié, annulé) et les rappels de départ créent des lignes dans
-- public.notifications ; une tâche pg_cron les envoie chaque minute à Expo Push via pg_net.

create extension if not exists pg_net;
create extension if not exists pg_cron;

alter table public.notifications
  add column if not exists pushed_at timestamptz,
  add column if not exists dedupe_key text unique;

create index if not exists notifications_unpushed_idx on public.notifications (sent_at) where pushed_at is null;

-- Heure et jour à la française, fuseau de Paris : « 20 h 00 », « 20/12 ».
create or replace function private.fr_time(t timestamptz) returns text
language sql immutable set search_path = '' as $$
  select to_char(t at time zone 'Europe/Paris', 'FMHH24 "h" MI');
$$;

create or replace function private.fr_day(t timestamptz) returns text
language sql immutable set search_path = '' as $$
  select to_char(t at time zone 'Europe/Paris', 'DD/MM');
$$;

create or replace function private.meetup_label(m public.meetups) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(trim(m.title), ''), m.place_name, 'Rendez-vous');
$$;

-- Enregistre le jeton Expo de l'appareil, et le retire d'un autre compte qui l'aurait encore.
create or replace function public.register_push_token(p_token text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  update public.profiles set push_token = null where push_token = p_token and id <> (select auth.uid());
  update public.profiles set push_token = p_token where id = (select auth.uid());
end;
$$;
revoke execute on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;

-- Réponse d'un invité : prévient l'organisateur (« Léa vient »).
create or replace function private.on_member_response()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_meetup public.meetups;
  v_name text;
begin
  if new.role <> 'guest' or new.response = 'pending' or new.response is not distinct from old.response then
    return new;
  end if;
  select * into v_meetup from public.meetups where id = new.meetup_id;
  if v_meetup.status <> 'scheduled' then return new; end if;
  select coalesce(first_name, 'Un invité') into v_name from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, meetup_id, kind, title, body)
  values (
    v_meetup.organizer_id,
    v_meetup.id,
    'response',
    v_name || case when new.response = 'going' then ' vient' else ' ne vient pas' end,
    private.meetup_label(v_meetup) || ', ' || private.fr_day(v_meetup.arrive_at) || ' à ' || private.fr_time(v_meetup.arrive_at)
  );
  return new;
end;
$$;

drop trigger if exists meetup_members_response_notify on public.meetup_members;
create trigger meetup_members_response_notify
  after update of response on public.meetup_members
  for each row execute function private.on_member_response();

-- RDV annulé ou modifié (heure, lieu) : prévient le groupe, et efface les trajets à recalculer.
create or replace function private.on_meetup_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
  v_title text;
  v_body text;
  v_kind text;
  v_moved boolean;
begin
  select coalesce(first_name, 'L''organisateur') into v_name from public.profiles where id = new.organizer_id;
  v_moved := new.arrive_at is distinct from old.arrive_at
          or extensions.st_astext(new.location) is distinct from extensions.st_astext(old.location);

  if new.status = 'cancelled' and old.status <> 'cancelled' then
    v_kind := 'cancelled';
    v_title := v_name || ' a annulé « ' || private.meetup_label(new) || ' »';
    v_body := 'Le rendez-vous du ' || private.fr_day(new.arrive_at) || ' à ' || private.fr_time(new.arrive_at) || ' n''aura pas lieu.';
  elsif new.status = 'scheduled' and v_moved then
    v_kind := 'changed';
    v_title := v_name || ' a modifié « ' || private.meetup_label(new) || ' »';
    v_body := 'Arrivée le ' || private.fr_day(new.arrive_at) || ' à ' || private.fr_time(new.arrive_at)
           || ', ' || coalesce(new.place_name, new.address) || '.';
    update public.meetup_members
      set trip_minutes = null, depart_at = null, route = null, computed_at = null
      where meetup_id = new.id;
  else
    return new;
  end if;

  insert into public.notifications (user_id, meetup_id, kind, title, body)
  select mm.user_id, new.id, v_kind, v_title, v_body
  from public.meetup_members mm
  where mm.meetup_id = new.id and mm.user_id <> new.organizer_id and mm.response <> 'not_going';
  return new;
end;
$$;

drop trigger if exists meetups_change_notify on public.meetups;
create trigger meetups_change_notify
  after update on public.meetups
  for each row execute function private.on_meetup_change();

revoke execute on function private.on_member_response(), private.on_meetup_change() from public, anon, authenticated;

-- Chaque minute : rappels de départ, RDV passés, puis envoi des notifications en attente.
create or replace function private.dispatch_notifications()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_batch jsonb;
  v_ids uuid[];
begin
  -- « Pars dans 10 min » (délai réglable dans le profil).
  insert into public.notifications (user_id, meetup_id, kind, title, body, dedupe_key)
  select mm.user_id, m.id, 'depart_soon',
         'Pars dans ' || p.reminder_minutes || ' min',
         'Pour être à l''heure à « ' || private.meetup_label(m) || ' »',
         'depart_soon:' || m.id || ':' || mm.user_id || ':' || extract(epoch from mm.depart_at)::bigint
  from public.meetup_members mm
  join public.meetups m on m.id = mm.meetup_id
  join public.profiles p on p.id = mm.user_id
  where m.status = 'scheduled' and mm.response = 'going' and mm.depart_at is not null and p.reminder_minutes > 0
    and mm.depart_at - make_interval(mins => p.reminder_minutes) <= now()
    and mm.depart_at - make_interval(mins => p.reminder_minutes) > now() - interval '5 minutes'
  on conflict (dedupe_key) do nothing;

  -- « File ! » à l'heure de départ.
  insert into public.notifications (user_id, meetup_id, kind, title, body, dedupe_key)
  select mm.user_id, m.id, 'depart_now',
         'File !',
         coalesce(mm.trip_minutes || ' min ' || case coalesce(mm.route->>'fallback_from', '') when 'transit' then 'à pied'
           else case mm.transport when 'walk' then 'à pied' when 'bike' then 'à vélo' when 'car' then 'en voiture' else 'de transports' end end
           || ' jusqu''à ' || coalesce(m.place_name, m.address), 'C''est l''heure de partir pour « ' || private.meetup_label(m) || ' »'),
         'depart_now:' || m.id || ':' || mm.user_id || ':' || extract(epoch from mm.depart_at)::bigint
  from public.meetup_members mm
  join public.meetups m on m.id = mm.meetup_id
  where m.status = 'scheduled' and mm.response = 'going' and mm.depart_at is not null
    and mm.depart_at <= now() and mm.depart_at > now() - interval '5 minutes'
  on conflict (dedupe_key) do nothing;

  -- Les RDV passent dans l'historique 3 h après l'heure d'arrivée.
  update public.meetups set status = 'past'
  where status = 'scheduled' and arrive_at < now() - interval '3 hours';

  -- Envoi à Expo Push, par paquets de 100 (limite d'Expo).
  loop
    select jsonb_agg(jsonb_build_object(
             'to', p.push_token,
             'title', n.title,
             'body', n.body,
             'sound', 'default',
             'channelId', 'default',
             'data', jsonb_build_object('meetup_id', n.meetup_id, 'kind', n.kind, 'notification_id', n.id)
           )),
           array_agg(n.id)
      into v_batch, v_ids
    from (
      select n.* from public.notifications n
      join public.profiles p on p.id = n.user_id
      where n.pushed_at is null and n.sent_at > now() - interval '15 minutes' and p.push_token is not null
      order by n.sent_at
      limit 100
      for update of n skip locked
    ) n
    join public.profiles p on p.id = n.user_id;

    exit when v_ids is null;

    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_batch,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
    update public.notifications set pushed_at = now() where id = any(v_ids);
  end loop;
end;
$$;
revoke execute on function private.dispatch_notifications() from public, anon, authenticated;

select cron.unschedule('kiparkan-dispatch-notifications')
where exists (select 1 from cron.job where jobname = 'kiparkan-dispatch-notifications');
select cron.schedule('kiparkan-dispatch-notifications', '* * * * *', 'select private.dispatch_notifications()');
