-- Kiparkan : schéma initial (V1)
-- Profils, lieux favoris, rendez-vous, participants, abonnements, notifications.

create extension if not exists postgis with schema extensions;

-- Types ----------------------------------------------------------------------
create type public.transport_mode as enum ('walk', 'bike', 'car', 'transit');
create type public.meetup_status as enum ('scheduled', 'cancelled', 'past');
create type public.member_role as enum ('organizer', 'guest');
create type public.member_response as enum ('pending', 'going', 'not_going');
create type public.place_kind as enum ('home', 'work', 'other');

-- Profils --------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (char_length(first_name) between 1 and 40),
  avatar_url text,
  preferred_transport public.transport_mode not null default 'transit',
  margin_minutes smallint not null default 5 check (margin_minutes between 0 and 60),
  reminder_minutes smallint not null default 10 check (reminder_minutes between 0 and 120),
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Lieux favoris --------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.place_kind not null default 'other',
  label text not null check (char_length(label) between 1 and 60),
  address text not null,
  location extensions.geography (point, 4326) not null,
  created_at timestamptz not null default now()
);
create index places_user_id_idx on public.places (user_id);
create unique index places_one_home_work_idx on public.places (user_id, kind) where kind in ('home', 'work');

-- Rendez-vous ----------------------------------------------------------------
create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles (id) on delete cascade,
  title text check (char_length(title) <= 60),
  place_name text,
  address text not null,
  location extensions.geography (point, 4326) not null,
  arrive_at timestamptz not null,
  status public.meetup_status not null default 'scheduled',
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meetups_organizer_id_idx on public.meetups (organizer_id);
create index meetups_arrive_at_idx on public.meetups (arrive_at);

