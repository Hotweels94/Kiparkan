-- Amis « déjà sur Kiparkan » (V2-E13), invitation directe avec notification,
-- et signal temps réel quand un participant répond ou change (page du RDV à jour sans recharger).

-- Personnes avec qui j'ai déjà partagé un rendez-vous, la plus récente d'abord.
create or replace function public.my_contacts(p_exclude_meetup uuid default null)
returns table (user_id uuid, first_name text, avatar_url text, last_title text, last_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with shared as (
    select b.user_id, m.title, coalesce(m.place_name, m.address) as place, m.arrive_at,
           row_number() over (partition by b.user_id order by m.arrive_at desc) as rn
    from public.meetup_members a
    join public.meetup_members b on b.meetup_id = a.meetup_id and b.user_id <> a.user_id
    join public.meetups m on m.id = a.meetup_id
    where a.user_id = (select auth.uid())
      and (p_exclude_meetup is null or m.id <> p_exclude_meetup)
  )
  select s.user_id, p.first_name, p.avatar_url, coalesce(nullif(s.title, ''), s.place), s.arrive_at
  from shared s
  join public.profiles p on p.id = s.user_id
  where s.rn = 1 and p.first_name is not null
  order by s.arrive_at desc
  limit 30;
$$;

-- L'organisateur ajoute un ami déjà rencontré : il entre « en attente » et reçoit une notification.
create or replace function public.invite_contact(p_meetup_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_meetup public.meetups;
  v_count integer;
  v_name text;
  v_inserted integer;
begin
  select * into v_meetup from public.meetups where id = p_meetup_id;
  if not found or v_meetup.organizer_id <> (select auth.uid()) then raise exception 'not_organizer'; end if;
  if v_meetup.status <> 'scheduled' or v_meetup.arrive_at < now() then raise exception 'invite_expired'; end if;
  if not exists (
    select 1 from public.meetup_members a
    join public.meetup_members b on b.meetup_id = a.meetup_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user_id
  ) then
    raise exception 'not_a_contact';
  end if;
  select count(*) into v_count from public.meetup_members where meetup_id = p_meetup_id;
  if v_count >= 30 then raise exception 'meetup_full'; end if;

  insert into public.meetup_members (meetup_id, user_id) values (p_meetup_id, p_user_id)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return; end if;

  select coalesce(first_name, 'Un ami') into v_name from public.profiles where id = v_meetup.organizer_id;
  insert into public.notifications (user_id, meetup_id, kind, title, body)
  values (
    p_user_id,
    p_meetup_id,
    'invited',
    v_name || ' t''invite : ' || private.meetup_label(v_meetup),
    private.fr_day(v_meetup.arrive_at) || ' à ' || private.fr_time(v_meetup.arrive_at) || ', '
      || coalesce(v_meetup.place_name, v_meetup.address) || '. Tu viens ?'
  );
end;
$$;

revoke execute on function public.my_contacts(uuid), public.invite_contact(uuid, uuid) from public, anon;
grant execute on function public.my_contacts(uuid), public.invite_contact(uuid, uuid) to authenticated;

-- Signal « quelque chose a changé dans le groupe ». Ne contient aucune donnée de trajet :
-- l'app relit la page via get_meetup_members, qui masque les heures si le RDV n'est pas premium.
create table if not exists public.meetup_pings (
  meetup_id uuid primary key references public.meetups (id) on delete cascade,
  changed_at timestamptz not null default now()
);
alter table public.meetup_pings enable row level security;
create policy "pings_select_member" on public.meetup_pings for select to authenticated
  using (private.is_member(meetup_id));
grant select on public.meetup_pings to authenticated;

create or replace function private.ping_meetup()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := coalesce(new.meetup_id, old.meetup_id);
begin
  insert into public.meetup_pings (meetup_id, changed_at) values (v_id, now())
  on conflict (meetup_id) do update set changed_at = excluded.changed_at;
  return null;
exception when foreign_key_violation then
  -- RDV en cours de suppression : rien à signaler.
  return null;
end;
$$;

drop trigger if exists meetup_members_ping on public.meetup_members;
create trigger meetup_members_ping
  after insert or update or delete on public.meetup_members
  for each row execute function private.ping_meetup();

alter publication supabase_realtime add table public.meetup_pings;
