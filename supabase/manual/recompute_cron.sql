-- À lancer une fois dans Supabase > SQL Editor (non appliqué automatiquement).
-- Chaque minute, s'il y a des heures de départ à (re)calculer (2 h et 20 min avant le départ,
-- calculs manquants : voir public.departure_due), la tâche appelle la fonction compute-departure
-- en mode « due ». La clé utilisée est la clé publique anon (déjà dans l'app), pas une clé secrète.
create or replace function private.trigger_due_departures()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.departure_due(1)) then
    perform net.http_post(
      url := 'https://dxbjquemugohzgdueeqa.supabase.co/functions/v1/compute-departure',
      body := jsonb_build_object('mode', 'due'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4YmpxdWVtdWdvaHpnZHVlZXFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0OTI5NzcsImV4cCI6MjExMzA2ODk3N30.vKmaYb3hc2z_w9j0Lx0u8RUUKZTRvkqcp96GyOKjSvE'
      ),
      timeout_milliseconds := 30000
    );
  end if;
end;
$$;
revoke execute on function private.trigger_due_departures() from public, anon, authenticated;

select cron.unschedule('kiparkan-recompute-departures')
where exists (select 1 from cron.job where jobname = 'kiparkan-recompute-departures');
select cron.schedule('kiparkan-recompute-departures', '* * * * *', 'select private.trigger_due_departures()');
