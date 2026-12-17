// Calcule l'heure de départ des membres d'un rendez-vous (lot 5).
// Transports en commun : Navitia (France), sinon le calculateur Île-de-France Mobilités (PRIM, même format).
// À pied, vélo, voiture : OpenRouteService.
// Secrets dans Supabase (Edge Functions > Secrets) : ORS_API_KEY, et NAVITIA_TOKEN ou IDFM_PRIM_KEY.
//
// POST { meetup_id: string, scope?: 'me' | 'all' }  (avec le jeton de l'utilisateur)
//   'me' (défaut) : seulement l'appelant. 'all' : tout le groupe, réservé à l'organisateur.
// POST { mode: 'due' }  (tâche pg_cron, avec la clé publique anon)
//   Recalcule seulement ce que public.departure_due désigne (2 h et 20 min avant le départ,
//   calculs manquants). Sans effet si rien n'est dû, et ne renvoie aucune donnée.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

type Transport = 'walk' | 'bike' | 'car' | 'transit';

type Input = {
  user_id: string;
  origin_latitude: number | null;
  origin_longitude: number | null;
  transport: Transport;
  margin_minutes: number;
  arrive_at: string;
  dest_latitude: number | null;
  dest_longitude: number | null;
  status: 'scheduled' | 'cancelled' | 'past';
  organizer_id: string;
  unlocked: boolean;
};

type Point = { lat: number; lon: number };

type Trip = {
  /** Heure à laquelle il faut partir, sans la marge. */
  leaveAt: Date;
  durationSeconds: number;
  route: Record<string, unknown>;
};

const TIME_ZONE = 'Europe/Paris';
const ORS_PROFILES: Record<Exclude<Transport, 'transit'>, string> = {
  walk: 'foot-walking',
  bike: 'cycling-regular',
  car: 'driving-car',
};

const MAX_WALK_FALLBACK_M = 3000;

/** Distance à vol d'oiseau (formule de haversine). */
function distanceMeters(a: Point, b: Point) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

/** Date au format Navitia (heure locale de Paris) : 20261217T193000. */
function toNavitiaLocal(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}${parts.month}${parts.day}T${parts.hour}${parts.minute}${parts.second}`;
}

/** Lit une date Navitia comme si elle était en UTC : sert seulement à calculer des écarts. */
function navitiaToFakeUtc(value: string) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(value);
  if (!m) throw new Error(`Date Navitia illisible : ${value}`);
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

type NavitiaSection = {
  type: string;
  mode?: string;
  duration?: number;
  from?: { name?: string };
  to?: { name?: string };
  display_informations?: { commercial_mode?: string; code?: string; color?: string; direction?: string };
};

type NavitiaJourney = {
  departure_date_time: string;
  arrival_date_time: string;
  duration: number;
  nb_transfers?: number;
  sections?: NavitiaSection[];
};

/** Fournisseur de calcul en transports : Navitia s'il y a une clé, sinon PRIM (Île-de-France seulement). */
function transitProvider(): { name: string; url: string; headers: Record<string, string> } {
  const navitia = Deno.env.get('NAVITIA_TOKEN');
  if (navitia) return { name: 'navitia', url: 'https://api.navitia.io/v1/journeys', headers: { Authorization: navitia } };
  const prim = Deno.env.get('IDFM_PRIM_KEY');
  if (prim) {
    return {
      name: 'idfm-prim',
      url: 'https://prim.iledefrance-mobilites.fr/marketplace/v2/navitia/journeys',
      headers: { apikey: prim },
    };
  }
  throw new Error('Aucune clé de transports (NAVITIA_TOKEN ou IDFM_PRIM_KEY)');
}

async function transitTrip(from: Point, to: Point, arriveAt: Date): Promise<Trip | null> {
  const provider = transitProvider();
  const requested = toNavitiaLocal(arriveAt);
  const params = new URLSearchParams({
    from: `${from.lon};${from.lat}`,
    to: `${to.lon};${to.lat}`,
    datetime: requested,
    datetime_represents: 'arrival',
    count: '3',
  });
  const response = await fetch(`${provider.url}?${params}`, { headers: provider.headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const id = body?.error?.id;
    // Pas de trajet en transports (trop court, zone non couverte) : la marche peut prendre le relais si c'est proche.
    if (id === 'no_solution' || id === 'unknown_object' || id === 'no_origin_nor_destination' || id === 'date_out_of_bounds') {
      return null;
    }
    throw new Error(`${provider.name} ${response.status} ${id ?? ''}`);
  }
  const journeys: NavitiaJourney[] = body.journeys ?? [];
  if (journeys.length === 0) return null;
  // Le trajet qui part le plus tard en arrivant à l'heure.
  const onTime = journeys.filter((j) => j.arrival_date_time <= requested);
  const pool = onTime.length > 0 ? onTime : journeys;
  const best = pool.reduce((a, b) => (b.departure_date_time > a.departure_date_time ? b : a));
  const leadMs = navitiaToFakeUtc(requested) - navitiaToFakeUtc(best.departure_date_time);
  return {
    leaveAt: new Date(arriveAt.getTime() - leadMs),
    durationSeconds: best.duration,
    route: {
      provider: provider.name,
      mode: 'transit',
      duration_s: best.duration,
      transfers: best.nb_transfers ?? 0,
      sections: (best.sections ?? [])
        .filter((s) => s.type === 'public_transport' || s.type === 'street_network')
        .map((s) => ({
          kind: s.type === 'public_transport' ? 'transit' : (s.mode ?? 'walking'),
          line: s.display_informations?.code ?? null,
          vehicle: s.display_informations?.commercial_mode ?? null,
          color: s.display_informations?.color ? `#${s.display_informations.color}` : null,
          direction: s.display_informations?.direction ?? null,
          from: s.from?.name ?? null,
          to: s.to?.name ?? null,
          duration_s: s.duration ?? 0,
        })),
    },
  };
}

