import type { Enums } from './database.types';
import { toPoint, type AddressResult } from './geocoding';
import { supabase } from './supabase';
import type { TransportMode } from './transport';

/** Un rendez-vous passe dans l'historique 3 h après l'heure d'arrivée. */
export const HISTORY_DELAY_MS = 3 * 60 * 60 * 1000;
/** On ne crée pas de rendez-vous à plus de 6 mois. */
export const MAX_MONTHS_AHEAD = 6;
export const TITLE_MAX = 60;

export type MemberResponse = Enums<'member_response'>;

export type MeetupPerson = {
  userId: string;
  firstName: string;
  avatarUrl: string | null;
  role: Enums<'member_role'>;
  response: MemberResponse;
};

export type Meetup = {
  id: string;
  title: string;
  placeName: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  arriveAt: Date;
  status: Enums<'meetup_status'>;
  inviteCode: string;
  organizerId: string;
  members: MeetupPerson[];
};

/** Point de départ choisi par un membre. */
export type Departure = {
  kind: 'home' | 'work' | 'position' | 'address';
  label: string;
  latitude: number;
  longitude: number;
};

const MEETUP_COLUMNS =
  'id, title, place_name, address, latitude, longitude, arrive_at, status, invite_code, organizer_id, meetup_members(user_id, role, response, profiles(first_name, avatar_url))';

type MeetupRow = {
  id: string;
  title: string | null;
  place_name: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  arrive_at: string;
  status: Enums<'meetup_status'>;
  invite_code: string;
  organizer_id: string;
  meetup_members: {
    user_id: string;
    role: Enums<'member_role'>;
    response: MemberResponse;
    profiles: { first_name: string | null; avatar_url: string | null } | null;
  }[];
};

function toMeetup(row: MeetupRow): Meetup {
  const members = row.meetup_members
    .map((m) => ({
      userId: m.user_id,
      firstName: m.profiles?.first_name ?? 'Invité',
      avatarUrl: m.profiles?.avatar_url ?? null,
      role: m.role,
      response: m.response,
    }))
    // L'organisateur d'abord, puis ceux qui viennent, puis les autres.
    .sort((a, b) => rank(a) - rank(b) || a.firstName.localeCompare(b.firstName, 'fr'));
  return {
    id: row.id,
    title: row.title?.trim() || row.place_name || 'Rendez-vous',
    placeName: row.place_name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    arriveAt: new Date(row.arrive_at),
    status: row.status,
    inviteCode: row.invite_code,
    organizerId: row.organizer_id,
    members,
  };
}

function rank(person: MeetupPerson) {
  if (person.role === 'organizer') return 0;
  if (person.response === 'going') return 1;
  if (person.response === 'pending') return 2;
  return 3;
}

/** Vrai tant que le rendez-vous est à venir (pas annulé, moins de 3 h après l'arrivée). */
export function isUpcoming(meetup: Meetup, now = Date.now()) {
  return meetup.status === 'scheduled' && meetup.arriveAt.getTime() + HISTORY_DELAY_MS > now;
}

export function countResponses(meetup: Meetup) {
  return {
    going: meetup.members.filter((m) => m.response === 'going').length,
    pending: meetup.members.filter((m) => m.response === 'pending').length,
  };
}

/** Tous les rendez-vous dont je suis membre (la sécurité Supabase filtre côté serveur). */
export async function fetchMyMeetups(): Promise<Meetup[]> {
  const { data, error } = await supabase.from('meetups').select(MEETUP_COLUMNS).order('arrive_at');
  if (error) throw error;
  return ((data ?? []) as unknown as MeetupRow[]).map(toMeetup);
}

