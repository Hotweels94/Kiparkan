import { toPoint, type AddressResult } from './geocoding';
import { supabase } from './supabase';

export type SavedPlace = {
  id: string;
  kind: 'home' | 'work' | 'other';
  label: string;
  address: string;
  latitude: number;
  longitude: number;
};

/** Lieux enregistrés de l'utilisateur (Maison, Travail). */
export async function fetchMyPlaces(): Promise<SavedPlace[]> {
  const { data, error } = await supabase
    .from('places')
    .select('id, kind, label, address, latitude, longitude')
    .order('created_at');
  if (error) throw error;
  return (data ?? [])
    .filter((p) => p.latitude !== null && p.longitude !== null)
    .map((p) => ({ ...p, latitude: p.latitude as number, longitude: p.longitude as number }));
}

/** Enregistre ou remplace l'adresse Maison ou Travail. */
export async function saveMyPlace(kind: 'home' | 'work', address: AddressResult, existingId?: string) {
  const values = {
    kind,
    label: kind === 'home' ? 'Maison' : 'Travail',
    address: address.label,
    location: toPoint(address.latitude, address.longitude),
  };
  if (existingId) {
    const { error } = await supabase.from('places').update(values).eq('id', existingId);
    if (error) throw error;
    return;
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const { error } = await supabase.from('places').insert({ ...values, user_id: auth.user.id });
  if (error) throw error;
}