async function streetTrip(mode: Exclude<Transport, 'transit'>, from: Point, to: Point, arriveAt: Date): Promise<Trip> {
  const key = Deno.env.get('ORS_API_KEY');
  if (!key) throw new Error('ORS_API_KEY manquant');
  const response = await fetch(`https://api.openrouteservice.org/v2/directions/${ORS_PROFILES[mode]}`, {
    method: 'POST',
    headers: { Authorization: key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ coordinates: [[from.lon, from.lat], [to.lon, to.lat]] }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`OpenRouteService ${response.status} ${body?.error?.message ?? ''}`);
  const summary = body.routes?.[0]?.summary ?? {};
  const duration = Math.round(summary.duration ?? 0);
  return {
    leaveAt: new Date(arriveAt.getTime() - duration * 1000),
    durationSeconds: duration,
    route: { provider: 'openrouteservice', mode, duration_s: duration, distance_m: Math.round(summary.distance ?? 0) },
  };
}

async function computeTrip(input: Input): Promise<Trip> {
  const from = { lat: input.origin_latitude!, lon: input.origin_longitude! };
  const to = { lat: input.dest_latitude!, lon: input.dest_longitude! };
  const arriveAt = new Date(input.arrive_at);
  if (input.transport === 'transit') {
    const trip = await transitTrip(from, to, arriveAt);
    if (trip) return trip;
    // Sans trajet en transports, on ne propose la marche que si c'est raisonnable.
    if (distanceMeters(from, to) > MAX_WALK_FALLBACK_M) throw new Error('Pas de trajet en transports');
    const walk = await streetTrip('walk', from, to, arriveAt);
    return { ...walk, route: { ...walk.route, fallback_from: 'transit' } };
  }
  return streetTrip(input.transport, from, to, arriveAt);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Admin = SupabaseClient<any, 'public', any>;

type Result = { user_id: string; status: string; depart_at?: string; trip_minutes?: number };

/** Calcule et enregistre l'heure de départ des membres demandés d'un rendez-vous. */
async function computeMembers(admin: Admin, meetupId: string, rows: Input[]): Promise<Result[]> {
  const results: Result[] = [];
  for (const row of rows) {
    if (row.status !== 'scheduled') {
      results.push({ user_id: row.user_id, status: 'not_scheduled' });
      continue;
    }
    if (!row.unlocked) {
      results.push({ user_id: row.user_id, status: 'locked' });
      continue;
    }
    if (row.origin_latitude == null || row.origin_longitude == null || row.dest_latitude == null || row.dest_longitude == null) {
      results.push({ user_id: row.user_id, status: 'no_origin' });
      continue;
    }
    const attemptedAt = new Date().toISOString();
    try {
      const trip = await computeTrip(row);
      // Heure de départ arrondie à la minute inférieure.
      const departMs = trip.leaveAt.getTime() - row.margin_minutes * 60 * 1000;
      const departAt = new Date(Math.floor(departMs / 60000) * 60000);
      const tripMinutes = Math.max(1, Math.ceil(trip.durationSeconds / 60));
      const { error: updateError } = await admin
        .from('meetup_members')
        .update({
          trip_minutes: tripMinutes,
          depart_at: departAt.toISOString(),
          route: { ...trip.route, margin_minutes: row.margin_minutes, arrive_at: row.arrive_at },
          computed_at: attemptedAt,
          compute_attempted_at: attemptedAt,
        })
        .eq('meetup_id', meetupId)
        .eq('user_id', row.user_id);
      if (updateError) throw updateError;
      results.push({ user_id: row.user_id, status: 'ok', depart_at: departAt.toISOString(), trip_minutes: tripMinutes });
    } catch (e) {
      console.error('compute-departure', meetupId, row.user_id, e);
      await admin
        .from('meetup_members')
        .update({ compute_attempted_at: attemptedAt })
        .eq('meetup_id', meetupId)
        .eq('user_id', row.user_id);
      results.push({ user_id: row.user_id, status: 'error' });
    }
  }
  return results;
}

async function loadInputs(admin: Admin, meetupId: string) {
  const { data, error } = await admin.rpc('departure_inputs', { p_meetup_id: meetupId });
  if (error) throw error;
  return (data ?? []) as Input[];
}

/** Mode tâche planifiée : ce qui est dû, regroupé par rendez-vous. */
async function runDue(admin: Admin) {
  const { data, error } = await admin.rpc('departure_due', { p_limit: 50 });
  if (error) throw error;
  const byMeetup = new Map<string, Set<string>>();
  for (const row of (data ?? []) as { meetup_id: string; user_id: string }[]) {
    if (!byMeetup.has(row.meetup_id)) byMeetup.set(row.meetup_id, new Set());
    byMeetup.get(row.meetup_id)!.add(row.user_id);
  }
  let processed = 0;
  for (const [meetupId, users] of byMeetup) {
    const rows = (await loadInputs(admin, meetupId)).filter((r) => users.has(r.user_id));
    processed += (await computeMembers(admin, meetupId, rows)).length;
  }
  return processed;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const payload = await req.json().catch(() => ({}));

  if (payload?.mode === 'due') {
    try {
      return json({ processed: await runDue(admin) });
    } catch (e) {
      console.error('compute-departure due', e);
      return json({ error: 'due_failed' }, 500);
    }
  }

  // Appel depuis l'app : le jeton de l'utilisateur est vérifié auprès de Supabase Auth.
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: auth } = await userClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''));
  const userId = auth.user?.id;
  if (!userId) return json({ error: 'not_authenticated' }, 401);

  const meetupId: string | undefined = payload?.meetup_id;
  const scope: 'me' | 'all' = payload?.scope === 'all' ? 'all' : 'me';
  if (!meetupId) return json({ error: 'meetup_id_required' }, 400);

  let rows: Input[];
  try {
    rows = await loadInputs(admin, meetupId);
  } catch (e) {
    console.error('compute-departure inputs', e);
    return json({ error: 'inputs_failed' }, 500);
  }
  if (!rows.some((r) => r.user_id === userId)) return json({ error: 'not_member' }, 403);
  if (scope === 'all' && rows[0]?.organizer_id !== userId) return json({ error: 'organizer_only' }, 403);

  const targets = scope === 'all' ? rows : rows.filter((r) => r.user_id === userId);
  return json({ results: await computeMembers(admin, meetupId, targets) });
});