export async function fetchMeetup(id: string): Promise<Meetup | null> {
  const { data, error } = await supabase.from('meetups').select(MEETUP_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? toMeetup(data as unknown as MeetupRow) : null;
}

export async function createMeetup(input: {
  title: string;
  placeName: string | null;
  place: AddressResult;
  arriveAt: Date;
}) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const { data, error } = await supabase
    .from('meetups')
    .insert({
      organizer_id: auth.user.id,
      title: input.title.trim() || null,
      place_name: input.placeName?.trim() || null,
      address: input.place.label,
      location: toPoint(input.place.latitude, input.place.longitude),
      arrive_at: input.arriveAt.toISOString(),
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

/** Enregistre d'où je pars et comment. Le calcul de l'heure de départ se fait côté serveur (lot 5). */
export async function saveMyDeparture(meetupId: string, departure: Departure | null, transport: TransportMode) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const values = departure
    ? { origin: toPoint(departure.latitude, departure.longitude), origin_label: departure.label, transport }
    : { transport };
  const { error } = await supabase
    .from('meetup_members')
    .update(values)
    .eq('meetup_id', meetupId)
    .eq('user_id', auth.user.id);
  if (error) throw error;
}

export async function fetchMyDeparture(meetupId: string) {
  const { data, error } = await supabase.rpc('get_my_departure', { p_meetup_id: meetupId });
  if (error) throw error;
  const row = data?.[0];
  if (!row) return null;
  const departure: Departure | null =
    row.origin_latitude != null && row.origin_longitude != null
      ? {
          kind: 'address',
          label: row.origin_label ?? 'Mon départ',
          latitude: row.origin_latitude,
          longitude: row.origin_longitude,
        }
      : null;
  return { departure, transport: row.transport as TransportMode | null };
}

export async function cancelMeetup(id: string) {
  const { error } = await supabase.from('meetups').update({ status: 'cancelled' }).eq('id', id);
  if (error) throw error;
}

/** Message envoyé avec le code d'invitation (le lien d'invitation arrive au lot 4). */
export function inviteMessage(meetup: Meetup, organizerName: string, when: string) {
  return `${organizerName} t'invite à « ${meetup.title} » ${when}. Rejoins le groupe sur Kiparkan avec le code ${meetup.inviteCode}.`;
}

export type InvitePreview = {
  id: string;
  title: string;
  placeName: string | null;
  address: string;
  arriveAt: Date;
  status: Enums<'meetup_status'>;
  organizerFirstName: string;
  goingCount: number;
};

/** Aperçu d'un rendez-vous à partir de son code, avant de le rejoindre. */
export async function previewInvite(code: string): Promise<InvitePreview | null> {
  const { data, error } = await supabase.rpc('preview_meetup', { p_code: code });
  if (error) throw error;
  const row = data?.[0];
  if (!row) return null;
  return {
    id: row.id,
    title: row.title?.trim() || row.place_name || 'Rendez-vous',
    placeName: row.place_name,
    address: row.address,
    arriveAt: new Date(row.arrive_at),
    status: row.status,
    organizerFirstName: row.organizer_first_name ?? 'Un ami',
    goingCount: Number(row.going_count ?? 0),
  };
}

export type JoinError = 'invite_not_found' | 'invite_expired' | 'meetup_full' | 'unknown';

/** Rejoint le groupe et répond « je viens ». Renvoie l'identifiant du rendez-vous. */
export async function joinMeetup(code: string): Promise<{ id: string } | { error: JoinError }> {
  const { data, error } = await supabase.rpc('join_meetup', { p_code: code });
  if (error) {
    const known = (['invite_not_found', 'invite_expired', 'meetup_full'] as const).find((k) =>
      error.message.includes(k),
    );
    return { error: known ?? 'unknown' };
  }
  await respondToMeetup(data, 'going').catch((e) => console.warn(e));
  return { id: data };
}

export async function respondToMeetup(meetupId: string, response: Exclude<MemberResponse, 'pending'>) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const { error } = await supabase
    .from('meetup_members')
    .update({ response, responded_at: new Date().toISOString() })
    .eq('meetup_id', meetupId)
    .eq('user_id', auth.user.id);
  if (error) throw error;
}

/** Un invité quitte le groupe (l'organisateur, lui, annule le rendez-vous). */
export async function leaveMeetup(meetupId: string) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const { error } = await supabase
    .from('meetup_members')
    .delete()
    .eq('meetup_id', meetupId)
    .eq('user_id', auth.user.id);
  if (error) throw error;
}

export type MemberTrip = {
  unlocked: boolean;
  departAt: Date | null;
  tripMinutes: number | null;
  transport: TransportMode | null;
  route: TripRoute | null;
};

export type TripRoute = {
  provider?: 'navitia' | 'idfm-prim' | 'openrouteservice';
  mode?: TransportMode;
  fallback_from?: TransportMode;
  distance_m?: number;
  transfers?: number;
  sections?: {
    kind: string;
    line: string | null;
    vehicle: string | null;
    color: string | null;
    direction: string | null;
    from: string | null;
    to: string | null;
    duration_s: number;
  }[];
};

