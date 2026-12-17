/**
 * Recherche d'adresses avec le service de géocodage de l'IGN (Géoplateforme, ex-API Adresse).
 * Gratuit, sans clé, France entière. Doc : https://geoservices.ign.fr/documentation/services/services-geoplateforme/geocodage
 */
const BASE_URL = 'https://data.geopf.fr/geocodage';

export type AddressResult = {
  id: string;
  /** Adresse complète, ex. « 8 Boulevard du Port 80000 Amiens ». */
  label: string;
  /** Première ligne, ex. « 8 Boulevard du Port ». */
  name: string;
  /** Deuxième ligne, ex. « 80000 Amiens ». */
  city: string;
  latitude: number;
  longitude: number;
};

type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    id?: string;
    label?: string;
    name?: string;
    city?: string;
    postcode?: string;
    context?: string;
  };
};

function toResult(feature: Feature, index: number): AddressResult | null {
  const coords = feature.geometry?.coordinates;
  const props = feature.properties ?? {};
  if (!coords || coords.length < 2 || !props.label) return null;
  const city = [props.postcode, props.city].filter(Boolean).join(' ');
  return {
    id: props.id ?? `${coords[0]},${coords[1]},${index}`,
    label: props.label,
    name: props.name ?? props.label,
    city: city || props.context || '',
    longitude: coords[0],
    latitude: coords[1],
  };
}

async function request(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${BASE_URL}/${path}?${query}`, { signal });
  if (!response.ok) throw new Error(`Géocodage indisponible (${response.status})`);
  const json = (await response.json()) as { features?: Feature[] };
  return (json.features ?? []).map(toResult).filter((r): r is AddressResult => r !== null);
}

/** Suggestions pendant la frappe. `near` favorise les adresses proches de l'utilisateur. */
export function searchAddress(
  query: string,
  options: { signal?: AbortSignal; near?: { latitude: number; longitude: number }; limit?: number } = {},
) {
  const params: Record<string, string> = {
    q: query,
    index: 'address',
    autocomplete: '1',
    limit: String(options.limit ?? 6),
  };
  if (options.near) {
    params.lat = String(options.near.latitude);
    params.lon = String(options.near.longitude);
  }
  return request('search', params, options.signal);
}

/** Adresse la plus proche d'un point (pour « Ma position »). */
export async function reverseGeocode(latitude: number, longitude: number, signal?: AbortSignal) {
  const results = await request(
    'reverse',
    { lat: String(latitude), lon: String(longitude), index: 'address', limit: '1' },
    signal,
  );
  return results[0] ?? null;
}

/** Valeur à envoyer à Supabase pour une colonne geography(Point). */
export function toPoint(latitude: number, longitude: number) {
  return `SRID=4326;POINT(${longitude} ${latitude})`;
}
