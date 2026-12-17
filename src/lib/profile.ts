import { removeOldAvatars } from './avatar';
import type { TablesUpdate } from './database.types';
import { supabase } from './supabase';

type EditableProfile = Pick<
  TablesUpdate<'profiles'>,
  'first_name' | 'preferred_transport' | 'margin_minutes' | 'reminder_minutes'
>;

export async function updateMyProfile(values: EditableProfile) {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Non connecté');
  const { error } = await supabase.from('profiles').update(values).eq('id', auth.user.id);
  if (error) throw error;
}

/** Supprime le compte et tout ce qui en dépend (obligatoire sur l'App Store). */
export async function deleteMyAccount() {
  // La photo de profil part avec le compte.
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) await removeOldAvatars(auth.user.id).catch((e) => console.warn(e));
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}