/** Heure de départ et trajet de chaque membre (visibles si l'organisateur ou le membre est abonné). */
export async function fetchTrips(meetupId: string): Promise<Map<string, MemberTrip>> {
  const { data, error } = await supabase.rpc('get_meetup_members', { p_meetup_id: meetupId });
  if (error) throw error;
  return new Map(
    (data ?? []).map((row) => [
      row.user_id,
      {
        unlocked: !!row.unlocked,
        departAt: row.depart_at ? new Date(row.depart_at) : null,
        tripMinutes: row.trip_minutes ?? null,
        transport: (row.transport as TransportMode | null) ?? null,
        route: (row.route as TripRoute | null) ?? null,
      },
    ]),
  );
}

export type ComputeStatus = 'ok' | 'locked' | 'no_origin' | 'not_scheduled' | 'error';

/** Demande au serveur de (re)calculer l'heure de départ. 'all' : tout le groupe (organisateur). */
export async function computeDeparture(meetupId: string, scope: 'me' | 'all' = 'me'): Promise<ComputeStatus> {
  const { data, error } = await supabase.functions.invoke('compute-departure', {
    body: { meetup_id: meetupId, scope },
  });
  if (error) {
    console.warn(error);
    return 'error';
  }
  const results = (data?.results ?? []) as { status: ComputeStatus }[];
  return results[0]?.status ?? 'error';
}

/** « 38 min en transports », « 12 min à pied »… */
export function tripLabel(trip: MemberTrip) {
  if (trip.tripMinutes == null) return null;
  const mode = trip.route?.fallback_from === 'transit' ? 'walk' : (trip.route?.mode ?? trip.transport);
  const how: Record<TransportMode, string> = {
    transit: 'en transports',
    walk: 'à pied',
    bike: 'à vélo',
    car: 'en voiture',
  };
  const duration =
    trip.tripMinutes >= 60
      ? `${Math.floor(trip.tripMinutes / 60)} h ${String(trip.tripMinutes % 60).padStart(2, '0')}`
      : `${trip.tripMinutes} min`;
  return mode ? `${duration} ${how[mode]}` : duration;
}

/** L'organisateur modifie le rendez-vous. Le groupe est prévenu et les trajets sont recalculés côté serveur. */
export async function updateMeetup(
  id: string,
  input: { title: string; placeName: string | null; place: AddressResult; arriveAt: Date },
) {
  const { error } = await supabase
    .from('meetups')
    .update({
      title: input.title.trim() || null,
      place_name: input.placeName?.trim() || null,
      address: input.place.label,
      location: toPoint(input.place.latitude, input.place.longitude),
      arrive_at: input.arriveAt.toISOString(),
    })
    .eq('id', id);
  if (error) throw error;
}

/** Lieu d'un rendez-vous existant, au format de la recherche d'adresse (pour modifier ou refaire). */
export function meetupPlace(meetup: Meetup): AddressResult | null {
  if (meetup.latitude == null || meetup.longitude == null) return null;
  return {
    id: `meetup-${meetup.id}`,
    label: meetup.address,
    name: meetup.address,
    city: '',
    latitude: meetup.latitude,
    longitude: meetup.longitude,
  };
}

export type Contact = {
  userId: string;
  firstName: string;
  avatarUrl: string | null;
  /** Dernier rendez-vous partagé, ex. « Pizza du 3 déc. ». */
  lastTitle: string;
  lastAt: Date;
};

/** Amis déjà rencontrés dans un rendez-vous (« Déjà sur Kiparkan », V2-E13). */
export async function fetchContacts(excludeMeetupId?: string): Promise<Contact[]> {
  const { data, error } = await supabase.rpc('my_contacts', excludeMeetupId ? { p_exclude_meetup: excludeMeetupId } : {});
  if (error) throw error;
  return (data ?? []).map((c) => ({
    userId: c.user_id,
    firstName: c.first_name,
    avatarUrl: c.avatar_url,
    lastTitle: c.last_title,
    lastAt: new Date(c.last_at),
  }));
}

/** L'organisateur ajoute un ami au rendez-vous : il reçoit une notification « X t'invite ». */
export async function inviteContact(meetupId: string, userId: string) {
  const { error } = await supabase.rpc('invite_contact', { p_meetup_id: meetupId, p_user_id: userId });
  if (error) throw error;
}

/**
 * Prévient quand le groupe change (réponse, départ calculé, RDV modifié) pour recharger la page.
 * Le signal ne contient aucune donnée : la page relit tout par les fonctions habituelles.
 */
export function subscribeToMeetup(meetupId: string, onChange: () => void) {
  const channel = supabase
    .channel(`meetup:${meetupId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'meetup_pings', filter: `meetup_id=eq.${meetupId}` }, onChange)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'meetups', filter: `id=eq.${meetupId}` }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