-- Participants ---------------------------------------------------------------
create table public.meetup_members (
  meetup_id uuid not null references public.meetups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'guest',
  response public.member_response not null default 'pending',
  responded_at timestamptz,
  origin extensions.geography (point, 4326),
  origin_label text,
  transport public.transport_mode,
  -- Rempli par le serveur (Edge Function), jamais par l'app :
  trip_minutes integer,
  depart_at timestamptz,
  route jsonb,
  computed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index meetup_members_user_id_idx on public.meetup_members (user_id);

-- Abonnements (écrit par le webhook RevenueCat) ------------------------------
create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  product_id text,
  period text check (period in ('monthly', 'yearly')),
  is_active boolean not null default false,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Notifications (historique de l'écran Alertes) ------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  meetup_id uuid references public.meetups (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  sent_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user_id_idx on public.notifications (user_id, sent_at desc);
create index notifications_meetup_id_idx on public.notifications (meetup_id);

-- Fonctions d'aide (security definer : évitent la récursion des règles) ------
create function public.is_member(p_meetup_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.meetup_members
    where meetup_id = p_meetup_id and user_id = (select auth.uid())
  );
$$;

create function public.has_active_subscription(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = p_user_id and is_active and (expires_at is null or expires_at > now())
  );
$$;

-- Un RDV est premium si son organisateur est abonné.
create function public.is_premium(p_meetup_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_active_subscription(m.organizer_id)
  from public.meetups m where m.id = p_meetup_id;
$$;

create function public.shares_meetup_with(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.meetup_members a
    join public.meetup_members b on a.meetup_id = b.meetup_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user_id
  );
$$;

-- Déclencheurs ---------------------------------------------------------------
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.add_organizer_as_member()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.meetup_members (meetup_id, user_id, role, response, responded_at)
  values (new.id, new.organizer_id, 'organizer', 'going', now());
  return new;
end;
$$;
create trigger on_meetup_created
  after insert on public.meetups
  for each row execute function public.add_organizer_as_member();

create function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger meetups_touch before update on public.meetups
  for each row execute function public.touch_updated_at();

-- Règles d'accès (RLS) -------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.meetups enable row level security;
alter table public.meetup_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.notifications enable row level security;

-- profiles : soi-même, et les co-participants (prénom, photo)
create policy "profiles_select_self_or_comember" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_meetup_with(id));
create policy "profiles_update_self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- places : soi-même
create policy "places_all_self" on public.places for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- meetups : participants en lecture, organisateur en écriture
create policy "meetups_select_member" on public.meetups for select to authenticated
  using (organizer_id = (select auth.uid()) or public.is_member(id));
create policy "meetups_insert_self" on public.meetups for insert to authenticated
  with check (organizer_id = (select auth.uid()) and arrive_at > now() and arrive_at < now() + interval '6 months');
create policy "meetups_update_organizer" on public.meetups for update to authenticated
  using (organizer_id = (select auth.uid())) with check (organizer_id = (select auth.uid()));

-- meetup_members : participants en lecture, chacun modifie sa ligne
create policy "members_select_member" on public.meetup_members for select to authenticated
  using (public.is_member(meetup_id));
create policy "members_update_self" on public.meetup_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "members_delete_self_or_organizer" on public.meetup_members for delete to authenticated
  using (
    (user_id = (select auth.uid()) and role = 'guest')
    or exists (select 1 from public.meetups m where m.id = meetup_id and m.organizer_id = (select auth.uid()) and user_id <> m.organizer_id)
  );

-- subscriptions : lecture de son propre abonnement seulement
create policy "subscriptions_select_self" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

-- notifications : les siennes
create policy "notifications_select_self" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notifications_update_self" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Droits par colonne : les données de trajet ne sont lisibles que via get_meetup_members().
revoke all on public.meetup_members from anon, authenticated;
grant select (meetup_id, user_id, role, response, responded_at, transport, created_at)
  on public.meetup_members to authenticated;
grant update (response, responded_at, origin, origin_label, transport)
  on public.meetup_members to authenticated;
grant delete on public.meetup_members to authenticated;

revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

revoke update on public.meetups from authenticated;
grant update (title, place_name, address, location, arrive_at, status) on public.meetups to authenticated;

revoke update on public.profiles from authenticated;
grant update (first_name, avatar_url, preferred_transport, margin_minutes, reminder_minutes, push_token)
  on public.profiles to authenticated;

revoke all on public.profiles, public.places, public.meetups, public.notifications from anon;

-- RPC ------------------------------------------------------------------------
-- Participants d'un RDV, avec trajet et heure de départ seulement si le RDV est premium
-- (ou, pour sa propre ligne, si l'invité est lui-même abonné).
create function public.get_meetup_members(p_meetup_id uuid)
returns table (
  user_id uuid, first_name text, avatar_url text, role public.member_role,
  response public.member_response, transport public.transport_mode,
  trip_minutes integer, depart_at timestamptz, route jsonb, unlocked boolean
)
language sql stable security definer set search_path = '' as $$
  with ctx as (select public.is_premium(p_meetup_id) as premium,
                      public.has_active_subscription((select auth.uid())) as self_sub)
  select mm.user_id, p.first_name, p.avatar_url, mm.role, mm.response, mm.transport,
         case when u.ok then mm.trip_minutes end,
         case when u.ok then mm.depart_at end,
         case when u.ok then mm.route end,
         u.ok
  from public.meetup_members mm
  join public.profiles p on p.id = mm.user_id
  cross join ctx
  cross join lateral (select (ctx.premium or (mm.user_id = (select auth.uid()) and ctx.self_sub)) as ok) u
  where mm.meetup_id = p_meetup_id and public.is_member(p_meetup_id)
  order by mm.role, p.first_name;
$$;

-- Aperçu d'un RDV à partir du code d'invitation (avant de rejoindre).
create function public.preview_meetup(p_code text)
returns table (id uuid, title text, place_name text, address text, arrive_at timestamptz,
               status public.meetup_status, organizer_first_name text, going_count bigint)
language sql stable security definer set search_path = '' as $$
  select m.id, m.title, m.place_name, m.address, m.arrive_at, m.status, o.first_name,
         (select count(*) from public.meetup_members x where x.meetup_id = m.id and x.response = 'going')
  from public.meetups m join public.profiles o on o.id = m.organizer_id
  where m.invite_code = upper(trim(p_code));
$$;

-- Rejoindre un RDV par son code. Refuse un RDV annulé, passé ou complet (30).
create function public.join_meetup(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_meetup public.meetups;
  v_count integer;
begin
  if (select auth.uid()) is null then raise exception 'not_authenticated'; end if;
  select * into v_meetup from public.meetups where invite_code = upper(trim(p_code));
  if not found then raise exception 'invite_not_found'; end if;
  if v_meetup.status <> 'scheduled' or v_meetup.arrive_at < now() then raise exception 'invite_expired'; end if;
  select count(*) into v_count from public.meetup_members where meetup_id = v_meetup.id;
  if v_count >= 30 then raise exception 'meetup_full'; end if;
  insert into public.meetup_members (meetup_id, user_id)
  values (v_meetup.id, (select auth.uid()))
  on conflict do nothing;
  return v_meetup.id;
end;
$$;

revoke execute on function public.get_meetup_members(uuid), public.preview_meetup(text), public.join_meetup(text),
  public.is_member(uuid), public.is_premium(uuid), public.has_active_subscription(uuid), public.shares_meetup_with(uuid)
  from public, anon;
grant execute on function public.get_meetup_members(uuid), public.preview_meetup(text), public.join_meetup(text),
  public.is_member(uuid), public.is_premium(uuid), public.has_active_subscription(uuid), public.shares_meetup_with(uuid)
  to authenticated;
revoke execute on function public.handle_new_user(), public.add_organizer_as_member() from public, anon, authenticated;

-- Temps réel : changements de RDV (les réponses passeront par un canal broadcast)
alter publication supabase_realtime add table public.meetups;
